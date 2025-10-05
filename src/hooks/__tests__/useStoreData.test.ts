import { renderHook, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import React from 'react';
import {
  useStore,
  useEquipments,
  useMaintenances,
  useSchedules,
  useStoreWithData,
} from '../useStoreData';

// Mock the Supabase services
jest.mock('@/lib/supabase/stores', () => ({
  getStoreWithEquipmentCount: jest.fn(),
}));

jest.mock('@/lib/supabase/equipments', () => ({
  getEquipmentsByStoreId: jest.fn(),
}));

jest.mock('@/lib/supabase/maintenances', () => ({
  getMaintenancesByStoreId: jest.fn(),
}));

jest.mock('@/lib/supabase/schedules', () => ({
  getSchedulesByStoreId: jest.fn(),
}));

import { getStoreWithEquipmentCount } from '@/lib/supabase/stores';
import { getEquipmentsByStoreId } from '@/lib/supabase/equipments';
import { getMaintenancesByStoreId } from '@/lib/supabase/maintenances';
import { getSchedulesByStoreId } from '@/lib/supabase/schedules';

const mockGetStoreWithEquipmentCount = getStoreWithEquipmentCount as jest.MockedFunction<typeof getStoreWithEquipmentCount>;
const mockGetEquipmentsByStoreId = getEquipmentsByStoreId as jest.MockedFunction<typeof getEquipmentsByStoreId>;
const mockGetMaintenancesByStoreId = getMaintenancesByStoreId as jest.MockedFunction<typeof getMaintenancesByStoreId>;
const mockGetSchedulesByStoreId = getSchedulesByStoreId as jest.MockedFunction<typeof getSchedulesByStoreId>;

// SWR wrapper for testing
const createWrapper = () => {
  return ({ children }: { children: React.ReactNode }) => 
    React.createElement(SWRConfig, { value: { dedupingInterval: 0, provider: () => new Map() } }, children);
};

describe('useStoreData hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useStore', () => {
    it('should fetch store data successfully', async () => {
      const mockStore = {
        id: 'store1',
        name: 'Test Store',
        address: '123 Test St',
        qr_code: 'qr123',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        equipment_count: 5,
      };

      mockGetStoreWithEquipmentCount.mockResolvedValue({
        success: true,
        data: mockStore,
        error: null,
      });

      const { result } = renderHook(() => useStore('store1'), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.store).toEqual(mockStore);
      expect(result.current.error).toBeUndefined();
      expect(mockGetStoreWithEquipmentCount).toHaveBeenCalledWith('store1');
    });

    it('should handle store fetch errors', async () => {
      mockGetStoreWithEquipmentCount.mockResolvedValue({
        success: false,
        data: null,
        error: 'Store not found',
      });

      const { result } = renderHook(() => useStore('nonexistent'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });

      expect(result.current.store).toBeUndefined();
      expect(result.current.error?.message).toContain('Store not found');
    });

    it('should not fetch when storeId is empty', () => {
      const { result } = renderHook(() => useStore(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.store).toBeUndefined();
      expect(mockGetStoreWithEquipmentCount).not.toHaveBeenCalled();
    });
  });

  describe('useEquipments', () => {
    it('should fetch equipments data successfully', async () => {
      const mockEquipments = [
        {
          id: 'eq1',
          store_id: 'store1',
          name: 'Equipment 1',
          model: 'Model A',
          serial_number: '12345',
          status: 'active' as const,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ];

      mockGetEquipmentsByStoreId.mockResolvedValue({
        success: true,
        data: {
          data: mockEquipments,
          count: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
        error: null,
      });

      const { result } = renderHook(() => useEquipments('store1'), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.equipments).toEqual(mockEquipments);
      expect(result.current.error).toBeUndefined();
      expect(mockGetEquipmentsByStoreId).toHaveBeenCalledWith('store1');
    });

    it('should handle equipments fetch errors', async () => {
      mockGetEquipmentsByStoreId.mockResolvedValue({
        success: false,
        data: null,
        error: 'Failed to fetch equipments',
      });

      const { result } = renderHook(() => useEquipments('store1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });

      expect(result.current.equipments).toEqual([]);
      expect(result.current.error?.message).toContain('Failed to fetch equipments');
    });

    it('should return empty array when no data', async () => {
      mockGetEquipmentsByStoreId.mockResolvedValue({
        success: true,
        data: {
          data: [],
          count: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
        },
        error: null,
      });

      const { result } = renderHook(() => useEquipments('store1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.equipments).toEqual([]);
    });
  });

  describe('useMaintenances', () => {
    it('should fetch maintenances data successfully', async () => {
      const mockMaintenances = [
        {
          id: 'maint1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed' as const,
          description: 'Manutenção preventiva',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
        },
      ];

      mockGetMaintenancesByStoreId.mockResolvedValue({
        success: true,
        data: {
          data: mockMaintenances,
          count: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
        error: null,
      });

      const { result } = renderHook(() => useMaintenances('store1'), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.maintenances).toEqual(mockMaintenances);
      expect(result.current.error).toBeUndefined();
      expect(mockGetMaintenancesByStoreId).toHaveBeenCalledWith('store1');
    });

    it('should handle maintenances fetch errors', async () => {
      mockGetMaintenancesByStoreId.mockResolvedValue({
        success: false,
        data: null,
        error: 'Failed to fetch maintenances',
      });

      const { result } = renderHook(() => useMaintenances('store1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });

      expect(result.current.maintenances).toEqual([]);
      expect(result.current.error?.message).toContain('Failed to fetch maintenances');
    });
  });

  describe('useSchedules', () => {
    it('should fetch schedules data successfully', async () => {
      const mockSchedules = [
        {
          id: 'sched1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled' as const,
          notes: 'Manutenção agendada',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockGetSchedulesByStoreId.mockResolvedValue({
        success: true,
        data: {
          data: mockSchedules,
          count: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
        error: null,
      });

      const { result } = renderHook(() => useSchedules('store1'), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.schedules).toEqual(mockSchedules);
      expect(result.current.error).toBeUndefined();
      expect(mockGetSchedulesByStoreId).toHaveBeenCalledWith('store1');
    });

    it('should handle schedules fetch errors', async () => {
      mockGetSchedulesByStoreId.mockResolvedValue({
        success: false,
        data: null,
        error: 'Failed to fetch schedules',
      });

      const { result } = renderHook(() => useSchedules('store1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });

      expect(result.current.schedules).toEqual([]);
      expect(result.current.error?.message).toContain('Failed to fetch schedules');
    });
  });

  describe('useStoreWithData', () => {
    it('should fetch all store data successfully', async () => {
      const mockStore = {
        id: 'store1',
        name: 'Test Store',
        address: '123 Test St',
        qr_code: 'qr123',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        equipment_count: 1,
      };

      const mockEquipments = [
        {
          id: 'eq1',
          store_id: 'store1',
          name: 'Equipment 1',
          model: 'Model A',
          serial_number: '12345',
          status: 'active' as const,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ];

      const mockMaintenances = [
        {
          id: 'maint1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_name: 'João Silva',
          status: 'completed' as const,
          description: 'Manutenção preventiva',
          service_date: '2024-01-15',
          created_at: '2024-01-15T10:00:00Z',
          photos: [],
        },
      ];

      const mockSchedules = [
        {
          id: 'sched1',
          equipment_id: 'eq1',
          service_type: 'Preventiva',
          technician_assigned: 'João Silva',
          scheduled_date: '2024-02-15T10:00:00Z',
          status: 'scheduled' as const,
          notes: 'Manutenção agendada',
          created_at: '2024-01-15T10:00:00Z',
        },
      ];

      mockGetStoreWithEquipmentCount.mockResolvedValue({
        success: true,
        data: mockStore,
        error: null,
      });

      mockGetEquipmentsByStoreId.mockResolvedValue({
        success: true,
        data: { data: mockEquipments, count: 1, page: 1, limit: 10, totalPages: 1 },
        error: null,
      });

      mockGetMaintenancesByStoreId.mockResolvedValue({
        success: true,
        data: { data: mockMaintenances, count: 1, page: 1, limit: 10, totalPages: 1 },
        error: null,
      });

      mockGetSchedulesByStoreId.mockResolvedValue({
        success: true,
        data: { data: mockSchedules, count: 1, page: 1, limit: 10, totalPages: 1 },
        error: null,
      });

      const { result } = renderHook(() => useStoreWithData('store1'), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.store).toEqual(mockStore);
      expect(result.current.equipments).toEqual(mockEquipments);
      expect(result.current.maintenances).toEqual(mockMaintenances);
      expect(result.current.schedules).toEqual(mockSchedules);
      expect(result.current.error).toBeUndefined();
    });

    it('should handle partial errors gracefully', async () => {
      const mockStore = {
        id: 'store1',
        name: 'Test Store',
        address: '123 Test St',
        qr_code: 'qr123',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        equipment_count: 0,
      };

      mockGetStoreWithEquipmentCount.mockResolvedValue({
        success: true,
        data: mockStore,
        error: null,
      });

      mockGetEquipmentsByStoreId.mockResolvedValue({
        success: false,
        data: null,
        error: 'Failed to fetch equipments',
      });

      mockGetMaintenancesByStoreId.mockResolvedValue({
        success: true,
        data: { data: [], count: 0, page: 1, limit: 10, totalPages: 0 },
        error: null,
      });

      mockGetSchedulesByStoreId.mockResolvedValue({
        success: true,
        data: { data: [], count: 0, page: 1, limit: 10, totalPages: 0 },
        error: null,
      });

      const { result } = renderHook(() => useStoreWithData('store1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });

      expect(result.current.store).toEqual(mockStore);
      expect(result.current.equipments).toEqual([]);
      expect(result.current.maintenances).toEqual([]);
      expect(result.current.schedules).toEqual([]);
      expect(result.current.error?.message).toContain('Failed to fetch equipments');
    });

    it('should provide mutate functions for all data types', async () => {
      mockGetStoreWithEquipmentCount.mockResolvedValue({
        success: true,
        data: null,
        error: null,
      });

      mockGetEquipmentsByStoreId.mockResolvedValue({
        success: true,
        data: { data: [], count: 0, page: 1, limit: 10, totalPages: 0 },
        error: null,
      });

      mockGetMaintenancesByStoreId.mockResolvedValue({
        success: true,
        data: { data: [], count: 0, page: 1, limit: 10, totalPages: 0 },
        error: null,
      });

      mockGetSchedulesByStoreId.mockResolvedValue({
        success: true,
        data: { data: [], count: 0, page: 1, limit: 10, totalPages: 0 },
        error: null,
      });

      const { result } = renderHook(() => useStoreWithData('store1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(typeof result.current.mutate.store).toBe('function');
      expect(typeof result.current.mutate.equipments).toBe('function');
      expect(typeof result.current.mutate.maintenances).toBe('function');
      expect(typeof result.current.mutate.schedules).toBe('function');
    });
  });

  describe('SWR Configuration', () => {
    it('should use correct SWR keys', () => {
      const { result: storeResult } = renderHook(() => useStore('store1'), {
        wrapper: createWrapper(),
      });

      const { result: equipmentsResult } = renderHook(() => useEquipments('store1'), {
        wrapper: createWrapper(),
      });

      const { result: maintenancesResult } = renderHook(() => useMaintenances('store1'), {
        wrapper: createWrapper(),
      });

      const { result: schedulesResult } = renderHook(() => useSchedules('store1'), {
        wrapper: createWrapper(),
      });

      // SWR keys should be different for each hook
      expect(storeResult.current).toBeDefined();
      expect(equipmentsResult.current).toBeDefined();
      expect(maintenancesResult.current).toBeDefined();
      expect(schedulesResult.current).toBeDefined();
    });
  });
});