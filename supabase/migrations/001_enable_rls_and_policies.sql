-- Enable Row Level Security on all tables
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenances ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;

-- Create store_access table for managing user permissions
CREATE TABLE IF NOT EXISTS store_access (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'technician', 'viewer')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, store_id)
);

-- Enable RLS on store_access table
ALTER TABLE store_access ENABLE ROW LEVEL SECURITY;

-- Create function to check store access
CREATE OR REPLACE FUNCTION check_store_access(store_uuid UUID, required_role TEXT DEFAULT 'viewer')
RETURNS BOOLEAN AS $$
DECLARE
  user_role TEXT;
  role_level INTEGER;
  required_level INTEGER;
BEGIN
  -- Get user's role for this store
  SELECT role INTO user_role
  FROM store_access
  WHERE user_id = auth.uid() AND store_id = store_uuid;
  
  -- If no access record found, deny access
  IF user_role IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Define role hierarchy
  role_level := CASE user_role
    WHEN 'viewer' THEN 1
    WHEN 'technician' THEN 2
    WHEN 'admin' THEN 3
    ELSE 0
  END;
  
  required_level := CASE required_role
    WHEN 'viewer' THEN 1
    WHEN 'technician' THEN 2
    WHEN 'admin' THEN 3
    ELSE 0
  END;
  
  RETURN role_level >= required_level;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Stores policies
CREATE POLICY "Users can view stores they have access to" ON stores
  FOR SELECT USING (check_store_access(id, 'viewer'));

CREATE POLICY "Admins can update stores" ON stores
  FOR UPDATE USING (check_store_access(id, 'admin'));

CREATE POLICY "Admins can insert stores" ON stores
  FOR INSERT WITH CHECK (check_store_access(id, 'admin'));

-- Equipments policies
CREATE POLICY "Users can view equipments in accessible stores" ON equipments
  FOR SELECT USING (check_store_access(store_id, 'viewer'));

CREATE POLICY "Technicians can update equipments" ON equipments
  FOR UPDATE USING (check_store_access(store_id, 'technician'));

CREATE POLICY "Technicians can insert equipments" ON equipments
  FOR INSERT WITH CHECK (check_store_access(store_id, 'technician'));

-- Maintenances policies
CREATE POLICY "Users can view maintenances for accessible equipment" ON maintenances
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM equipments e
      WHERE e.id = maintenances.equipment_id
      AND check_store_access(e.store_id, 'viewer')
    )
  );

CREATE POLICY "Technicians can insert maintenances" ON maintenances
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM equipments e
      WHERE e.id = maintenances.equipment_id
      AND check_store_access(e.store_id, 'technician')
    )
  );

CREATE POLICY "Technicians can update maintenances" ON maintenances
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM equipments e
      WHERE e.id = maintenances.equipment_id
      AND check_store_access(e.store_id, 'technician')
    )
  );

-- Maintenance photos policies
CREATE POLICY "Users can view maintenance photos for accessible stores" ON maintenance_photos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM maintenances m
      JOIN equipments e ON e.id = m.equipment_id
      WHERE m.id = maintenance_photos.maintenance_id
      AND check_store_access(e.store_id, 'viewer')
    )
  );

CREATE POLICY "Technicians can insert maintenance photos" ON maintenance_photos
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM maintenances m
      JOIN equipments e ON e.id = m.equipment_id
      WHERE m.id = maintenance_photos.maintenance_id
      AND check_store_access(e.store_id, 'technician')
    )
  );

CREATE POLICY "Technicians can delete maintenance photos" ON maintenance_photos
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM maintenances m
      JOIN equipments e ON e.id = m.equipment_id
      WHERE m.id = maintenance_photos.maintenance_id
      AND check_store_access(e.store_id, 'technician')
    )
  );

-- Schedules policies
CREATE POLICY "Users can view schedules for accessible equipment" ON schedules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM equipments e
      WHERE e.id = schedules.equipment_id
      AND check_store_access(e.store_id, 'viewer')
    )
  );

CREATE POLICY "Technicians can manage schedules" ON schedules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM equipments e
      WHERE e.id = schedules.equipment_id
      AND check_store_access(e.store_id, 'technician')
    )
  );

-- Store access policies (users can only see their own access records)
CREATE POLICY "Users can view their own store access" ON store_access
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage store access for their stores" ON store_access
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM store_access sa
      WHERE sa.user_id = auth.uid()
      AND sa.store_id = store_access.store_id
      AND sa.role = 'admin'
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_store_access_user_store ON store_access(user_id, store_id);
CREATE INDEX IF NOT EXISTS idx_equipments_store_id ON equipments(store_id);
CREATE INDEX IF NOT EXISTS idx_maintenances_equipment_id ON maintenances(equipment_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_photos_maintenance_id ON maintenance_photos(maintenance_id);
CREATE INDEX IF NOT EXISTS idx_schedules_equipment_id ON schedules(equipment_id);

-- Create updated_at trigger for store_access
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_store_access_updated_at
  BEFORE UPDATE ON store_access
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();