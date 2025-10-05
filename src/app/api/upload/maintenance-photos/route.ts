import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { checkMaintenanceUploadPermission } from '@/lib/supabase/auth';
import { SUPABASE_CONFIG } from '@/lib/supabase/config';
import type { Database } from '@/lib/supabase/types';

export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // Check authentication
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const maintenanceId = formData.get('maintenanceId') as string;

    if (!file || !maintenanceId) {
      return NextResponse.json(
        { error: 'File and maintenanceId are required' },
        { status: 400 }
      );
    }

    // Check upload permission
    const { canUpload, error: permissionError } = await checkMaintenanceUploadPermission(maintenanceId);
    if (!canUpload) {
      return NextResponse.json(
        { error: permissionError || 'Upload permission denied' },
        { status: 403 }
      );
    }

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed.' },
        { status: 400 }
      );
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size too large. Maximum size is 10MB.' },
        { status: 400 }
      );
    }

    // Generate unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${maintenanceId}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(SUPABASE_CONFIG.STORAGE_BUCKETS.MAINTENANCE_PHOTOS)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload file' },
        { status: 500 }
      );
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(SUPABASE_CONFIG.STORAGE_BUCKETS.MAINTENANCE_PHOTOS)
      .getPublicUrl(fileName);

    // Save photo record to database
    const { data: photoRecord, error: dbError } = await supabase
      .from('maintenance_photos')
      .insert({
        maintenance_id: maintenanceId,
        photo_url: publicUrl,
        photo_name: file.name,
      })
      .select()
      .single();

    if (dbError) {
      // If database insert fails, try to delete the uploaded file
      await supabase.storage
        .from(SUPABASE_CONFIG.STORAGE_BUCKETS.MAINTENANCE_PHOTOS)
        .remove([fileName]);

      return NextResponse.json(
        { error: 'Failed to save photo record' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      photo: photoRecord,
      url: publicUrl,
    });
  } catch (error) {
    console.error('Error uploading maintenance photo:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // Check authentication
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const photoId = searchParams.get('photoId');

    if (!photoId) {
      return NextResponse.json(
        { error: 'Photo ID is required' },
        { status: 400 }
      );
    }

    // Get photo record with maintenance info
    const { data: photo, error: fetchError } = await supabase
      .from('maintenance_photos')
      .select(`
        *,
        maintenances (
          equipments (
            store_id
          )
        )
      `)
      .eq('id', photoId)
      .single();

    if (fetchError || !photo) {
      return NextResponse.json(
        { error: 'Photo not found' },
        { status: 404 }
      );
    }

    // Check permission to delete (technician or admin access to store)
    const storeId = (photo.maintenances as any)?.equipments?.store_id;
    const { canUpload } = await checkMaintenanceUploadPermission(photo.maintenance_id);
    
    if (!canUpload) {
      return NextResponse.json(
        { error: 'Permission denied' },
        { status: 403 }
      );
    }

    // Extract filename from URL
    const url = new URL(photo.photo_url);
    const pathParts = url.pathname.split('/');
    const fileName = pathParts.slice(-2).join('/'); // Get maintenance_id/filename.ext

    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from(SUPABASE_CONFIG.STORAGE_BUCKETS.MAINTENANCE_PHOTOS)
      .remove([fileName]);

    if (storageError) {
      console.error('Storage deletion error:', storageError);
    }

    // Delete from database
    const { error: dbError } = await supabase
      .from('maintenance_photos')
      .delete()
      .eq('id', photoId);

    if (dbError) {
      return NextResponse.json(
        { error: 'Failed to delete photo record' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting maintenance photo:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}