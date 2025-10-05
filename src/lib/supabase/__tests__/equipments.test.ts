import { EquipmentService } from '../equipments';
import { mockSupabaseClient } from '../__mocks__/client';

// Mock the client
jest.mock('../client', () => require('../__mocks__/client'));

describe('EquipmentService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getEquipments', () => {
    it('should fetch equipments with default pagination', async () => {
      const mockEquipments = [
        {
          id: '1',
          store_id: 'store-1',
          name: 'Equipment 1',
          model: 'Model A',
          serial_number: 'SN001',
          status: 'active',
          created_at: '2023-01-01',
          updated_at: '2023-01-01',
        },
        {
          id: '2',
          store_id: 'store-1',
          name: 'Equipment 2',
          model: 'Model B',
          serial_number: 'SN002',
          status: 'maintenance',
          created_at: '2023-01-01',
          updated_at: '2023-01-01',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockEquipments,
        error: null,
        count: 2,
      });

      const result = await EquipmentService.getEquipments();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('equipments');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockEquipments);
      expect(result.data?.count).toBe(2);
    });

    it('should filter by store ID', async () => {
      const mockEquipments = [
        {
          id: '1',
          store_id: 'store-1',
          name: 'Equipment 1',
          model: 'Model A',
          serial_number: 'SN001',
          status: 'active',
          created_at: '2023-01-01',
          updated_at: '2023-01-01',
        },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockEquipments,
        error: null,
        count: 1,
      });

      await EquipmentService.getEquipments({ storeId: 'store-1' });

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('store_id', 'store-1');
    });

    it('should filter by status', async () => {
      await EquipmentService.getEquipments({ status: 'active' });

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('status', 'active');
    });

    it('should apply search filter', async () => {
      await EquipmentService.getEquipments({ search: 'Equipment' });

      expect(mockSupabaseClient.from().or).toHaveBeenCalledWith(
        'name.ilike.%Equipment%,model.ilike.%Equipment%,serial_number.ilike.%Equipment%'
      );
    });

    it('should handle database errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Database error' },
        count: null,
      });

      const result = await EquipmentService.getEquipments();

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to fetch equipments');
    });
  });

  describe('getEquipmentById', () => {
    it('should fetch equipment by ID successfully', async () => {
      const mockEquipment = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        store_id: 'store-1',
        name: 'Test Equipment',
        model: 'Model X',
        serial_number: 'SN123',
        status: 'active',
        created_at: '2023-01-01',
        updated_at: '2023-01-01',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockEquipment,
        error: null,
      });

      const result = await EquipmentService.getEquipmentById('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('equipments');
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockEquipment);
    });

    it('should handle equipment not found', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await EquipmentService.getEquipmentById('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Equipment not found');
    });
  });

  describe('createEquipment', () => {
    it('should create equipment successfully', async () => {
      const equipmentData = {
        store_id: 'store-1',
        name: 'New Equipment',
        model: 'Model Y',
        serial_number: 'SN999',
        status: 'active' as const,
      };

      const mockCreatedEquipment = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        ...equipmentData,
        created_at: '2023-01-01',
        updated_at: '2023-01-01',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockCreatedEquipment,
        error: null,
      });

      const result = await EquipmentService.createEquipment(equipmentData);

      expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(equipmentData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockCreatedEquipment);
    });

    it('should handle creation errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Foreign key constraint violation' },
      });

      const result = await EquipmentService.createEquipment({
        store_id: 'nonexistent-store',
        name: 'Test Equipment',
        model: 'Model X',
        serial_number: 'SN123',
        status: 'active',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to create equipment');
    });
  });

  describe('updateEquipment', () => {
    it('should update equipment successfully', async () => {
      const updateData = { name: 'Updated Equipment Name' };
      const mockUpdatedEquipment = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        store_id: 'store-1',
        name: 'Updated Equipment Name',
        model: 'Model X',
        serial_number: 'SN123',
        status: 'active',
        created_at: '2023-01-01',
        updated_at: '2023-01-02',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockUpdatedEquipment,
        error: null,
      });

      const result = await EquipmentService.updateEquipment('123e4567-e89b-12d3-a456-426614174000', updateData);

      expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(updateData);
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockUpdatedEquipment);
    });

    it('should handle equipment not found during update', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await EquipmentService.updateEquipment('nonexistent-id', { name: 'New Name' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Equipment not found');
    });
  });

  describe('deleteEquipment', () => {
    it('should delete equipment successfully', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: null,
      });

      const result = await EquipmentService.deleteEquipment('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from().delete).toHaveBeenCalled();
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle deletion errors', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: { message: 'Foreign key constraint violation' },
      });

      const result = await EquipmentService.deleteEquipment('test-id');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to delete equipment');
    });
  });

  describe('updateEquipmentStatus', () => {
    it('should update equipment status successfully', async () => {
      const mockUpdatedEquipment = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        store_id: 'store-1',
        name: 'Test Equipment',
        model: 'Model X',
        serial_number: 'SN123',
        status: 'maintenance',
        created_at: '2023-01-01',
        updated_at: '2023-01-02',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockUpdatedEquipment,
        error: null,
      });

      const result = await EquipmentService.updateEquipmentStatus('123e4567-e89b-12d3-a456-426614174000', 'maintenance');

      expect(mockSupabaseClient.from().update).toHaveBeenCalledWith({ status: 'maintenance' });
      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('maintenance');
    });
  });

  describe('getEquipmentCountByStore', () => {
    it('should return equipment count for store', async () => {
      mockSupabaseClient.from().head.mockResolvedValue({
        count: 10,
        error: null,
      });

      const result = await EquipmentService.getEquipmentCountByStore('store-1');

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('store_id', 'store-1');
      expect(result.success).toBe(true);
      expect(result.data).toBe(10);
    });

    it('should handle count errors', async () => {
      mockSupabaseClient.from().head.mockResolvedValue({
        count: null,
        error: { message: 'Database error' },
      });

      const result = await EquipmentService.getEquipmentCountByStore('store-1');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to count equipments');
    });
  });

  describe('getEquipmentCountByStatus', () => {
    it('should return equipment count by status', async () => {
      const mockEquipments = [
        { status: 'active' },
        { status: 'active' },
        { status: 'maintenance' },
        { status: 'inactive' },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockEquipments,
        error: null,
      });

      const result = await EquipmentService.getEquipmentCountByStatus('store-1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        active: 2,
        maintenance: 1,
        inactive: 1,
      });
    });

    it('should handle empty results', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      const result = await EquipmentService.getEquipmentCountByStatus('store-1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        active: 0,
        maintenance: 0,
        inactive: 0,
      });
    });
  });

  describe('isSerialNumberUnique', () => {
    it('should return true for unique serial number within store', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      const result = await EquipmentService.isSerialNumberUnique('store-1', 'SN999');

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('store_id', 'store-1');
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('serial_number', 'SN999');
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should return false for duplicate serial number', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [{ id: 'existing-equipment-id' }],
        error: null,
      });

      const result = await EquipmentService.isSerialNumberUnique('store-1', 'SN001');

      expect(result.success).toBe(true);
      expect(result.data).toBe(false);
    });

    it('should exclude specific equipment ID when checking uniqueness', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      await EquipmentService.isSerialNumberUnique('store-1', 'SN001', 'exclude-this-id');

      expect(mockSupabaseClient.from().neq).toHaveBeenCalledWith('id', 'exclude-this-id');
    });
  });
});