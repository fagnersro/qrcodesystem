import { supabaseUntyped as supabase } from './client';
import {
  Equipment,
  EquipmentInsert,
  EquipmentUpdate,
  EquipmentQueryOptions,
  EquipmentStatus,
  ApiResponse,
  PaginatedResponse,
  validateEquipment,
  validateEquipmentInsert,
  validateEquipmentUpdate,
} from './types';

/**
 * Service for Equipment CRUD operations
 * Handles all database interactions for equipments table
 */
export class EquipmentService {
  /**
   * Get all equipments with optional pagination and filtering
   */
  static async getEquipments(options: EquipmentQueryOptions = {}): Promise<ApiResponse<PaginatedResponse<Equipment>>> {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'created_at',
        sortOrder = 'desc',
        storeId,
        status,
        search,
      } = options;

      let query = supabase
        .from('equipments')
        .select('*', { count: 'exact' });

      // Apply store filter
      if (storeId) {
        query = query.eq('store_id', storeId);
      }

      // Apply status filter
      if (status) {
        query = query.eq('status', status);
      }

      // Apply search filter
      if (search) {
        query = query.or(`name.ilike.%${search}%,model.ilike.%${search}%,serial_number.ilike.%${search}%`);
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
          error: `Failed to fetch equipments: ${error.message}`,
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
        error: `Unexpected error fetching equipments: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get equipments by store ID
   */
  static async getEquipmentsByStoreId(storeId: string, options: Omit<EquipmentQueryOptions, 'storeId'> = {}): Promise<ApiResponse<PaginatedResponse<Equipment>>> {
    return this.getEquipments({ ...options, storeId });
  }

  /**
   * Get a single equipment by ID
   */
  static async getEquipmentById(id: string): Promise<ApiResponse<Equipment>> {
    try {
      const { data, error } = await supabase
        .from('equipments')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Equipment not found',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to fetch equipment: ${error.message}`,
          success: false,
        };
      }

      return {
        data: validateEquipment(data),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching equipment: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Create a new equipment
   */
  static async createEquipment(equipmentData: EquipmentInsert): Promise<ApiResponse<Equipment>> {
    try {
      // Validate input data
      const validatedData = validateEquipmentInsert(equipmentData);

      const { data, error } = await supabase
        .from('equipments')
        .insert(validatedData)
        .select()
        .single();

      if (error) {
        return {
          data: null,
          error: `Failed to create equipment: ${error.message}`,
          success: false,
        };
      }

      return {
        data: validateEquipment(data),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error creating equipment: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Update an existing equipment
   */
  static async updateEquipment(id: string, equipmentData: EquipmentUpdate): Promise<ApiResponse<Equipment>> {
    try {
      // Validate input data
      const validatedData = validateEquipmentUpdate(equipmentData);

      const { data, error } = await supabase
        .from('equipments')
        .update(validatedData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Equipment not found',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to update equipment: ${error.message}`,
          success: false,
        };
      }

      return {
        data: validateEquipment(data),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error updating equipment: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Delete an equipment
   */
  static async deleteEquipment(id: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('equipments')
        .delete()
        .eq('id', id);

      if (error) {
        return {
          data: null,
          error: `Failed to delete equipment: ${error.message}`,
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
        error: `Unexpected error deleting equipment: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Update equipment status
   */
  static async updateEquipmentStatus(id: string, status: EquipmentStatus): Promise<ApiResponse<Equipment>> {
    return this.updateEquipment(id, { status });
  }

  /**
   * Get equipment count by store
   */
  static async getEquipmentCountByStore(storeId: string): Promise<ApiResponse<number>> {
    try {
      const { count, error } = await supabase
        .from('equipments')
        .select('*', { count: 'exact', head: true })
        .eq('store_id', storeId);

      if (error) {
        return {
          data: null,
          error: `Failed to count equipments: ${error.message}`,
          success: false,
        };
      }

      return {
        data: count || 0,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error counting equipments: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get equipment count by status for a store
   */
  static async getEquipmentCountByStatus(storeId: string): Promise<ApiResponse<Record<EquipmentStatus, number>>> {
    try {
      const { data, error } = await supabase
        .from('equipments')
        .select('status')
        .eq('store_id', storeId);

      if (error) {
        return {
          data: null,
          error: `Failed to count equipments by status: ${error.message}`,
          success: false,
        };
      }

      // Count by status
      const statusCounts: Record<EquipmentStatus, number> = {
        active: 0,
        inactive: 0,
        maintenance: 0,
      };

      data?.forEach(equipment => {
        if (equipment.status in statusCounts) {
          statusCounts[equipment.status as EquipmentStatus]++;
        }
      });

      return {
        data: statusCounts,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error counting equipments by status: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Check if serial number is unique within a store
   */
  static async isSerialNumberUnique(storeId: string, serialNumber: string, excludeId?: string): Promise<ApiResponse<boolean>> {
    try {
      let query = supabase
        .from('equipments')
        .select('id')
        .eq('store_id', storeId)
        .eq('serial_number', serialNumber);

      if (excludeId) {
        query = query.neq('id', excludeId);
      }

      const { data, error } = await query;

      if (error) {
        return {
          data: null,
          error: `Failed to check serial number uniqueness: ${error.message}`,
          success: false,
        };
      }

      return {
        data: data.length === 0,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error checking serial number uniqueness: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }
}

// Export convenience functions
export const {
  getEquipments,
  getEquipmentsByStoreId,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  updateEquipmentStatus,
  getEquipmentCountByStore,
  getEquipmentCountByStatus,
  isSerialNumberUnique,
} = EquipmentService;