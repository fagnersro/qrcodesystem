import { supabaseUntyped as supabase } from './client';
import { checkStoreAccess, getUserStores } from './auth';
import {
  Store,
  StoreInsert,
  StoreUpdate,
  StoreQueryOptions,
  ApiResponse,
  PaginatedResponse,
  validateStore,
  validateStoreInsert,
  validateStoreUpdate,
} from './types';
import { withRetry } from '../utils/retry';

/**
 * Service for Store CRUD operations
 * Handles all database interactions for stores table
 */
export class StoreService {
  /**
   * Get all stores with optional pagination and filtering (only accessible stores)
   */
  static async getStores(options: StoreQueryOptions = {}): Promise<ApiResponse<PaginatedResponse<Store>>> {
    try {
      // Get user's accessible stores first
      const { stores: userStores, error: accessError } = await getUserStores();
      if (accessError) {
        return {
          data: null,
          error: `Access check failed: ${accessError}`,
          success: false,
        };
      }

      const accessibleStoreIds = userStores.map(store => store.id);
      if (accessibleStoreIds.length === 0) {
        return {
          data: {
            data: [],
            count: 0,
            page: 1,
            limit: options.limit || 10,
            totalPages: 0,
          },
          error: null,
          success: true,
        };
      }

      const {
        page = 1,
        limit = 10,
        sortBy = 'created_at',
        sortOrder = 'desc',
        search,
      } = options;

      let query = supabase
        .from('stores')
        .select('*', { count: 'exact' })
        .in('id', accessibleStoreIds);

      // Apply search filter
      if (search) {
        query = query.or(`name.ilike.%${search}%,address.ilike.%${search}%`);
      }

      // Apply sorting
      query = query.order(sortBy, { ascending: sortOrder === 'asc' });

      // Apply pagination
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        return {
          data: null,
          error: `Failed to fetch stores: ${error.message}`,
          success: false,
        };
      }

      const totalPages = Math.ceil((count || 0) / limit);

      return {
        data: {
          data: data || [],
          count: count || 0,
          page,
          limit,
          totalPages,
        },
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching stores: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get a single store by ID (requires access permission)
   */
  static async getStoreById(id: string): Promise<ApiResponse<Store>> {
    try {
      // Check if user has access to this store
      const { hasAccess } = await checkStoreAccess(id, 'viewer');
      if (!hasAccess) {
        return {
          data: null,
          error: 'Access denied to this store',
          success: false,
        };
      }

      const result = await withRetry(async () => {
        const { data, error } = await supabase
          .from('stores')
          .select('*')
          .eq('id', id)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            const err = new Error('Store not found');
            (err as any).status = 404;
            throw err;
          }
          const err = new Error(`Failed to fetch store: ${error.message}`);
          (err as any).status = 500;
          throw err;
        }

        if (!data) {
          const err = new Error('Store not found');
          (err as any).status = 404;
          throw err;
        }

        return data;
      }, {
        maxAttempts: 3,
        delay: 1000,
        retryCondition: (error) => {
          // Don't retry 404 errors (store not found)
          return error.status !== 404;
        }
      });

      return {
        data: validateStore(result),
        error: null,
        success: true,
      };
    } catch (error: any) {
      return {
        data: null,
        error: error.message || `Unexpected error fetching store: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get a store by QR code
   */
  static async getStoreByQRCode(qrCode: string): Promise<ApiResponse<Store>> {
    try {
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .eq('qr_code', qrCode)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Store not found for this QR code',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to fetch store by QR code: ${error.message}`,
          success: false,
        };
      }

      if (!data) {
        return {
          data: null,
          error: 'Store not found for this QR code',
          success: false,
        };
      }

      return {
        data: validateStore(data),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching store by QR code: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Create a new store
   */
  static async createStore(storeData: StoreInsert): Promise<ApiResponse<Store>> {
    try {
      // Validate input data
      const validatedData = validateStoreInsert(storeData);

      const { data, error } = await supabase
        .from('stores')
        .insert(validatedData)
        .select()
        .single();

      if (error) {
        return {
          data: null,
          error: `Failed to create store: ${error.message}`,
          success: false,
        };
      }

      if (!data) {
        return {
          data: null,
          error: 'Failed to create store: No data returned',
          success: false,
        };
      }

      return {
        data: validateStore(data),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error creating store: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Update an existing store
   */
  static async updateStore(id: string, storeData: StoreUpdate): Promise<ApiResponse<Store>> {
    try {
      // Validate input data
      const validatedData = validateStoreUpdate(storeData);

      const { data, error } = await supabase
        .from('stores')
        .update(validatedData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Store not found',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to update store: ${error.message}`,
          success: false,
        };
      }

      if (!data) {
        return {
          data: null,
          error: 'Store not found',
          success: false,
        };
      }

      return {
        data: validateStore(data),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error updating store: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Delete a store
   */
  static async deleteStore(id: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('stores')
        .delete()
        .eq('id', id);

      if (error) {
        return {
          data: null,
          error: `Failed to delete store: ${error.message}`,
          success: false,
        };
      }

      return {
        data: true,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error deleting store: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Check if a QR code is already in use
   */
  static async isQRCodeUnique(qrCode: string, excludeId?: string): Promise<ApiResponse<boolean>> {
    try {
      let query = supabase
        .from('stores')
        .select('id')
        .eq('qr_code', qrCode);

      if (excludeId) {
        query = query.neq('id', excludeId);
      }

      const { data, error } = await query;

      if (error) {
        return {
          data: null,
          error: `Failed to check QR code uniqueness: ${error.message}`,
          success: false,
        };
      }

      return {
        data: (data || []).length === 0,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error checking QR code uniqueness: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get equipment count for a store
   */
  static async getStoreWithEquipmentCount(id: string): Promise<ApiResponse<Store & { equipment_count: number }>> {
    try {
      // Get store data
      const storeResult = await this.getStoreById(id);
      if (!storeResult.success || !storeResult.data) {
        return {
          data: null,
          error: storeResult.error,
          success: false,
        };
      }

      // Get equipment count
      const { count, error: countError } = await supabase
        .from('equipments')
        .select('*', { count: 'exact', head: true })
        .eq('store_id', id);

      if (countError) {
        return {
          data: null,
          error: `Failed to get equipment count: ${countError.message}`,
          success: false,
        };
      }

      return {
        data: {
          ...storeResult.data,
          equipment_count: count || 0,
        },
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error getting store with equipment count: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }
}

// Export convenience functions
export const {
  getStores,
  getStoreById,
  getStoreByQRCode,
  createStore,
  updateStore,
  deleteStore,
  isQRCodeUnique,
  getStoreWithEquipmentCount,
} = StoreService;