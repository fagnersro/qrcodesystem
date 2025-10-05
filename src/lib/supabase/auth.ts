import { supabase } from './client';
import { User } from '@supabase/supabase-js';

export interface StoreAccess {
  id: string;
  user_id: string;
  store_id: string;
  role: 'admin' | 'technician' | 'viewer';
  created_at: string;
  updated_at: string;
}

/**
 * Check if the current user has access to a specific store
 */
export async function checkStoreAccess(
  storeId: string,
  requiredRole: 'admin' | 'technician' | 'viewer' = 'viewer'
): Promise<{ hasAccess: boolean; userRole?: string }> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return { hasAccess: false };
    }

    // Check if user has access to this store
    const { data: access, error } = await supabase
      .from('store_access')
      .select('role')
      .eq('user_id', user.id)
      .eq('store_id', storeId)
      .single();

    if (error || !access) {
      return { hasAccess: false };
    }

    // Define role hierarchy
    const roleHierarchy = {
      viewer: 1,
      technician: 2,
      admin: 3,
    };

    const userRoleLevel = roleHierarchy[access.role as keyof typeof roleHierarchy];
    const requiredRoleLevel = roleHierarchy[requiredRole];

    return {
      hasAccess: userRoleLevel >= requiredRoleLevel,
      userRole: access.role,
    };
  } catch (error) {
    console.error('Error checking store access:', error);
    return { hasAccess: false };
  }
}

/**
 * Get all stores that the current user has access to
 */
export async function getUserStores(): Promise<{
  stores: Array<{ id: string; name: string; role: string }>;
  error?: string;
}> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return { stores: [], error: 'User not authenticated' };
    }

    const { data: storeAccess, error } = await supabase
      .from('store_access')
      .select(`
        role,
        stores (
          id,
          name,
          address
        )
      `)
      .eq('user_id', user.id);

    if (error) {
      return { stores: [], error: error.message };
    }

    const stores = storeAccess?.map(access => ({
      id: (access.stores as any).id,
      name: (access.stores as any).name,
      role: access.role,
    })) || [];

    return { stores };
  } catch (error) {
    return { stores: [], error: 'Failed to fetch user stores' };
  }
}

/**
 * Grant access to a store for a user (admin only)
 */
export async function grantStoreAccess(
  storeId: string,
  userEmail: string,
  role: 'admin' | 'technician' | 'viewer'
): Promise<{ success: boolean; error?: string }> {
  try {
    // First check if current user is admin of this store
    const { hasAccess } = await checkStoreAccess(storeId, 'admin');
    
    if (!hasAccess) {
      return { success: false, error: 'Insufficient permissions' };
    }

    // Get user by email
    const { data: users, error: userError } = await supabase
      .from('auth.users')
      .select('id')
      .eq('email', userEmail)
      .single();

    if (userError || !users) {
      return { success: false, error: 'User not found' };
    }

    // Grant access
    const { error } = await supabase
      .from('store_access')
      .upsert({
        user_id: users.id,
        store_id: storeId,
        role,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to grant store access' };
  }
}

/**
 * Revoke access to a store for a user (admin only)
 */
export async function revokeStoreAccess(
  storeId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Check if current user is admin of this store
    const { hasAccess } = await checkStoreAccess(storeId, 'admin');
    
    if (!hasAccess) {
      return { success: false, error: 'Insufficient permissions' };
    }

    const { error } = await supabase
      .from('store_access')
      .delete()
      .eq('user_id', userId)
      .eq('store_id', storeId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to revoke store access' };
  }
}

/**
 * Check if user can upload images for a specific maintenance record
 */
export async function checkMaintenanceUploadPermission(
  maintenanceId: string
): Promise<{ canUpload: boolean; error?: string }> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return { canUpload: false, error: 'User not authenticated' };
    }

    // Get maintenance record with equipment and store info
    const { data: maintenance, error } = await supabase
      .from('maintenances')
      .select(`
        id,
        equipments (
          store_id
        )
      `)
      .eq('id', maintenanceId)
      .single();

    if (error || !maintenance) {
      return { canUpload: false, error: 'Maintenance record not found' };
    }

    // Check if user has technician or admin access to the store
    const storeId = (maintenance.equipments as any)?.store_id;
    const { hasAccess } = await checkStoreAccess(storeId, 'technician');

    return { canUpload: hasAccess };
  } catch (error) {
    return { canUpload: false, error: 'Failed to check upload permission' };
  }
}