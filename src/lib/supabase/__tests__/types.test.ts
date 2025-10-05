import { describe, it, expect } from '@jest/globals';
import {
  validateStore,
  validateStoreInsert,
  validateEquipment,
  validateEquipmentInsert,
  validateMaintenance,
  validateMaintenanceInsert,
  validateSchedule,
  validateScheduleInsert,
  StoreSchema,
  EquipmentSchema,
  MaintenanceSchema,
  ScheduleSchema,
} from '../types';

describe('Type Validation', () => {
  describe('Store Validation', () => {
    it('should validate a complete store object', () => {
      const validStore = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Loja Teste',
        address: 'Rua Teste, 123',
        qr_code: 'QR123456',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        equipment_count: 5,
      };

      expect(() => validateStore(validStore)).not.toThrow();
      expect(StoreSchema.parse(validStore)).toEqual(validStore);
    });

    it('should validate store insert data', () => {
      const validStoreInsert = {
        name: 'Nova Loja',
        address: 'Rua Nova, 456',
        qr_code: 'QR789012',
      };

      expect(() => validateStoreInsert(validStoreInsert)).not.toThrow();
    });

    it('should reject invalid store data', () => {
      const invalidStore = {
        id: 'invalid-uuid',
        name: '',
        address: '',
        qr_code: '',
        created_at: 'invalid-date',
        updated_at: 'invalid-date',
      };

      expect(() => validateStore(invalidStore)).toThrow();
    });
  });

  describe('Equipment Validation', () => {
    it('should validate a complete equipment object', () => {
      const validEquipment = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        store_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Equipamento Teste',
        model: 'Modelo X',
        serial_number: 'SN123456',
        status: 'active' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      expect(() => validateEquipment(validEquipment)).not.toThrow();
      expect(EquipmentSchema.parse(validEquipment)).toEqual(validEquipment);
    });

    it('should validate equipment insert data', () => {
      const validEquipmentInsert = {
        store_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Novo Equipamento',
        model: 'Modelo Y',
        serial_number: 'SN789012',
        status: 'active' as const,
      };

      expect(() => validateEquipmentInsert(validEquipmentInsert)).not.toThrow();
    });

    it('should reject invalid equipment status', () => {
      const invalidEquipment = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        store_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Equipamento Teste',
        model: 'Modelo X',
        serial_number: 'SN123456',
        status: 'invalid-status',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      expect(() => validateEquipment(invalidEquipment)).toThrow();
    });
  });

  describe('Maintenance Validation', () => {
    it('should validate a complete maintenance object', () => {
      const validMaintenance = {
        id: '123e4567-e89b-12d3-a456-426614174002',
        equipment_id: '123e4567-e89b-12d3-a456-426614174001',
        service_type: 'Manutenção Preventiva',
        technician_name: 'João Silva',
        status: 'completed' as const,
        description: 'Manutenção realizada com sucesso',
        service_date: '2024-01-01T10:00:00Z',
        created_at: '2024-01-01T00:00:00Z',
        photos: [],
      };

      expect(() => validateMaintenance(validMaintenance)).not.toThrow();
      expect(MaintenanceSchema.parse(validMaintenance)).toEqual(validMaintenance);
    });

    it('should validate maintenance insert data', () => {
      const validMaintenanceInsert = {
        equipment_id: '123e4567-e89b-12d3-a456-426614174001',
        service_type: 'Manutenção Corretiva',
        technician_name: 'Maria Santos',
        status: 'in_progress' as const,
        description: 'Reparo em andamento',
        service_date: '2024-01-02T14:00:00Z',
      };

      expect(() => validateMaintenanceInsert(validMaintenanceInsert)).not.toThrow();
    });
  });

  describe('Schedule Validation', () => {
    it('should validate a complete schedule object', () => {
      const validSchedule = {
        id: '123e4567-e89b-12d3-a456-426614174003',
        equipment_id: '123e4567-e89b-12d3-a456-426614174001',
        service_type: 'Manutenção Programada',
        technician_assigned: 'Carlos Oliveira',
        scheduled_date: '2024-01-15T09:00:00Z',
        status: 'scheduled' as const,
        notes: 'Verificar funcionamento geral',
        created_at: '2024-01-01T00:00:00Z',
      };

      expect(() => validateSchedule(validSchedule)).not.toThrow();
      expect(ScheduleSchema.parse(validSchedule)).toEqual(validSchedule);
    });

    it('should validate schedule insert data', () => {
      const validScheduleInsert = {
        equipment_id: '123e4567-e89b-12d3-a456-426614174001',
        service_type: 'Inspeção',
        technician_assigned: 'Ana Costa',
        scheduled_date: '2024-01-20T16:00:00Z',
        status: 'confirmed' as const,
        notes: 'Inspeção de rotina',
      };

      expect(() => validateScheduleInsert(validScheduleInsert)).not.toThrow();
    });
  });
});