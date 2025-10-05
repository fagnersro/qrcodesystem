import { StoreService } from '../stores';
import { mockSupabaseClient } from '../__mocks__/client';

// Mock the client
jest.mock('../client', () => require('../__mocks__/client'));

describe('StoreService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getStores', () => {
    it('should fetch stores with default pagination', async () => {
      const mockStores = [
        { id: '1', name: 'Store 1', address: 'Address 1', qr_code: 'qr1', created_at: '2023-01-01', updated_at: '2023-01-01' },
        { id: '2', name: 'Store 2', address: 'Address 2', qr_code: 'qr2', created_at: '2023-01-01', updated_at: '2023-01-01' },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockStores,
        error: null,
        count: 2,
      });

      const result = await StoreService.getStores();

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('stores');
      expect(result.success).toBe(true);
      expect(result.data?.data).toEqual(mockStores);
      expect(result.data?.count).toBe(2);
    });

    it('should handle search filter', async () => {
      const mockStores = [
        { id: '1', name: 'Test Store', address: 'Test Address', qr_code: 'qr1', created_at: '2023-01-01', updated_at: '2023-01-01' },
      ];

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockStores,
        error: null,
        count: 1,
      });

      await StoreService.getStores({ search: 'Test' });

      expect(mockSupabaseClient.from().or).toHaveBeenCalledWith('name.ilike.%Test%,address.ilike.%Test%');
    });

    it('should handle database errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Database error' },
        count: null,
      });

      const result = await StoreService.getStores();

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to fetch stores');
    });
  });

  describe('getStoreById', () => {
    it('should fetch store by ID successfully', async () => {
      const mockStore = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Store',
        address: 'Test Address',
        qr_code: 'test-qr',
        created_at: '2023-01-01',
        updated_at: '2023-01-01',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockStore,
        error: null,
      });

      const result = await StoreService.getStoreById('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from).toHaveBeenCalledWith('stores');
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockStore);
    });

    it('should handle store not found', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await StoreService.getStoreById('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Store not found');
    });

    it('should handle database errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Database connection failed' },
      });

      const result = await StoreService.getStoreById('test-id');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to fetch store');
    });
  });

  describe('getStoreByQRCode', () => {
    it('should fetch store by QR code successfully', async () => {
      const mockStore = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Store',
        address: 'Test Address',
        qr_code: 'test-qr-code',
        created_at: '2023-01-01',
        updated_at: '2023-01-01',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockStore,
        error: null,
      });

      const result = await StoreService.getStoreByQRCode('test-qr-code');

      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('qr_code', 'test-qr-code');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockStore);
    });

    it('should handle QR code not found', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await StoreService.getStoreByQRCode('nonexistent-qr');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Store not found for this QR code');
    });
  });

  describe('createStore', () => {
    it('should create store successfully', async () => {
      const storeData = {
        name: 'New Store',
        address: 'New Address',
        qr_code: 'new-qr-code',
      };

      const mockCreatedStore = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        ...storeData,
        created_at: '2023-01-01',
        updated_at: '2023-01-01',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockCreatedStore,
        error: null,
      });

      const result = await StoreService.createStore(storeData);

      expect(mockSupabaseClient.from().insert).toHaveBeenCalledWith(storeData);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockCreatedStore);
    });

    it('should handle creation errors', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { message: 'Unique constraint violation' },
      });

      const result = await StoreService.createStore({
        name: 'Test Store',
        address: 'Test Address',
        qr_code: 'duplicate-qr',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to create store');
    });
  });

  describe('updateStore', () => {
    it('should update store successfully', async () => {
      const updateData = { name: 'Updated Store Name' };
      const mockUpdatedStore = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Updated Store Name',
        address: 'Test Address',
        qr_code: 'test-qr',
        created_at: '2023-01-01',
        updated_at: '2023-01-02',
      };

      mockSupabaseClient.from().single.mockResolvedValue({
        data: mockUpdatedStore,
        error: null,
      });

      const result = await StoreService.updateStore('123e4567-e89b-12d3-a456-426614174000', updateData);

      expect(mockSupabaseClient.from().update).toHaveBeenCalledWith(updateData);
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockUpdatedStore);
    });

    it('should handle store not found during update', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await StoreService.updateStore('nonexistent-id', { name: 'New Name' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Store not found');
    });
  });

  describe('deleteStore', () => {
    it('should delete store successfully', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: null,
      });

      const result = await StoreService.deleteStore('123e4567-e89b-12d3-a456-426614174000');

      expect(mockSupabaseClient.from().delete).toHaveBeenCalled();
      expect(mockSupabaseClient.from().eq).toHaveBeenCalledWith('id', '123e4567-e89b-12d3-a456-426614174000');
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle deletion errors', async () => {
      mockSupabaseClient.from().delete.mockResolvedValue({
        error: { message: 'Foreign key constraint violation' },
      });

      const result = await StoreService.deleteStore('test-id');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to delete store');
    });
  });

  describe('isQRCodeUnique', () => {
    it('should return true for unique QR code', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      const result = await StoreService.isQRCodeUnique('unique-qr-code');

      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should return false for duplicate QR code', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [{ id: 'existing-store-id' }],
        error: null,
      });

      const result = await StoreService.isQRCodeUnique('duplicate-qr-code');

      expect(result.success).toBe(true);
      expect(result.data).toBe(false);
    });

    it('should exclude specific store ID when checking uniqueness', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: [],
        error: null,
      });

      await StoreService.isQRCodeUnique('test-qr', 'exclude-this-id');

      expect(mockSupabaseClient.from().neq).toHaveBeenCalledWith('id', 'exclude-this-id');
    });
  });

  describe('getStoreWithEquipmentCount', () => {
    it('should return store with equipment count', async () => {
      const mockStore = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Store',
        address: 'Test Address',
        qr_code: 'test-qr',
        created_at: '2023-01-01',
        updated_at: '2023-01-01',
      };

      // Mock store fetch
      mockSupabaseClient.from().single
        .mockResolvedValueOnce({
          data: mockStore,
          error: null,
        })
        // Mock equipment count
        .mockResolvedValueOnce({
          count: 5,
          error: null,
        });

      const result = await StoreService.getStoreWithEquipmentCount('123e4567-e89b-12d3-a456-426614174000');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        ...mockStore,
        equipment_count: 5,
      });
    });

    it('should handle store not found', async () => {
      mockSupabaseClient.from().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'No rows found' },
      });

      const result = await StoreService.getStoreWithEquipmentCount('nonexistent-id');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Store not found');
    });
  });
});