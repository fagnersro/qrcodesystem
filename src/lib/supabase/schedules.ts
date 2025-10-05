import { supabaseUntyped as supabase } from './client';
import {
  Schedule,
  ScheduleInsert,
  ScheduleUpdate,
  ScheduleQueryOptions,
  ScheduleStatus,
  Equipment,
  ApiResponse,
  PaginatedResponse,
  validateSchedule,
  validateScheduleInsert,
  validateScheduleUpdate,
} from './types';

/**
 * Service for Schedule CRUD operations
 * Handles all database interactions for schedules table
 */
export class ScheduleService {
  /**
   * Get all schedules with optional pagination and filtering
   */
  static async getSchedules(options: ScheduleQueryOptions = {}): Promise<ApiResponse<PaginatedResponse<Schedule>>> {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'scheduled_date',
        sortOrder = 'asc',
        equipmentId,
        storeId,
        status,
        dateFrom,
        dateTo,
        technician,
        upcoming = false,
      } = options;

      let query = supabase
        .from('schedules')
        .select(`
          *,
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

      // Apply upcoming filter (future dates only)
      if (upcoming) {
        const now = new Date().toISOString();
        query = query.gte('scheduled_date', now);
      }

      // Apply date range filters
      if (dateFrom) {
        query = query.gte('scheduled_date', dateFrom);
      }
      if (dateTo) {
        query = query.lte('scheduled_date', dateTo);
      }

      // Apply technician filter
      if (technician) {
        query = query.ilike('technician_assigned', `%${technician}%`);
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
          error: `Failed to fetch schedules: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Schedule interface
      const transformedData = data?.map(schedule => ({
        id: schedule.id,
        equipment_id: schedule.equipment_id,
        service_type: schedule.service_type,
        technician_assigned: schedule.technician_assigned,
        scheduled_date: schedule.scheduled_date,
        status: schedule.status,
        notes: schedule.notes,
        created_at: schedule.created_at,
        equipment: schedule.equipments ? {
          id: schedule.equipments.id,
          store_id: schedule.equipments.store_id,
          name: schedule.equipments.name,
          model: schedule.equipments.model,
          serial_number: schedule.equipments.serial_number,
          status: 'active' as const, // Default status since it's not selected
          created_at: '', // Not needed for this context
          updated_at: '', // Not needed for this context
        } : undefined,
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
        error: `Unexpected error fetching schedules: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get schedules by equipment ID
   */
  static async getSchedulesByEquipmentId(equipmentId: string, options: Omit<ScheduleQueryOptions, 'equipmentId'> = {}): Promise<ApiResponse<PaginatedResponse<Schedule>>> {
    return this.getSchedules({ ...options, equipmentId });
  }

  /**
   * Get schedules by store ID
   */
  static async getSchedulesByStoreId(storeId: string, options: Omit<ScheduleQueryOptions, 'storeId'> = {}): Promise<ApiResponse<PaginatedResponse<Schedule>>> {
    return this.getSchedules({ ...options, storeId });
  }

  /**
   * Get upcoming schedules (future dates only)
   */
  static async getUpcomingSchedules(options: Omit<ScheduleQueryOptions, 'upcoming'> = {}): Promise<ApiResponse<PaginatedResponse<Schedule>>> {
    return this.getSchedules({ ...options, upcoming: true });
  }

  /**
   * Get schedules within next 24 hours
   */
  static async getSchedulesNext24Hours(storeId?: string): Promise<ApiResponse<Schedule[]>> {
    try {
      const now = new Date();
      const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      let query = supabase
        .from('schedules')
        .select(`
          *,
          equipments!inner(id, name, model, serial_number, store_id)
        `)
        .gte('scheduled_date', now.toISOString())
        .lte('scheduled_date', next24Hours.toISOString())
        .in('status', ['scheduled', 'confirmed'])
        .order('scheduled_date', { ascending: true });

      if (storeId) {
        query = query.eq('equipments.store_id', storeId);
      }

      const { data, error } = await query;

      if (error) {
        return {
          data: null,
          error: `Failed to fetch upcoming schedules: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Schedule interface
      const transformedData = data?.map(schedule => ({
        id: schedule.id,
        equipment_id: schedule.equipment_id,
        service_type: schedule.service_type,
        technician_assigned: schedule.technician_assigned,
        scheduled_date: schedule.scheduled_date,
        status: schedule.status,
        notes: schedule.notes,
        created_at: schedule.created_at,
        equipment: schedule.equipments ? {
          id: schedule.equipments.id,
          store_id: schedule.equipments.store_id,
          name: schedule.equipments.name,
          model: schedule.equipments.model,
          serial_number: schedule.equipments.serial_number,
          status: 'active' as const,
          created_at: '',
          updated_at: '',
        } : undefined,
      })) || [];

      return {
        data: transformedData,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching upcoming schedules: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get a single schedule by ID
   */
  static async getScheduleById(id: string): Promise<ApiResponse<Schedule>> {
    try {
      const { data, error } = await supabase
        .from('schedules')
        .select(`
          *,
          equipments(*)
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Schedule not found',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to fetch schedule: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Schedule interface
      const transformedData = {
        id: data.id,
        equipment_id: data.equipment_id,
        service_type: data.service_type,
        technician_assigned: data.technician_assigned,
        scheduled_date: data.scheduled_date,
        status: data.status,
        notes: data.notes,
        created_at: data.created_at,
        equipment: data.equipments || undefined,
      };

      return {
        data: validateSchedule(transformedData),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching schedule: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Create a new schedule
   */
  static async createSchedule(scheduleData: ScheduleInsert): Promise<ApiResponse<Schedule>> {
    try {
      // Validate input data
      const validatedData = validateScheduleInsert(scheduleData);

      const { data, error } = await supabase
        .from('schedules')
        .insert(validatedData)
        .select(`
          *,
          equipments(*)
        `)
        .single();

      if (error) {
        return {
          data: null,
          error: `Failed to create schedule: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Schedule interface
      const transformedData = {
        id: data.id,
        equipment_id: data.equipment_id,
        service_type: data.service_type,
        technician_assigned: data.technician_assigned,
        scheduled_date: data.scheduled_date,
        status: data.status,
        notes: data.notes,
        created_at: data.created_at,
        equipment: data.equipments || undefined,
      };

      return {
        data: validateSchedule(transformedData),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error creating schedule: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Update an existing schedule
   */
  static async updateSchedule(id: string, scheduleData: ScheduleUpdate): Promise<ApiResponse<Schedule>> {
    try {
      // Validate input data
      const validatedData = validateScheduleUpdate(scheduleData);

      const { data, error } = await supabase
        .from('schedules')
        .update(validatedData)
        .eq('id', id)
        .select(`
          *,
          equipments(*)
        `)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            data: null,
            error: 'Schedule not found',
            success: false,
          };
        }
        return {
          data: null,
          error: `Failed to update schedule: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Schedule interface
      const transformedData = {
        id: data.id,
        equipment_id: data.equipment_id,
        service_type: data.service_type,
        technician_assigned: data.technician_assigned,
        scheduled_date: data.scheduled_date,
        status: data.status,
        notes: data.notes,
        created_at: data.created_at,
        equipment: data.equipments || undefined,
      };

      return {
        data: validateSchedule(transformedData),
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Validation or unexpected error updating schedule: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Delete a schedule
   */
  static async deleteSchedule(id: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase
        .from('schedules')
        .delete()
        .eq('id', id);

      if (error) {
        return {
          data: null,
          error: `Failed to delete schedule: ${error.message}`,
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
        error: `Unexpected error deleting schedule: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Update schedule status
   */
  static async updateScheduleStatus(id: string, status: ScheduleStatus): Promise<ApiResponse<Schedule>> {
    return this.updateSchedule(id, { status });
  }

  /**
   * Check for scheduling conflicts
   */
  static async checkScheduleConflicts(
    technicianAssigned: string,
    scheduledDate: string,
    excludeId?: string
  ): Promise<ApiResponse<Schedule[]>> {
    try {
      // Check for schedules within 2 hours of the proposed time
      const proposedDate = new Date(scheduledDate);
      const twoHoursBefore = new Date(proposedDate.getTime() - 2 * 60 * 60 * 1000);
      const twoHoursAfter = new Date(proposedDate.getTime() + 2 * 60 * 60 * 1000);

      let query = supabase
        .from('schedules')
        .select(`
          *,
          equipments(*)
        `)
        .eq('technician_assigned', technicianAssigned)
        .gte('scheduled_date', twoHoursBefore.toISOString())
        .lte('scheduled_date', twoHoursAfter.toISOString())
        .in('status', ['scheduled', 'confirmed']);

      if (excludeId) {
        query = query.neq('id', excludeId);
      }

      const { data, error } = await query;

      if (error) {
        return {
          data: null,
          error: `Failed to check schedule conflicts: ${error.message}`,
          success: false,
        };
      }

      // Transform data to match Schedule interface
      const transformedData = data?.map(schedule => ({
        id: schedule.id,
        equipment_id: schedule.equipment_id,
        service_type: schedule.service_type,
        technician_assigned: schedule.technician_assigned,
        scheduled_date: schedule.scheduled_date,
        status: schedule.status,
        notes: schedule.notes,
        created_at: schedule.created_at,
        equipment: schedule.equipments || undefined,
      })) || [];

      return {
        data: transformedData,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error checking schedule conflicts: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  /**
   * Get schedule statistics for a store
   */
  static async getScheduleStats(storeId: string, dateFrom?: string, dateTo?: string): Promise<ApiResponse<{
    total: number;
    byStatus: Record<ScheduleStatus, number>;
    byServiceType: Record<string, number>;
    upcoming: number;
  }>> {
    try {
      let query = supabase
        .from('schedules')
        .select(`
          status,
          service_type,
          scheduled_date,
          equipments!inner(store_id)
        `)
        .eq('equipments.store_id', storeId);

      // Apply date range filters
      if (dateFrom) {
        query = query.gte('scheduled_date', dateFrom);
      }
      if (dateTo) {
        query = query.lte('scheduled_date', dateTo);
      }

      const { data, error } = await query;

      if (error) {
        return {
          data: null,
          error: `Failed to fetch schedule statistics: ${error.message}`,
          success: false,
        };
      }

      // Calculate statistics
      const total = data?.length || 0;
      const now = new Date();
      
      const byStatus: Record<ScheduleStatus, number> = {
        scheduled: 0,
        confirmed: 0,
        cancelled: 0,
      };

      const byServiceType: Record<string, number> = {};
      let upcoming = 0;

      data?.forEach(schedule => {
        // Count by status
        if (schedule.status in byStatus) {
          byStatus[schedule.status as ScheduleStatus]++;
        }

        // Count by service type
        const serviceType = schedule.service_type;
        byServiceType[serviceType] = (byServiceType[serviceType] || 0) + 1;

        // Count upcoming schedules
        if (new Date(schedule.scheduled_date) > now) {
          upcoming++;
        }
      });

      return {
        data: {
          total,
          byStatus,
          byServiceType,
          upcoming,
        },
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Unexpected error fetching schedule statistics: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }
}

// Export convenience functions
export const {
  getSchedules,
  getSchedulesByEquipmentId,
  getSchedulesByStoreId,
  getUpcomingSchedules,
  getSchedulesNext24Hours,
  getScheduleById,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  updateScheduleStatus,
  checkScheduleConflicts,
  getScheduleStats,
} = ScheduleService;