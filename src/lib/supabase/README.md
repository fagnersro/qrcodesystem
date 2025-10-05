# Supabase Configuration

This directory contains the Supabase client configuration and TypeScript types for the QR Store Scanner system.

## Setup

1. **Environment Variables**: Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```

2. **Required Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
   - `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (for admin operations)

## Files

- `client.ts`: Main Supabase client configuration with TypeScript support
- `types.ts`: TypeScript interfaces for database tables and operations
- `config.ts`: Configuration constants and utility functions
- `index.ts`: Main export file for all Supabase functionality

## Usage

```typescript
import { supabase } from '@/lib/supabase';

// Example: Fetch stores
const { data: stores, error } = await supabase
  .from('stores')
  .select('*');
```

## Database Schema

The system expects the following tables in your Supabase database:

- `stores`: Store information with QR codes
- `equipments`: Equipment belonging to stores
- `maintenances`: Maintenance records for equipment
- `maintenance_photos`: Photos attached to maintenance records
- `schedules`: Future maintenance schedules

## Security

- Row Level Security (RLS) should be enabled on all tables
- Authentication is required for all operations
- Service role key should only be used for admin operations on the server side