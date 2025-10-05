import { describe, it, expect } from '@jest/globals';

// Mock environment variables to prevent client initialization
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-key';

import {
  StoreService,
  EquipmentService,
  MaintenanceService,
  ScheduleService
} from '../index';

describe('Supabase Services', () => {
  describe('StoreService', () => {
    it('should have all required methods', () => {
      expect(typeof StoreService.getStores).toBe('function');
      expect(typeof StoreService.getStoreById).toBe('function');
      expect(typeof StoreService.getStoreByQRCode).toBe('function');
      expect(typeof StoreService.createStore).toBe('function');
      expect(typeof StoreService.updateStore).toBe('function');
      expect(typeof StoreService.deleteStore).toBe('function');
      expect(typeof StoreService.isQRCodeUnique).toBe('function');
      expect(typeof StoreService.getStoreWithEquipmentCount).toBe('function');
    });
  });

  describe('EquipmentService', () => {
    it('should have all required methods', () => {
      expect(typeof EquipmentService.getEquipments).toBe('function');
      expect(typeof EquipmentService.getEquipmentsByStoreId).toBe('function');
      expect(typeof EquipmentService.getEquipmentById).toBe('function');
      expect(typeof EquipmentService.createEquipment).toBe('function');
      expect(typeof EquipmentService.updateEquipment).toBe('function');
      expect(typeof EquipmentService.deleteEquipment).toBe('function');
      expect(typeof EquipmentService.updateEquipmentStatus).toBe('function');
      expect(typeof EquipmentService.getEquipmentCountByStore).toBe('function');
      expect(typeof EquipmentService.getEquipmentCountByStatus).toBe('function');
      expect(typeof EquipmentService.isSerialNumberUnique).toBe('function');
    });
  });

  describe('MaintenanceService', () => {
    it('should have all required methods', () => {
      expect(typeof MaintenanceService.getMaintenances).toBe('function');
      expect(typeof MaintenanceService.getMaintenancesByEquipmentId).toBe('function');
      expect(typeof MaintenanceService.getMaintenancesByStoreId).toBe('function');
      expect(typeof MaintenanceService.getMaintenanceById).toBe('function');
      expect(typeof MaintenanceService.createMaintenance).toBe('function');
      expect(typeof MaintenanceService.updateMaintenance).toBe('function');
      expect(typeof MaintenanceService.deleteMaintenance).toBe('function');
      expect(typeof MaintenanceService.updateMaintenanceStatus).toBe('function');
      expect(typeof MaintenanceService.addMaintenancePhoto).toBe('function');
      expect(typeof MaintenanceService.removeMaintenancePhoto).toBe('function');
      expect(typeof MaintenanceService.getMaintenancePhotos).toBe('function');
      expect(typeof MaintenanceService.getMaintenanceStats).toBe('function');
    });
  });

  describe('ScheduleService', () => {
    it('should have all required methods', () => {
      expect(typeof ScheduleService.getSchedules).toBe('function');
      expect(typeof ScheduleService.getSchedulesByEquipmentId).toBe('function');
      expect(typeof ScheduleService.getSchedulesByStoreId).toBe('function');
      expect(typeof ScheduleService.getUpcomingSchedules).toBe('function');
      expect(typeof ScheduleService.getSchedulesNext24Hours).toBe('function');
      expect(typeof ScheduleService.getScheduleById).toBe('function');
      expect(typeof ScheduleService.createSchedule).toBe('function');
      expect(typeof ScheduleService.updateSchedule).toBe('function');
      expect(typeof ScheduleService.deleteSchedule).toBe('function');
      expect(typeof ScheduleService.updateScheduleStatus).toBe('function');
      expect(typeof ScheduleService.checkScheduleConflicts).toBe('function');
      expect(typeof ScheduleService.getScheduleStats).toBe('function');
    });
  });
});