import { Store, Equipment, Maintenance, Schedule } from '@/lib/supabase/types';

export const mockStore: Store & { equipment_count: number } = {
  id: 'store-1',
  name: 'Loja Centro',
  address: 'Rua das Flores, 123 - Centro',
  qr_code: 'QR123456',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  equipment_count: 3,
};

export const mockEquipments: Equipment[] = [
  {
    id: 'eq-1',
    store_id: 'store-1',
    name: 'Ar Condicionado Split',
    model: 'Samsung AR12',
    serial_number: 'SAM123456',
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'eq-2',
    store_id: 'store-1',
    name: 'Geladeira Comercial',
    model: 'Electrolux RE31',
    serial_number: 'ELE789012',
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'eq-3',
    store_id: 'store-1',
    name: 'Freezer Horizontal',
    model: 'Consul CHB53',
    serial_number: 'CON345678',
    status: 'maintenance',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];

export const mockMaintenances: Maintenance[] = [
  {
    id: 'maint-1',
    equipment_id: 'eq-1',
    service_type: 'Limpeza',
    technician_name: 'João Silva',
    status: 'completed',
    description: 'Limpeza completa do filtro e serpentina',
    service_date: '2024-01-15T10:00:00Z',
    created_at: '2024-01-15T10:00:00Z',
    photos: [
      {
        id: 'photo-1',
        maintenance_id: 'maint-1',
        photo_url: 'https://example.com/photo1.jpg',
        photo_name: 'antes_limpeza.jpg',
        created_at: '2024-01-15T10:00:00Z',
      },
    ],
  },
  {
    id: 'maint-2',
    equipment_id: 'eq-2',
    service_type: 'Reparo',
    technician_name: 'Maria Santos',
    status: 'completed',
    description: 'Troca do termostato defeituoso',
    service_date: '2024-01-10T14:00:00Z',
    created_at: '2024-01-10T14:00:00Z',
    photos: [],
  },
];

export const mockSchedules: Schedule[] = [
  {
    id: 'sched-1',
    equipment_id: 'eq-1',
    service_type: 'Manutenção Preventiva',
    technician_assigned: 'Carlos Oliveira',
    scheduled_date: '2024-02-15T09:00:00Z',
    status: 'scheduled',
    notes: 'Verificação geral e limpeza',
    created_at: '2024-01-20T00:00:00Z',
    equipment: mockEquipments[0],
  },
  {
    id: 'sched-2',
    equipment_id: 'eq-3',
    service_type: 'Reparo',
    technician_assigned: 'Ana Costa',
    scheduled_date: '2024-02-01T08:00:00Z',
    status: 'confirmed',
    notes: 'Verificar problema no compressor',
    created_at: '2024-01-18T00:00:00Z',
    equipment: mockEquipments[2],
  },
];