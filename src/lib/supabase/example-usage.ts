// Example usage of the Supabase client
// This file demonstrates how to use the configured Supabase client

import { supabase } from './client';
import { handleSupabaseError } from './utils';
import type { Store, Equipment } from './types';

// Example: Fetch all stores
export const fetchStores = async (): Promise<Store[]> => {
  try {
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .order('name');

    if (error) {
      throw new Error(handleSupabaseError(error));
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching stores:', error);
    throw error;
  }
};

// Example: Fetch store by ID
export const fetchStoreById = async (id: string): Promise<Store | null> => {
  try {
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Store not found
      }
      throw new Error(handleSupabaseError(error));
    }

    return data;
  } catch (error) {
    console.error('Error fetching store:', error);
    throw error;
  }
};

// Example: Fetch equipment for a store
export const fetchEquipmentByStore = async (storeId: string): Promise<Equipment[]> => {
  try {
    const { data, error } = await supabase
      .from('equipments')
      .select('*')
      .eq('store_id', storeId)
      .order('name');

    if (error) {
      throw new Error(handleSupabaseError(error));
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching equipment:', error);
    throw error;
  }
};

// Example: Check authentication status
export const checkAuthStatus = async () => {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error) {
      throw new Error(handleSupabaseError(error));
    }

    return {
      isAuthenticated: !!session,
      user: session?.user || null,
    };
  } catch (error) {
    console.error('Error checking auth status:', error);
    return {
      isAuthenticated: false,
      user: null,
    };
  }
};