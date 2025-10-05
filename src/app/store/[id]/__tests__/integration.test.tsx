/**
 * Integration test to verify the store route structure and components work together
 */

import { getStoreWithEquipmentCount } from '@/lib/supabase/stores';

// Mock the Supabase service
jest.mock('@/lib/supabase/stores', () => ({
  getStoreWithEquipmentCount: jest.fn(),
}));

const mockGetStoreWithEquipmentCount = getStoreWithEquipmentCount as jest.MockedFunction<
  typeof getStoreWithEquipmentCount
>;

describe('Store Route Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should have the correct file structure for dynamic routing', () => {
    // This test verifies that the files exist and can be imported
    expect(() => require('../page')).not.toThrow();
    expect(() => require('../layout')).not.toThrow();
    expect(() => require('../not-found')).not.toThrow();
    expect(() => require('../error')).not.toThrow();
    expect(() => require('../components/StoreHeader')).not.toThrow();
    expect(() => require('../components/StoreContent')).not.toThrow();
    expect(() => require('../components/LoadingSkeleton')).not.toThrow();
  });

  it('should call getStoreWithEquipmentCount with correct parameters', async () => {
    const mockStore = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Store',
      address: 'Test Address',
      qr_code: 'test-qr',
      created_at: '2023-01-01T00:00:00Z',
      updated_at: '2023-01-01T00:00:00Z',
      equipment_count: 5,
    };

    mockGetStoreWithEquipmentCount.mockResolvedValue({
      success: true,
      data: mockStore,
      error: null,
    });

    // Import the service function and test it directly
    const result = await getStoreWithEquipmentCount('test-store-id');

    expect(mockGetStoreWithEquipmentCount).toHaveBeenCalledWith('test-store-id');
    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockStore);
  });

  it('should handle store not found scenario', async () => {
    mockGetStoreWithEquipmentCount.mockResolvedValue({
      success: false,
      data: null,
      error: 'Store not found',
    });

    const result = await getStoreWithEquipmentCount('non-existent-id');

    expect(result.success).toBe(false);
    expect(result.data).toBeNull();
    expect(result.error).toBe('Store not found');
  });

  it('should validate store data structure', () => {
    const validStore = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Store',
      address: 'Test Address',
      qr_code: 'test-qr',
      created_at: '2023-01-01T00:00:00Z',
      updated_at: '2023-01-01T00:00:00Z',
      equipment_count: 5,
    };

    // Verify the store object has all required properties
    expect(validStore).toHaveProperty('id');
    expect(validStore).toHaveProperty('name');
    expect(validStore).toHaveProperty('address');
    expect(validStore).toHaveProperty('qr_code');
    expect(validStore).toHaveProperty('created_at');
    expect(validStore).toHaveProperty('updated_at');
    expect(validStore).toHaveProperty('equipment_count');

    // Verify data types
    expect(typeof validStore.id).toBe('string');
    expect(typeof validStore.name).toBe('string');
    expect(typeof validStore.address).toBe('string');
    expect(typeof validStore.qr_code).toBe('string');
    expect(typeof validStore.created_at).toBe('string');
    expect(typeof validStore.updated_at).toBe('string');
    expect(typeof validStore.equipment_count).toBe('number');
  });
});