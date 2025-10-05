import { ScheduleService } from '../schedules';
import { mockSupabaseClient } from '../__mocks__/client';

// Mock the client
jest.mock('../client', () => require('../__mocks__/client'));

describe('ScheduleService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getSchedules', () => {
    it('should fetch schedules with default pagination', async () => {
      const mockSchedules = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled',
          notes: 'Manutenção preventiva agendada',
          created_at: '2024-01-15T10:00:00Z',
        },
        {
          id: '2',
          equipment_id: 'eq2',
          service_type: 'Corretiva',
          technician_assigned: 'Maria Santos',
          scheduled_date: '2024-02-16T14:00:00Z',
          status: 'confirmed',
          notes: 'Reparo urgente',
          created_at: '2024-01-16T09:00:00Z',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
        count: 2,
      });

      const result = await ScheduleService.getSchedules();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('schedules');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockSchedules);
      expect(result.data?.count).toBe(2);
    });

    it('should filter by equipment ID', async () => {
      const mockSchedules = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled',
          notes: 'Manutenção preventiva',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
        count: 1,
      });

      await ScheduleService.getSchedules({ equipmentId: 'eq1' });

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('equipment_id', 'eq1');
    });

    it('should filter by status', async () => {
      await ScheduleService.getSchedules({ status: 'scheduled' });

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('status', 'scheduled');
    });

    it('should filter by technician', async () => {
      await ScheduleService.getSchedules({ technician: 'João Silva' });

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('technician_assigned', 'João Silva');
    });

    it('should filter by date range', async () => {
      await ScheduleService.getSchedules({
        startDate: '2024-02-01',
        endDate: '2024-02-28',
      });

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('scheduled_date', '2024-02-01');
      expect(mockSupabaseClient.from().lte).toHaveBeenCalledWith('scheduled_date', '2024-02-28');
    });

    it('should apply search filter', async () => {
      await ScheduleService.getSchedules({ search: 'preventiva' });

      expect(mockSupabaseClient.from().or).toHaveBeenCalledWith(
        'service_type.ilike.%preventiva%,technician_assigned.ilike.%preventiva%,notes.ilike.%preventiva%'
      );
    });

    it('should handle database errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Database error' },
        count: null,
      });

      const result = await ScheduleService.getSchedules();

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to fetch schedules');
    });
  });

  describe('getScheduleById', () => {
    it('should fetch schedule by ID successfully', async () => {
      const mockSchedule = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        equipment_id: 'eq1',
        service_type: 'Preventiva',
        technician_assigned: 'João Silva',
        scheduled_date: '2024-02-15T10:00:00Z',
        status: 'scheduled',
        notes: 'Manutenção preventiva agendada',
        created_at: '2024-01-15T10:00:00Z',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedule,
        error: null,
      });

      const result = await ScheduleService.getScheduleById('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('schedules');
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockSchedule);
    });

    it('should handle schedule not found', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await ScheduleService.getScheduleById('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Schedule not found');
    });
  });

  describe('getSchedulesByStoreId', () => {
    it('should fetch schedules by store ID with equipment join', async () => {
      const mockSchedules = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled',
          notes: 'Manutenção preventiva',
          created_at: '2024-01-15T10:00:00Z',
          equipment: {
            id: 'eq1',
            name: 'Ar Condicionado',
            model: 'LG 24000',
            store_id: 'store1',
          },
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
        count: 1,
      });

      const result = await ScheduleService.getSchedulesByStoreId('store1');

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('schedules');
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('equipments.store_id', 'store1');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockSchedules);
    });

    it('should handle store with no schedules', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
        count: 0,
      });

      const result = await ScheduleService.getSchedulesByStoreId('empty-store');

      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual([]);
      expect(result.data?.count).toBe(0);
    });
  });

  describe('createSchedule', () => {
    it('should create schedule successfully', async () => {
      const scheduleData = {
        equipment_id: 'eq1',
        service_type: 'Preventiva',
        technician_assigned: 'João Silva',
        scheduled_date: '2024-02-15T10:00:00Z',
        status: 'scheduled' as const,
        notes: 'Manutenção preventiva agendada',
      };

      const mockCreatedSchedule = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        ...scheduleData,
        created_at: '2024-01-15T10:00:00Z',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockCreatedSchedule,
        error: null,
      });

      const result = await ScheduleService.createSchedule(scheduleData);

      expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(scheduleData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockCreatedSchedule);
    });

    it('should handle creation errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Foreign key constraint violation' },
      });

      const result = await ScheduleService.createSchedule({
        equipment_id: 'nonexistent-equipment',
        service_type: 'Preventiva',
        technician_assigned: 'João Silva',
        scheduled_date: '2024-02-15T10:00:00Z',
        status: 'scheduled',
        notes: 'Test schedule',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to create schedule');
    });
  });

  describe('updateSchedule', () => {
    it('should update schedule successfully', async () => {
      const updateData = { status: 'confirmed' as const, notes: 'Agendamento confirmado' };
      const mockUpdatedSchedule = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        equipment_id: 'eq1',
        service_type: 'Preventiva',
        technician_assigned: 'João Silva',
        scheduled_date: '2024-02-15T10:00:00Z',
        status: 'confirmed',
        notes: 'Agendamento confirmado',
        created_at: '2024-01-15T10:00:00Z',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockUpdatedSchedule,
        error: null,
      });

      const result = await ScheduleService.updateSchedule('123e4567-e89b-12d3-a456-426614174000', updateData);

      expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(updateData);
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockUpdatedSchedule);
    });

    it('should handle schedule not found during update', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await ScheduleService.updateSchedule('nonexistent-id', { status: 'confirmed' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Schedule not found');
    });
  });

  describe('deleteSchedule', () => {
    it('should delete schedule successfully', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: null,
      });

      const result = await ScheduleService.deleteSchedule('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from().delete).toHaveBeenCalled();
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle deletion errors', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: { message: 'Cannot delete confirmed schedule' },
      });

      const result = await ScheduleService.deleteSchedule('test-id');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to delete schedule');
    });
  });

  describe('getSchedulesByEquipmentId', () => {
    it('should fetch schedules for specific equipment', async () => {
      const mockSchedules = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled',
          notes: 'Manutenção preventiva',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
        count: 1,
      });

      const result = await ScheduleService.getSchedulesByEquipmentId('eq1');

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('equipment_id', 'eq1');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockSchedules);
    });
  });

  describe('getSchedulesByTechnician', () => {
    it('should fetch schedules by technician name', async () => {
      const mockSchedules = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled',
          notes: 'Manutenção preventiva',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
        count: 1,
      });

      const result = await ScheduleService.getSchedulesByTechnician('João Silva');

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('technician_assigned', 'João Silva');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockSchedules);
    });
  });

  describe('getUpcomingSchedules', () => {
    it('should fetch upcoming schedules within specified hours', async () => {
      const mockSchedules = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled',
          notes: 'Manutenção preventiva',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
        count: 1,
      });

      const result = await ScheduleService.getUpcomingSchedules('store1', 24);

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(mockSupabaseClient.from().lte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockSchedules);
    });

    it('should use default 24 hours when not specified', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
        count: 0,
      });

      await ScheduleService.getUpcomingSchedules('store1');

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(mockSupabaseClient.from().lte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
    });
  });

  describe('getSchedulesNext24Hours', () => {
    it('should fetch schedules in next 24 hours', async () => {
      const mockSchedules = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(), // 12 hours from now
          status: 'scheduled',
          notes: 'Manutenção preventiva',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
      });

      const result = await ScheduleService.getSchedulesNext24Hours('store1');

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(mockSupabaseClient.from().lte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockSchedules);
    });
  });

  describe('checkScheduleConflicts', () => {
    it('should detect schedule conflicts for technician', async () => {
      const conflictingSchedules = [
        {
          id: '2',
          equipment_id: 'eq2',
          service_type: 'Corretiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T11:00:00Z', // 1 hour after target schedule
          status: 'confirmed',
          notes: 'Reparo urgente',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: conflictingSchedules,
        error: null,
      });

      const result = await ScheduleService.checkScheduleConflicts(
        'João Silva',
        '2024-02-15T10:00:00Z',
        2 // 2 hour buffer
      );

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('technician_assigned', 'João Silva');
      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(mockSupabaseClient.from().lte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(result.success).toBe(true);
      expect(result.data).toEqual(conflictingSchedules);
    });

    it('should exclude specific schedule from conflict check', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      await ScheduleService.checkScheduleConflicts(
        'João Silva',
        '2024-02-15T10:00:00Z',
        2,
        'exclude-this-schedule'
      );

      expect(mockSupabaseClient.from().neq).toHaveBeenCalledWith('id', 'exclude-this-schedule');
    });

    it('should use default 1 hour buffer when not specified', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      await ScheduleService.checkScheduleConflicts('João Silva', '2024-02-15T10:00:00Z');

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
      expect(mockSupabaseClient.from().lte).toHaveBeenCalledWith('scheduled_date', expect.any(String));
    });
  });

  describe('getScheduleCountByStatus', () => {
    it('should return schedule count by status', async () => {
      const mockSchedules = [
        { status: 'scheduled' },
        { status: 'scheduled' },
        { status: 'confirmed' },
        { status: 'cancelled' },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockSchedules,
        error: null,
      });

      const result = await ScheduleService.getScheduleCountByStatus('store1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        scheduled: 2,
        confirmed: 1,
        cancelled: 1,
      });
    });

    it('should handle empty results', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      const result = await ScheduleService.getScheduleCountByStatus('store1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        scheduled: 0,
        confirmed: 0,
        cancelled: 0,
      });
    });
  });

  describe('rescheduleSchedule', () => {
    it('should reschedule successfully', async () => {
      const mockUpdatedSchedule = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        equipment_id: 'eq1',
        service_type: 'Preventiva',
        technician_assigned: 'João Silva',
        scheduled_date: '2024-02-20T10:00:00Z',
        status: 'scheduled',
        notes: 'Reagendado para nova data',
        created_at: '2024-01-15T10:00:00Z',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockUpdatedSchedule,
        error: null,
      });

      const result = await ScheduleService.rescheduleSchedule(
        '123e4567-e89b-12d3-a456-426614174000',
        '2024-02-20T10:00:00Z',
        'Reagendado para nova data'
      );

      expect(mockSupabaseClient.from().update).toHaveBeenCalledWith({
        scheduled_date: '2024-02-20T10:00:00Z',
        notes: 'Reagendado para nova data',
        status: 'scheduled',
      });
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockUpdatedSchedule);
    });

    it('should handle reschedule errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Schedule not found' },
      });

      const result = await ScheduleService.rescheduleSchedule(
        'nonexistent-id',
        '2024-02-20T10:00:00Z'
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to reschedule');
    });
  });
});