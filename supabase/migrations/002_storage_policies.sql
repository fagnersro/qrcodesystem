-- Create storage bucket for maintenance photos if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('maintenance-photos', 'maintenance-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Create function to check maintenance photo upload permission
CREATE OR REPLACE FUNCTION check_maintenance_upload_permission(object_path TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  maintenance_uuid UUID;
  store_uuid UUID;
BEGIN
  -- Extract maintenance ID from path (format: maintenance_id/filename.ext)
  maintenance_uuid := SPLIT_PART(object_path, '/', 1)::UUID;
  
  -- Get store ID from maintenance record
  SELECT e.store_id INTO store_uuid
  FROM maintenances m
  JOIN equipments e ON e.id = m.equipment_id
  WHERE m.id = maintenance_uuid;
  
  -- Check if user has technician access to the store
  RETURN check_store_access(store_uuid, 'technician');
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Storage policies for maintenance photos bucket
CREATE POLICY "Users can view maintenance photos for accessible stores" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'maintenance-photos' AND
    check_maintenance_upload_permission(name)
  );

CREATE POLICY "Technicians can upload maintenance photos" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'maintenance-photos' AND
    check_maintenance_upload_permission(name)
  );

CREATE POLICY "Technicians can update maintenance photos" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'maintenance-photos' AND
    check_maintenance_upload_permission(name)
  );

CREATE POLICY "Technicians can delete maintenance photos" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'maintenance-photos' AND
    check_maintenance_upload_permission(name)
  );

-- Create policy for public access to maintenance photos (since bucket is public)
-- This allows viewing photos without authentication for public URLs
CREATE POLICY "Public read access to maintenance photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'maintenance-photos');