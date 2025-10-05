'use client';

import { useState } from 'react';
import { ImageUpload, ImageUploadButton } from '@/components/ui/image-upload';
import { StorageService } from '@/lib/supabase/storage';
import { MaintenanceService } from '@/lib/supabase/maintenances';
import { MaintenancePhoto } from '@/lib/supabase/types';
import { compressImages } from '@/lib/utils/imageUtils';

interface MaintenancePhotoUploadProps {
  maintenanceId: string;
  onPhotosUploaded: (photos: MaintenancePhoto[]) => void;
  onError?: (error: string) => void;
  className?: string;
  variant?: 'full' | 'button';
  disabled?: boolean;
}

export function MaintenancePhotoUpload({
  maintenanceId,
  onPhotosUploaded,
  onError,
  className = '',
  variant = 'full',
  disabled = false,
}: MaintenancePhotoUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
    fileName?: string;
  } | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;

    setIsUploading(true);
    setUploadProgress({ current: 0, total: files.length });

    try {
      // Compress images before upload
      const compressedFiles = await compressImages(files, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.8,
      });

      const uploadedPhotos: MaintenancePhoto[] = [];

      // Upload files one by one to show progress
      for (let i = 0; i < compressedFiles.length; i++) {
        const file = compressedFiles[i];
        setUploadProgress({ 
          current: i + 1, 
          total: compressedFiles.length, 
          fileName: file.name 
        });

        // Generate unique path for the file
        const filePath = StorageService.generateMaintenancePhotoPath(maintenanceId, file.name);

        // Upload to Supabase Storage
        const uploadResult = await StorageService.uploadFile(file, filePath, {
          upsert: false,
        });

        if (!uploadResult.success || !uploadResult.data) {
          throw new Error(uploadResult.error || 'Erro no upload do arquivo');
        }

        // Save photo record to database
        const photoResult = await MaintenanceService.addMaintenancePhoto({
          maintenance_id: maintenanceId,
          photo_url: uploadResult.data.publicUrl,
          photo_name: file.name,
        });

        if (!photoResult.success || !photoResult.data) {
          // If database save fails, try to clean up the uploaded file
          await StorageService.deleteFile(uploadResult.data.path);
          throw new Error(photoResult.error || 'Erro ao salvar foto no banco de dados');
        }

        uploadedPhotos.push(photoResult.data);
      }

      // Notify parent component
      onPhotosUploaded(uploadedPhotos);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro inesperado no upload';
      console.error('Upload error:', error);
      
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  const uploadOptions = {
    maxFiles: 10,
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    compress: true,
  };

  if (variant === 'button') {
    return (
      <div className={className}>
        <ImageUploadButton
          onFilesSelected={handleFilesSelected}
          options={uploadOptions}
          disabled={disabled || isUploading}
          multiple={true}
          variant="outline"
        >
          {isUploading ? (
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
              {uploadProgress ? `${uploadProgress.current}/${uploadProgress.total}` : 'Enviando...'}
            </div>
          ) : (
            <>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Adicionar Fotos
            </>
          )}
        </ImageUploadButton>

        {/* Progress indicator */}
        {uploadProgress && (
          <div className="mt-2 text-xs text-gray-600">
            <div className="flex items-center justify-between mb-1">
              <span>Enviando {uploadProgress.fileName}</span>
              <span>{uploadProgress.current}/{uploadProgress.total}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1">
              <div 
                className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <ImageUpload
        onFilesSelected={handleFilesSelected}
        options={uploadOptions}
        disabled={disabled || isUploading}
        multiple={true}
        showPreviews={true}
        className="w-full"
      />

      {/* Upload progress */}
      {isUploading && uploadProgress && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
              <span className="text-sm font-medium text-blue-900">
                Enviando fotos...
              </span>
            </div>
            <span className="text-sm text-blue-700">
              {uploadProgress.current}/{uploadProgress.total}
            </span>
          </div>

          {uploadProgress.fileName && (
            <div className="text-xs text-blue-600 mb-2 truncate">
              {uploadProgress.fileName}
            </div>
          )}

          <div className="w-full bg-blue-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}