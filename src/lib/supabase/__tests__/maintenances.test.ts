import { MaintenanceService } from '../maintenances';
import { mockSupabaseClient } from '../__mocks__/client';

// Mock the client
jest.mock('../client', () => require('../__mocks__/client'));

describe('MaintenanceService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getMaintenances', () => {
    it('should fetch maintenances with default pagination', async () => {
      const mockMaintenances = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed',
          description: 'Manutenção preventiva realizada',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
        },
        {
          id: '2',
          equipment_id: 'eq2',
          service_type: 'Corretiva',
          technician_name: 'Maria Santos',
          status: 'in_progress',
          description: 'Reparo em andamento',
          service_date: '2024-01-16',
          created_at: '2024-01-16T14:00:00Z',
          photos: [],
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenances,
        error: null,
        count: 2,
      });

      const result = await MaintenanceService.getMaintenances();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('maintenances');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockMaintenances);
      expect(result.data?.count).toBe(2);
    });

    it('should filter by equipment ID', async () => {
      const mockMaintenances = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed',
          description: 'Manutenção preventiva',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenances,
        error: null,
        count: 1,
      });

      await MaintenanceService.getMaintenances({ equipmentId: 'eq1' });

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('equipment_id', 'eq1');
    });

    it('should filter by status', async () => {
      await MaintenanceService.getMaintenances({ status: 'completed' });

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('status', 'completed');
    });

    it('should filter by date range', async () => {
      await MaintenanceService.getMaintenances({
        startDate: '2024-01-01',
        endDate: '2024-01-31',
      });

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('service_date', '2024-01-01');
      expect(mockSupabaseClient.from().lte).toHaveBeenCalledWith('service_date', '2024-01-31');
    });

    it('should apply search filter', async () => {
      await MaintenanceService.getMaintenances({ search: 'preventiva' });

      expect(mockSupabaseClient.from().or).toHaveBeenCalledWith(
        'service_type.ilike.%preventiva%,technician_name.ilike.%preventiva%,description.ilike.%preventiva%'
      );
    });

    it('should handle database errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Database error' },
        count: null,
      });

      const result = await MaintenanceService.getMaintenances();

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to fetch maintenances');
    });
  });

  describe('getMaintenanceById', () => {
    it('should fetch maintenance by ID successfully', async () => {
      const mockMaintenance = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        equipment_id: 'eq1',
        service_type: 'Preventiva',
        technician_name: 'João Silva',
        status: 'completed',
        description: 'Manutenção preventiva completa',
        service_date: '2024-01-15',
        created_at: '2024-01-15T10:00:00Z',
        photos: [],
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenance,
        error: null,
      });

      const result = await MaintenanceService.getMaintenanceById('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('maintenances');
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockMaintenance);
    });

    it('should handle maintenance not found', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await MaintenanceService.getMaintenanceById('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Maintenance not found');
    });
  });

  describe('getMaintenancesByStoreId', () => {
    it('should fetch maintenances by store ID with equipment join', async () => {
      const mockMaintenances = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed',
          description: 'Manutenção preventiva',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
          equipment: {
            id: 'eq1',
            name: 'Ar Condicionado',
            model: 'LG 24000',
            store_id: 'store1',
          },
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenances,
        error: null,
        count: 1,
      });

      const result = await MaintenanceService.getMaintenancesByStoreId('store1');

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('maintenances');
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('equipments.store_id', 'store1');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockMaintenances);
    });

    it('should handle store with no maintenances', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
        count: 0,
      });

      const result = await MaintenanceService.getMaintenancesByStoreId('empty-store');

      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual([]);
      expect(result.data?.count).toBe(0);
    });
  });

  describe('createMaintenance', () => {
    it('should create maintenance successfully', async () => {
      const maintenanceData = {
        equipment_id: 'eq1',
        service_type: 'Preventiva',
        technician_name: 'João Silva',
        status: 'completed' as const,
        description: 'Manutenção preventiva realizada',
        service_date: '2024-01-15',
      };

      const mockCreatedMaintenance = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        ...maintenanceData,
        created_at: '2024-01-15T10:00:00Z',
        photos: [],
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockCreatedMaintenance,
        error: null,
      });

      const result = await MaintenanceService.createMaintenance(maintenanceData);

      expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(maintenanceData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockCreatedMaintenance);
    });

    it('should handle creation errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Foreign key constraint violation' },
      });

      const result = await MaintenanceService.createMaintenance({
        equipment_id: 'nonexistent-equipment',
        service_type: 'Preventiva',
        technician_name: 'João Silva',
        status: 'completed',
        description: 'Test maintenance',
        service_date: '2024-01-15',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to create maintenance');
    });
  });

  describe('updateMaintenance', () => {
    it('should update maintenance successfully', async () => {
      const updateData = { status: 'completed' as const, description: 'Manutenção finalizada' };
      const mockUpdatedMaintenance = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        equipment_id: 'eq1',
        service_type: 'Preventiva',
        technician_name: 'João Silva',
        status: 'completed',
        description: 'Manutenção finalizada',
        service_date: '2024-01-15',
        created_at: '2024-01-15T10:00:00Z',
        photos: [],
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockUpdatedMaintenance,
        error: null,
      });

      const result = await MaintenanceService.updateMaintenance('123e4567-e89b-12d3-a456-426614174000', updateData);

      expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(updateData);
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockUpdatedMaintenance);
    });

    it('should handle maintenance not found during update', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await MaintenanceService.updateMaintenance('nonexistent-id', { status: 'completed' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Maintenance not found');
    });
  });

  describe('deleteMaintenance', () => {
    it('should delete maintenance successfully', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: null,
      });

      const result = await MaintenanceService.deleteMaintenance('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from().delete).toHaveBeenCalled();
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle deletion errors', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: { message: 'Foreign key constraint violation' },
      });

      const result = await MaintenanceService.deleteMaintenance('test-id');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to delete maintenance');
    });
  });

  describe('getMaintenancesByEquipmentId', () => {
    it('should fetch maintenances for specific equipment', async () => {
      const mockMaintenances = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed',
          description: 'Manutenção preventiva',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenances,
        error: null,
        count: 1,
      });

      const result = await MaintenanceService.getMaintenancesByEquipmentId('eq1');

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('equipment_id', 'eq1');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockMaintenances);
    });
  });

  describe('getMaintenancesByTechnician', () => {
    it('should fetch maintenances by technician name', async () => {
      const mockMaintenances = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed',
          description: 'Manutenção preventiva',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenances,
        error: null,
        count: 1,
      });

      const result = await MaintenanceService.getMaintenancesByTechnician('João Silva');

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('technician_name', 'João Silva');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockMaintenances);
    });
  });

  describe('getMaintenanceCountByStatus', () => {
    it('should return maintenance count by status', async () => {
      const mockMaintenances = [
        { status: 'completed' },
        { status: 'completed' },
        { status: 'in_progress' },
        { status: 'cancelled' },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenances,
        error: null,
      });

      const result = await MaintenanceService.getMaintenanceCountByStatus('store1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        completed: 2,
        in_progress: 1,
        cancelled: 1,
      });
    });

    it('should handle empty results', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      const result = await MaintenanceService.getMaintenanceCountByStatus('store1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        completed: 0,
        in_progress: 0,
        cancelled: 0,
      });
    });
  });

  describe('getRecentMaintenances', () => {
    it('should fetch recent maintenances within specified days', async () => {
      const mockMaintenances = [
        {
          id: '1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed',
          description: 'Manutenção preventiva',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockMaintenances,
        error: null,
        count: 1,
      });

      const result = await MaintenanceService.getRecentMaintenances('store1', 30);

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('service_date', expect.any(String));
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockMaintenances);
    });

    it('should use default 7 days when not specified', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
        count: 0,
      });

      await MaintenanceService.getRecentMaintenances('store1');

      expect(mockSupabaseClient.from().gte).toHaveBeenCalledWith('service_date', expect.any(String));
    });
  });

  describe('addMaintenancePhoto', () => {
    it('should add photo to maintenance successfully', async () => {
      const photoData = {
        maintenance_id: 'maint1',
        photo_url: 'https://example.com/photo.jpg',
        photo_name: 'maintenance_photo.jpg',
      };

      const mockPhoto = {
        id: 'photo1',
        ...photoData,
        created_at: '2024-01-15T10:00:00Z',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockPhoto,
        error: null,
      });

      const result = await MaintenanceService.addMaintenancePhoto(photoData);

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('maintenance_photos');
      expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(photoData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockPhoto);
    });

    it('should handle photo upload errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Storage error' },
      });

      const result = await MaintenanceService.addMaintenancePhoto({
        maintenance_id: 'maint1',
        photo_url: 'invalid-url',
        photo_name: 'photo.jpg',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to add maintenance photo');
    });
  });

  describe('removeMaintenancePhoto', () => {
    it('should remove photo successfully', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: null,
      });

      const result = await MaintenanceService.removeMaintenancePhoto('photo1');

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('maintenance_photos');
      expect(mockSupabaseClient.from().delete).toHaveBeenCalled();
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', 'photo1');
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle photo removal errors', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: { message: 'Photo not found' },
      });

      const result = await MaintenanceService.removeMaintenancePhoto('nonexistent-photo');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to remove maintenance photo');
    });
  });
});