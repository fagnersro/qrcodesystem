import { supabaseUntyped as supabase } from './client';
import {
  Maintenance,
  MaintenanceInsert,
  MaintenanceUpdate,
  MaintenancePhoto,
  MaintenancePhotoInsert,
  MaintenancePhotoUpdate,
  MaintenanceQueryOptions,
  MaintenanceStatus,
  ApiResponse,
  PaginatedResponse,
  validateMaintenance,
  validateMaintenanceInsert,
  validateMaintenanceUpdate,
  validateMaintenancePhoto,
  validateMaintenancePhotoInsert,
} from './types';

/**
 * Service for Maintenance CRUD operations
 * Handles all database interactions for maintenances and maintenance_photos tables
 */
export class MaintenanceService {
  /**
   * Get all maintenances with optional pagination and filtering
   */
  static async getMaintenances(options: MaintenanceQueryOptions = {}): Promise<ApiResponse<PaginatedResponse<Maintenance>>> {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'service_date',
        sortOrder = 'desc',
        equipmentId,
        storeId,
        status,
        dateFrom,
        dateTo,
        technician,
      } = options;

      let query = supabase
        .from('maintenances')
        .select(`
          *,
          maintenance_photos(*),
          equipments!inner(id, name, model, serial_number, store_id)
        `, { count: 'exact' });

      // Apply equipment filter
      if (equipmentId) {
        query = query.eq('equipment_id', equipmentId);
      }

      // Apply store filter
      if (storeId) {
        query = query.eq('equipments.store_id', storeId);
      }

      // Apply status filter
      if (status) {
        query = query.eq('status', status);
      }

      // Apply date range filters
      if (dateFrom) {
        query = query.gte('service_date', dateFrom);
      }
      if (dateTo) {
        query = query.lte('service_date', dateTo);
      }

      // Apply technician filter
      if (technician) {
        query = query.ilike('technician_name', `%${technician}%`);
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
          error: `Failed to fetch maintenances: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Maintenance interface
      const transformedData = data?.map(maintenance => ({
        id: maintenance.id,
        equipment_id: maintenance.equipment_id,
        service_type: maintenance.service_type,
        technician_name: maintenance.technician_name,
        status: maintenance.status,
        description: maintenance.description,
        service_date: maintenance.service_date,
        created_at: maintenance.created_at,
        photos: maintenance.maintenance_photos || [],
      })) || [];

      const totalPages = Math.ceil((count || 0) / limit);

      return {
        data: {
          data: transformedData,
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
        error: `Unexpected error fetching maintenances: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get maintenances by equipment ID
   */
  static async getMaintenancesByEquipmentId(equipmentId: string, options: Omit<MaintenanceQueryOptions, 'equipmentId'> = {}): Promise<ApiResponse<PaginatedResponse<Maintenance>>> {
    return this.getMaintenances({ ...options, equipmentId });
  }

  /**
   * Get maintenances by store ID
   */
  static async getMaintenancesByStoreId(storeId: string, options: Omit<MaintenanceQueryOptions, 'storeId'> = {}): Promise<ApiResponse<PaginatedResponse<Maintenance>>> {
    return this.getMaintenances({ ...options, storeId });
  }

  /**
   * Get a single maintenance by ID
   */
  static async getMaintenanceById(id: string): Promise<ApiResponse<Maintenance>> {
    try {
      const { data, error } = await supabase
        .from('maintenances')
        .select(`
          *,
          maintenance_photos(*)
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Maintenance not found',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to fetch maintenance: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Maintenance interface
      const transformedData = {
        id: data.id,
        equipment_id: data.equipment_id,
        service_type: data.service_type,
        technician_name: data.technician_name,
        status: data.status,
        description: data.description,
        service_date: data.service_date,
        created_at: data.created_at,
        photos: data.maintenance_photos || [],
      };

      return {
        data: validateMaintenance(transformedData),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching maintenance: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Create a new maintenance
   */
  static async createMaintenance(maintenanceData: MaintenanceInsert): Promise<ApiResponse<Maintenance>> {
    try {
      // Validate input data
      const validatedData = validateMaintenanceInsert(maintenanceData);

      const { data, error } = await supabase
        .from('maintenances')
        .insert(validatedData)
        .select()
        .single();

      if (error) {
        return {
          data: null,
          error: `Failed to create maintenance: ${error.message}`,
          success: false,
        };
      }

      // Return maintenance with empty photos array
      const maintenanceWithPhotos = {
        ...data,
        photos: [],
      };

      return {
        data: validateMaintenance(maintenanceWithPhotos),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error creating maintenance: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Update an existing maintenance
   */
  static async updateMaintenance(id: string, maintenanceData: MaintenanceUpdate): Promise<ApiResponse<Maintenance>> {
    try {
      // Validate input data
      const validatedData = validateMaintenanceUpdate(maintenanceData);

      const { data, error } = await supabase
        .from('maintenances')
        .update(validatedData)
        .eq('id', id)
        .select(`
          *,
          maintenance_photos(*)
        `)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Maintenance not found',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to update maintenance: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Maintenance interface
      const transformedData = {
        id: data.id,
        equipment_id: data.equipment_id,
        service_type: data.service_type,
        technician_name: data.technician_name,
        status: data.status,
        description: data.description,
        service_date: data.service_date,
        created_at: data.created_at,
        photos: data.maintenance_photos || [],
      };

      return {
        data: validateMaintenance(transformedData),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error updating maintenance: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Delete a maintenance
   */
  static async deleteMaintenance(id: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('maintenances')
        .delete()
        .eq('id', id);

      if (error) {
        return {
          data: null,
          error: `Failed to delete maintenance: ${error.message}`,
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
        error: `Unexpected error deleting maintenance: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Update maintenance status
   */
  static async updateMaintenanceStatus(id: string, status: MaintenanceStatus): Promise<ApiResponse<Maintenance>> {
    return this.updateMaintenance(id, { status });
  }

  /**
   * Add photo to maintenance
   */
  static async addMaintenancePhoto(photoData: MaintenancePhotoInsert): Promise<ApiResponse<MaintenancePhoto>> {
    try {
      // Validate input data
      const validatedData = validateMaintenancePhotoInsert(photoData);

      const { data, error } = await supabase
        .from('maintenance_photos')
        .insert(validatedData)
        .select()
        .single();

      if (error) {
        return {
          data: null,
          error: `Failed to add maintenance photo: ${error.message}`,
          success: false,
        };
      }

      return {
        data: validateMaintenancePhoto(data),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error adding maintenance photo: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Remove photo from maintenance
   */
  static async removeMaintenancePhoto(photoId: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('maintenance_photos')
        .delete()
        .eq('id', photoId);

      if (error) {
        return {
          data: null,
          error: `Failed to remove maintenance photo: ${error.message}`,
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
        error: `Unexpected error removing maintenance photo: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get maintenance photos by maintenance ID
   */
  static async getMaintenancePhotos(maintenanceId: string): Promise<ApiResponse<MaintenancePhoto[]>> {
    try {
      const { data, error } = await supabase
        .from('maintenance_photos')
        .select('*')
        .eq('maintenance_id', maintenanceId)
        .order('created_at', { ascending: true });

      if (error) {
        return {
          data: null,
          error: `Failed to fetch maintenance photos: ${error.message}`,
          success: false,
        };
      }

      return {
        data: data || [],
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching maintenance photos: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get maintenance statistics for a store
   */
  static async getMaintenanceStats(storeId: string, dateFrom?: string, dateTo?: string): Promise<ApiResponse<{
    total: number;
    byStatus: Record<MaintenanceStatus, number>;
    byServiceType: Record<string, number>;
  }>> {
    try {
      let query = supabase
        .from('maintenances')
        .select(`
          status,
          service_type,
          equipments!inner(store_id)
        `)
        .eq('equipments.store_id', storeId);

      // Apply date range filters
      if (dateFrom) {
        query = query.gte('service_date', dateFrom);
      }
      if (dateTo) {
        query = query.lte('service_date', dateTo);
      }

      const { data, error } = await query;

      if (error) {
        return {
          data: null,
          error: `Failed to fetch maintenance statistics: ${error.message}`,
          success: false,
        };
      }

      // Calculate statistics
      const total = data?.length || 0;
      
      const byStatus: Record<MaintenanceStatus, number> = {
        completed: 0,
        in_progress: 0,
        cancelled: 0,
      };

      const byServiceType: Record<string, number> = {};

      data?.forEach(maintenance => {
        // Count by status
        if (maintenance.status in byStatus) {
          byStatus[maintenance.status as MaintenanceStatus]++;
        }

        // Count by service type
        const serviceType = maintenance.service_type;
        byServiceType[serviceType] = (byServiceType[serviceType] || 0) + 1;
      });

      return {
        data: {
          total,
          byStatus,
          byServiceType,
        },
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching maintenance statistics: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }
}

// Export convenience functions
export const {
  getMaintenances,
  getMaintenancesByEquipmentId,
  getMaintenancesByStoreId,
  getMaintenanceById,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
  updateMaintenanceStatus,
  addMaintenancePhoto,
  removeMaintenancePhoto,
  getMaintenancePhotos,
  getMaintenanceStats,
} = MaintenanceService;