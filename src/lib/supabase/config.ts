// Supabase configuration constants and utilities

export const SUPABASE_CONFIG = {
  // Storage bucket names
  STORAGE_BUCKETS: {
    MAINTENANCE_PHOTOS: 'maintenance-photos',
  },
  
  // Table names
  TABLES: {
    STORES: 'stores',
    EQUIPMENTS: 'equipments', 
    MAINTENANCES: 'maintenances',
    MAINTENANCE_PHOTOS: 'maintenance_photos',
    SCHEDULES: 'schedules',
  },
  
  // RLS policies
  POLICIES: {
    AUTHENTICATED_READ: 'authenticated_read',
    AUTHENTICATED_WRITE: 'authenticated_write',
  },
  
  // Error messages
  ERRORS: {
    UNAUTHORIZED: 'Unauthorized access',
    NOT_FOUND: 'Resource not found',
    NETWORK_ERROR: 'Network connection error',
    VALIDATION_ERROR: 'Data validation error',
  },
} as const;

// Utility function to check if we're in a browser environment
export const isBrowser = typeof window !== 'undefined';

// Utility function to get public file URL from Supabase Storage
export const getPublicUrl = (bucket: string, path: string): string => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
  }
  
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
};

// Utility function to validate environment variables
export const validateSupabaseConfig = (): void => {
  const requiredEnvVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ];

  const missingVars = requiredEnvVars.filter(
    (varName) => !process.env[varName]
  );

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`
    );
  }
};