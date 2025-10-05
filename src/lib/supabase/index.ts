// Main Supabase exports
export { supabase, createAdminClient } from './client';
export type { Database } from './types';
export * from './types';
export * from './config';
export * from './utils';

// Data access services
export * from './stores';
export * from './equipments';
export * from './maintenances';
export * from './schedules';

// Validate configuration on import
import { validateSupabaseConfig } from './config';

// Only validate in browser environment to avoid SSR issues
if (typeof window !== 'undefined') {
  validateSupabaseConfig();
}