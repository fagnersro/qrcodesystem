import { z } from 'zod';

// Zod Validation Schemas
export const StoreSchema = z.object({
  id: z.uuid('ID deve ser um UUID válido'),
  name: z.string().min(1, 'Nome da loja é obrigatório').max(255),
  address: z.string().min(1, 'Endereço é obrigatório').max(500),
  qr_code: z.string().min(1, 'QR Code é obrigatório'),
  created_at: z.string().datetime('Data de criação deve ser um datetime válido'),
  updated_at: z.string().datetime('Data de atualização deve ser um datetime válido'),
  equipment_count: z.number().int().min(0).optional(),
});

export const StoreInsertSchema = StoreSchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
  equipment_count: true,
});

export const StoreUpdateSchema = StoreInsertSchema.partial();

// Database Types
export interface Store {
  id: string;
  name: string;
  address: string;
  qr_code: string;
  created_at: string;
  updated_at: string;
  equipment_count?: number;
}

export const EquipmentStatusSchema = z.enum(['active', 'inactive', 'maintenance']);

export const EquipmentSchema = z.object({
  id: z.uuid('ID deve ser um UUID válido'),
  store_id: z.uuid('ID da loja deve ser um UUID válido'),
  name: z.string().min(1, 'Nome do equipamento é obrigatório').max(255),
  model: z.string().min(1, 'Modelo é obrigatório').max(255),
  serial_number: z.string().min(1, 'Número de série é obrigatório').max(255),
  status: EquipmentStatusSchema,
  created_at: z.string().datetime('Data de criação deve ser um datetime válido'),
  updated_at: z.string().datetime('Data de atualização deve ser um datetime válido'),
});

export const EquipmentInsertSchema = EquipmentSchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const EquipmentUpdateSchema = EquipmentInsertSchema.partial();

export interface Equipment {
  id: string;
  store_id: string;
  name: string;
  model: string;
  serial_number: string;
  status: 'active' | 'inactive' | 'maintenance';
  created_at: string;
  updated_at: string;
}

export const MaintenanceStatusSchema = z.enum(['completed', 'in_progress', 'cancelled']);

export const MaintenancePhotoSchema = z.object({
  id: z.uuid('ID deve ser um UUID válido'),
  maintenance_id: z.uuid('ID da manutenção deve ser um UUID válido'),
  photo_url: z.string().url('URL da foto deve ser válida'),
  photo_name: z.string().min(1, 'Nome da foto é obrigatório').max(255),
  created_at: z.string().datetime('Data de criação deve ser um datetime válido'),
});

export const MaintenancePhotoInsertSchema = MaintenancePhotoSchema.omit({
  id: true,
  created_at: true,
});

export const MaintenancePhotoUpdateSchema = MaintenancePhotoInsertSchema.partial();

export const MaintenanceSchema = z.object({
  id: z.uuid('ID deve ser um UUID válido'),
  equipment_id: z.uuid('ID do equipamento deve ser um UUID válido'),
  service_type: z.string().min(1, 'Tipo de serviço é obrigatório').max(255),
  technician_name: z.string().min(1, 'Nome do técnico é obrigatório').max(255),
  status: MaintenanceStatusSchema,
  description: z.string().max(2000, 'Descrição deve ter no máximo 2000 caracteres'),
  service_date: z.string().datetime('Data do serviço deve ser um datetime válido'),
  created_at: z.string().datetime('Data de criação deve ser um datetime válido'),
  photos: z.array(MaintenancePhotoSchema).default([]),
});

export const MaintenanceInsertSchema = MaintenanceSchema.omit({
  id: true,
  created_at: true,
  photos: true,
});

export const MaintenanceUpdateSchema = MaintenanceInsertSchema.partial();

export interface Maintenance {
  id: string;
  equipment_id: string;
  service_type: string;
  technician_name: string;
  status: 'completed' | 'in_progress' | 'cancelled';
  description: string;
  service_date: string;
  created_at: string;
  photos: MaintenancePhoto[];
}

export interface MaintenancePhoto {
  id: string;
  maintenance_id: string;
  photo_url: string;
  photo_name: string;
  created_at: string;
}

export const ScheduleStatusSchema = z.enum(['scheduled', 'confirmed', 'cancelled']);

export const ScheduleSchema = z.object({
  id: z.uuid('ID deve ser um UUID válido'),
  equipment_id: z.uuid('ID do equipamento deve ser um UUID válido'),
  service_type: z.string().min(1, 'Tipo de serviço é obrigatório').max(255),
  technician_assigned: z.string().min(1, 'Técnico designado é obrigatório').max(255),
  scheduled_date: z.string().datetime('Data agendada deve ser um datetime válido'),
  status: ScheduleStatusSchema,
  notes: z.string().max(1000, 'Notas devem ter no máximo 1000 caracteres').default(''),
  created_at: z.string().datetime('Data de criação deve ser um datetime válido'),
  equipment: EquipmentSchema.optional(),
});

export const ScheduleInsertSchema = ScheduleSchema.omit({
  id: true,
  created_at: true,
  equipment: true,
});

export const ScheduleUpdateSchema = ScheduleInsertSchema.partial();

export interface Schedule {
  id: string;
  equipment_id: string;
  service_type: string;
  technician_assigned: string;
  scheduled_date: string;
  status: 'scheduled' | 'confirmed' | 'cancelled';
  notes: string;
  created_at: string;
  equipment?: Equipment;
}

// Utility Types for Database Operations
export type StoreInsert = z.infer<typeof StoreInsertSchema>;
export type StoreUpdate = z.infer<typeof StoreUpdateSchema>;

export type EquipmentInsert = z.infer<typeof EquipmentInsertSchema>;
export type EquipmentUpdate = z.infer<typeof EquipmentUpdateSchema>;

export type MaintenanceInsert = z.infer<typeof MaintenanceInsertSchema>;
export type MaintenanceUpdate = z.infer<typeof MaintenanceUpdateSchema>;

export type MaintenancePhotoInsert = z.infer<typeof MaintenancePhotoInsertSchema>;
export type MaintenancePhotoUpdate = z.infer<typeof MaintenancePhotoUpdateSchema>;

export type ScheduleInsert = z.infer<typeof ScheduleInsertSchema>;
export type ScheduleUpdate = z.infer<typeof ScheduleUpdateSchema>;

// Status Types
export type EquipmentStatus = z.infer<typeof EquipmentStatusSchema>;
export type MaintenanceStatus = z.infer<typeof MaintenanceStatusSchema>;
export type ScheduleStatus = z.infer<typeof ScheduleStatusSchema>;

// API Response Types
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Query Options Types
export interface QueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: Record<string, any>;
}

export interface StoreQueryOptions extends QueryOptions {
  search?: string;
}

export interface EquipmentQueryOptions extends QueryOptions {
  storeId?: string;
  status?: EquipmentStatus;
  search?: string;
}

export interface MaintenanceQueryOptions extends QueryOptions {
  equipmentId?: string;
  storeId?: string;
  status?: MaintenanceStatus;
  dateFrom?: string;
  dateTo?: string;
  technician?: string;
}

export interface ScheduleQueryOptions extends QueryOptions {
  equipmentId?: string;
  storeId?: string;
  status?: ScheduleStatus;
  dateFrom?: string;
  dateTo?: string;
  technician?: string;
  upcoming?: boolean;
}

// Database schema type for Supabase
export interface Database {
  public: {
    Tables: {
      stores: {
        Row: Store;
        Insert: StoreInsert;
        Update: StoreUpdate;
      };
      equipments: {
        Row: Equipment;
        Insert: EquipmentInsert;
        Update: EquipmentUpdate;
      };
      maintenances: {
        Row: Omit<Maintenance, 'photos'>;
        Insert: MaintenanceInsert;
        Update: MaintenanceUpdate;
      };
      maintenance_photos: {
        Row: MaintenancePhoto;
        Insert: MaintenancePhotoInsert;
        Update: MaintenancePhotoUpdate;
      };
      schedules: {
        Row: Omit<Schedule, 'equipment'>;
        Insert: ScheduleInsert;
        Update: ScheduleUpdate;
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      equipment_status: EquipmentStatus;
      maintenance_status: MaintenanceStatus;
      schedule_status: ScheduleStatus;
    };
  };
}

// Validation Helper Functions
export const validateStore = (data: unknown): Store => {
  return StoreSchema.parse(data);
};

export const validateStoreInsert = (data: unknown): StoreInsert => {
  return StoreInsertSchema.parse(data);
};

export const validateStoreUpdate = (data: unknown): StoreUpdate => {
  return StoreUpdateSchema.parse(data);
};

export const validateEquipment = (data: unknown): Equipment => {
  return EquipmentSchema.parse(data);
};

export const validateEquipmentInsert = (data: unknown): EquipmentInsert => {
  return EquipmentInsertSchema.parse(data);
};

export const validateEquipmentUpdate = (data: unknown): EquipmentUpdate => {
  return EquipmentUpdateSchema.parse(data);
};

export const validateMaintenance = (data: unknown): Maintenance => {
  return MaintenanceSchema.parse(data);
};

export const validateMaintenanceInsert = (data: unknown): MaintenanceInsert => {
  return MaintenanceInsertSchema.parse(data);
};

export const validateMaintenanceUpdate = (data: unknown): MaintenanceUpdate => {
  return MaintenanceUpdateSchema.parse(data);
};

export const validateMaintenancePhoto = (data: unknown): MaintenancePhoto => {
  return MaintenancePhotoSchema.parse(data);
};

export const validateMaintenancePhotoInsert = (data: unknown): MaintenancePhotoInsert => {
  return MaintenancePhotoInsertSchema.parse(data);
};

export const validateSchedule = (data: unknown): Schedule => {
  return ScheduleSchema.parse(data);
};

export const validateScheduleInsert = (data: unknown): ScheduleInsert => {
  return ScheduleInsertSchema.parse(data);
};

export const validateScheduleUpdate = (data: unknown): ScheduleUpdate => {
  return ScheduleUpdateSchema.parse(data);
};