'use client';

import useSWR from 'swr';
import { getStoreWithEquipmentCount } from '@/lib/supabase/stores';
import { getEquipmentsByStoreId } from '@/lib/supabase/equipments';
import { getMaintenancesByStoreId } from '@/lib/supabase/maintenances';
import { getSchedulesByStoreId } from '@/lib/supabase/schedules';

// SWR configuration
const swrConfig = {
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
  refreshInterval: 30000, // 30 seconds
  dedupingInterval: 5000, // 5 seconds
  errorRetryCount: 3,
  errorRetryInterval: 1000,
};

// Store data hook
export function useStore(storeId: string) {
  const { data, error, isLoading, mutate } = useSWR(
    storeId ? `store-${storeId}` : null,
    async () => {
      const result = await getStoreWithEquipmentCount(storeId);
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch store');
      }
      return result.data;
    },
    swrConfig
  );

  return {
    store: data,
    isLoading,
    error,
    mutate,
  };
}

// Equipment data hook
export function useEquipments(storeId: string) {
  const { data, error, isLoading, mutate } = useSWR(
    storeId ? `equipments-${storeId}` : null,
    async () => {
      const result = await getEquipmentsByStoreId(storeId);
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch equipments');
      }
      return result.data?.data || [];
    },
    swrConfig
  );

  return {
    equipments: data || [],
    isLoading,
    error,
    mutate,
  };
}

// Maintenance data hook
export function useMaintenances(storeId: string) {
  const { data, error, isLoading, mutate } = useSWR(
    storeId ? `maintenances-${storeId}` : null,
    async () => {
      const result = await getMaintenancesByStoreId(storeId);
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch maintenances');
      }
      return result.data?.data || [];
    },
    swrConfig
  );

  return {
    maintenances: data || [],
    isLoading,
    error,
    mutate,
  };
}

// Schedule data hook
export function useSchedules(storeId: string) {
  const { data, error, isLoading, mutate } = useSWR(
    storeId ? `schedules-${storeId}` : null,
    async () => {
      const result = await getSchedulesByStoreId(storeId);
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch schedules');
      }
      return result.data?.data || [];
    },
    swrConfig
  );

  return {
    schedules: data || [],
    isLoading,
    error,
    mutate,
  };
}

// Combined hook for all store data
export function useStoreWithData(storeId: string) {
  const storeQuery = useStore(storeId);
  const equipmentsQuery = useEquipments(storeId);
  const maintenancesQuery = useMaintenances(storeId);
  const schedulesQuery = useSchedules(storeId);

  return {
    store: storeQuery.store,
    equipments: equipmentsQuery.equipments,
    maintenances: maintenancesQuery.maintenances,
    schedules: schedulesQuery.schedules,
    isLoading: storeQuery.isLoading || equipmentsQuery.isLoading || maintenancesQuery.isLoading || schedulesQuery.isLoading,
    error: storeQuery.error || equipmentsQuery.error || maintenancesQuery.error || schedulesQuery.error,
    mutate: {
      store: storeQuery.mutate,
      equipments: equipmentsQuery.mutate,
      maintenances: maintenancesQuery.mutate,
      schedules: schedulesQuery.mutate,
    },
  };
}