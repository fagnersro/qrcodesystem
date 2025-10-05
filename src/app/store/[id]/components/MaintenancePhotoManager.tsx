'use client';

import { useState, useEffect } from 'react';
import { MaintenancePhoto } from '@/lib/supabase/types';
import { MaintenanceService } from '@/lib/supabase/maintenances';
import { MaintenancePhotoUpload } from './MaintenancePhotoUpload';
import { MaintenancePhotoGallery } from './MaintenancePhotoGallery';

interface MaintenancePhotoManagerProps {
  maintenanceId: string;
  initialPhotos?: MaintenancePhoto[];
  onPhotosChanged?: (photos: MaintenancePhoto[]) => void;
  className?: string;
  readOnly?: boolean;
  showUpload?: boolean;
  galleryColumns?: 2 | 3 | 4 | 5;
}

export function MaintenancePhotoManager({
  maintenanceId,
  initialPhotos = [],
  onPhotosChanged,
  className = '',
  readOnly = false,
  showUpload = true,
  galleryColumns = 3,
}: MaintenancePhotoManagerProps) {
  const [photos, setPhotos] = useState<MaintenancePhoto[]>(initialPhotos);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUploadSection, setShowUploadSection] = useState(false);

  // Load photos if not provided initially
  useEffect(() => {
    if (initialPhotos.length === 0) {
      loadPhotos();
    }
  }, [maintenanceId, initialPhotos.length]);

  // Sync with parent component
  useEffect(() => {
    if (onPhotosChanged) {
      onPhotosChanged(photos);
    }
  }, [photos, onPhotosChanged]);

  const loadPhotos = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await MaintenanceService.getMaintenancePhotos(maintenanceId);
      
      if (result.success && result.data) {
        setPhotos(result.data);
      } else {
        setError(result.error || 'Erro ao carregar fotos');
      }
    } catch (err) {
      setError('Erro inesperado ao carregar fotos');
      console.error('Error loading photos:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotosUploaded = (newPhotos: MaintenancePhoto[]) => {
    setPhotos(prev => [...prev, ...newPhotos]);
    setShowUploadSection(false);
    setError(null);
  };

  const handleUploadError = (errorMessage: string) => {
    setError(errorMessage);
  };

  const handlePhotosChanged = (updatedPhotos: MaintenancePhoto[]) => {
    setPhotos(updatedPhotos);
  };

  const handleRetry = () => {
    loadPhotos();
  };

  if (loading && photos.length === 0) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-gray-900">Fotos do Relatório</h4>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-sm text-gray-600">Carregando fotos...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-900">
          Fotos do Relatório
          {photos.length > 0 && (
            <span className="ml-2 text-xs text-gray-500">
              ({photos.length} {photos.length === 1 ? 'foto' : 'fotos'})
            </span>
          )}
        </h4>

        {/* Upload toggle button */}
        {showUpload && !readOnly && (
          <button
            onClick={() => setShowUploadSection(!showUploadSection)}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            {showUploadSection ? 'Cancelar' : 'Adicionar Fotos'}
          </button>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <svg className="w-4 h-4 text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm text-red-800">{error}</span>
            </div>
            <button
              onClick={handleRetry}
              className="text-sm text-red-600 hover:text-red-800 font-medium"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      )}

      {/* Upload section */}
      {showUploadSection && showUpload && !readOnly && (
        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
          <MaintenancePhotoUpload
            maintenanceId={maintenanceId}
            onPhotosUploaded={handlePhotosUploaded}
            onError={handleUploadError}
            variant="full"
          />
        </div>
      )}

      {/* Photo gallery */}
      <MaintenancePhotoGallery
        photos={photos}
        onPhotosChanged={readOnly ? undefined : handlePhotosChanged}
        columns={galleryColumns}
        showActions={true}
        readOnly={readOnly}
      />

      {/* Quick upload button when gallery is empty */}
      {photos.length === 0 && showUpload && !readOnly && !showUploadSection && (
        <div className="text-center py-6">
          <button
            onClick={() => setShowUploadSection(true)}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Adicionar Primeira Foto
          </button>
        </div>
      )}
    </div>
  );
}