'use client';

import { useState } from 'react';
import Image from 'next/image';
import { MaintenancePhoto } from '@/lib/supabase/types';
import { ImageModal } from './ImageModal';
import { StorageService } from '@/lib/supabase/storage';
import { MaintenanceService } from '@/lib/supabase/maintenances';

interface MaintenancePhotoGalleryProps {
  photos: MaintenancePhoto[];
  onPhotosChanged?: (photos: MaintenancePhoto[]) => void;
  className?: string;
  columns?: 2 | 3 | 4 | 5;
  showActions?: boolean;
  readOnly?: boolean;
}

export function MaintenancePhotoGallery({
  photos,
  onPhotosChanged,
  className = '',
  columns = 3,
  showActions = true,
  readOnly = false,
}: MaintenancePhotoGalleryProps) {
  const [selectedModal, setSelectedModal] = useState<{
    photos: MaintenancePhoto[];
    initialIndex: number;
  } | null>(null);
  const [loadingImages, setLoadingImages] = useState<Set<string>>(new Set());
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [deletingPhotos, setDeletingPhotos] = useState<Set<string>>(new Set());

  const handlePhotoClick = (photo: MaintenancePhoto, index: number) => {
    setSelectedModal({ photos, initialIndex: index });
  };

  const handleCloseModal = () => {
    setSelectedModal(null);
  };

  const handleImageLoad = (photoId: string) => {
    setLoadingImages(prev => {
      const newSet = new Set(prev);
      newSet.delete(photoId);
      return newSet;
    });
  };

  const handleImageError = (photoId: string) => {
    setLoadingImages(prev => {
      const newSet = new Set(prev);
      newSet.delete(photoId);
      return newSet;
    });
    setFailedImages(prev => new Set(prev).add(photoId));
  };

  const handleImageLoadStart = (photoId: string) => {
    setLoadingImages(prev => new Set(prev).add(photoId));
  };

  const handleDeletePhoto = async (photo: MaintenancePhoto) => {
    if (readOnly || !onPhotosChanged) return;

    const confirmed = window.confirm(`Tem certeza que deseja excluir a foto "${photo.photo_name}"?`);
    if (!confirmed) return;

    setDeletingPhotos(prev => new Set(prev).add(photo.id));

    try {
      // Delete from database first
      const deleteResult = await MaintenanceService.removeMaintenancePhoto(photo.id);
      
      if (!deleteResult.success) {
        throw new Error(deleteResult.error || 'Erro ao excluir foto do banco de dados');
      }

      // Extract file path from URL for storage deletion
      const url = new URL(photo.photo_url);
      const pathParts = url.pathname.split('/');
      const filePath = pathParts.slice(-3).join('/'); // Get last 3 parts: maintenances/id/filename

      // Delete from storage (non-blocking, as database record is already gone)
      StorageService.deleteFile(filePath).catch(error => {
        console.warn('Failed to delete file from storage:', error);
      });

      // Update local state
      const updatedPhotos = photos.filter(p => p.id !== photo.id);
      onPhotosChanged(updatedPhotos);

    } catch (error) {
      console.error('Error deleting photo:', error);
      alert(`Erro ao excluir foto: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    } finally {
      setDeletingPhotos(prev => {
        const newSet = new Set(prev);
        newSet.delete(photo.id);
        return newSet;
      });
    }
  };

  const downloadPhoto = async (photo: MaintenancePhoto) => {
    try {
      const response = await fetch(photo.photo_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = photo.photo_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading photo:', error);
      alert('Erro ao baixar a foto');
    }
  };

  const gridCols = {
    2: 'grid-cols-2',
    3: 'grid-cols-2 sm:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5',
  };

  if (photos.length === 0) {
    return (
      <div className={`text-center py-8 text-gray-500 ${className}`}>
        <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <div className="text-sm">Nenhuma foto disponível</div>
      </div>
    );
  }

  return (
    <>
      <div className={`grid ${gridCols[columns]} gap-3 ${className}`}>
        {photos.map((photo, index) => (
          <div
            key={photo.id}
            className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-100"
          >
            {/* Loading indicator */}
            {loadingImages.has(photo.id) && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              </div>
            )}

            {/* Deleting indicator */}
            {deletingPhotos.has(photo.id) && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 z-20">
                <div className="text-white text-sm">Excluindo...</div>
              </div>
            )}

            {/* Failed to load */}
            {failedImages.has(photo.id) ? (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <div className="text-center">
                  <svg className="w-8 h-8 mx-auto text-gray-400 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <div className="text-xs text-gray-500">Erro ao carregar</div>
                </div>
              </div>
            ) : (
              <Image
                src={photo.photo_url}
                alt={photo.photo_name}
                width={200}
                height={200}
                className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-200"
                onLoadStart={() => handleImageLoadStart(photo.id)}
                onLoad={() => handleImageLoad(photo.id)}
                onError={() => handleImageError(photo.id)}
                onClick={() => handlePhotoClick(photo, index)}
                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
              />
            )}

            {/* Action buttons */}
            {showActions && !deletingPhotos.has(photo.id) && (
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <div className="flex space-x-1">
                  {/* Download button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadPhoto(photo);
                    }}
                    className="p-1.5 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-all"
                    title="Baixar foto"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </button>

                  {/* Delete button */}
                  {!readOnly && onPhotosChanged && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePhoto(photo);
                      }}
                      className="p-1.5 bg-red-500 bg-opacity-80 text-white rounded-full hover:bg-opacity-100 transition-all"
                      title="Excluir foto"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Photo info overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <div className="p-2">
                <div className="text-white text-xs font-medium truncate">
                  {photo.photo_name}
                </div>
                <div className="text-white/80 text-xs">
                  {new Date(photo.created_at).toLocaleDateString('pt-BR')}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Image Modal */}
      {selectedModal && (
        <ImageModal
          photos={selectedModal.photos}
          initialIndex={selectedModal.initialIndex}
          onClose={handleCloseModal}
        />
      )}
    </>
  );
}