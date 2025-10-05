import { supabase } from './client';
import { SUPABASE_CONFIG } from './config';
import type { Database } from './types';

// Utility function to check Supabase connection
export const checkSupabaseConnection = async (): Promise<boolean> => {
  try {
    const { data, error } = await supabase.from('stores').select('count').limit(1);
    return !error;
  } catch (error) {
    console.error('Supabase connection check failed:', error);
    return false;
  }
};

// Utility function to handle Supabase errors
export const handleSupabaseError = (error: any): string => {
  if (!error) return '';
  
  // Handle common Supabase error patterns
  if (error.code === 'PGRST116') {
    return SUPABASE_CONFIG.ERRORS.NOT_FOUND;
  }
  
  if (error.code === '42501') {
    return SUPABASE_CONFIG.ERRORS.UNAUTHORIZED;
  }
  
  if (error.message?.includes('network')) {
    return SUPABASE_CONFIG.ERRORS.NETWORK_ERROR;
  }
  
  // Return the original error message if no specific handling
  return error.message || 'An unexpected error occurred';
};

// Utility function to format Supabase timestamps
export const formatSupabaseTimestamp = (timestamp: string): Date => {
  return new Date(timestamp);
};

// Utility function to create a Supabase-compatible timestamp
export const createSupabaseTimestamp = (date: Date = new Date()): string => {
  return date.toISOString();
};