'use client';

import { useState } from 'react';
import { MaintenancePhoto } from '@/lib/supabase/types';

interface PhotoGalleryProps {
  photos: MaintenancePhoto[];
  onPhotoClick: (photo: MaintenancePhoto, index: number) => void;
  className?: string;
  thumbnailSize?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
}

const thumbnailSizes = {
  sm: 'w-16 h-16',
  md: 'w-20 h-20',
  lg: 'w-24 h-24',
};

export function PhotoGallery({
  photos,
  onPhotoClick,
  className = '',
  thumbnailSize = 'md',
  showCount = true,
}: PhotoGalleryProps) {
  const [loadingImages, setLoadingImages] = useState<Set<string>>(new Set());
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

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

  if (photos.length === 0) {
    return (
      <div className={`text-center py-4 text-gray-500 text-sm ${className}`}>
        Nenhuma foto disponível
      </div>
    );
  }

  return (
    <div className={className}>
      {showCount && (
        <div className="text-sm text-gray-600 mb-2">
          {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}
        </div>
      )}
      
      <div className="flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <div
            key={photo.id}
            className={`
              relative ${thumbnailSizes[thumbnailSize]} 
              rounded-lg overflow-hidden border border-gray-200 
              cursor-pointer hover:border-blue-300 hover:shadow-md 
              transition-all duration-200 bg-gray-100
            `}
            onClick={() => onPhotoClick(photo, index)}
          >
            {loadingImages.has(photo.id) && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              </div>
            )}

            {failedImages.has(photo.id) ? (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            ) : (
              <img
                src={photo.photo_url}
                alt={photo.photo_name}
                className="w-full h-full object-cover"
                onLoadStart={() => handleImageLoadStart(photo.id)}
                onLoad={() => handleImageLoad(photo.id)}
                onError={() => handleImageError(photo.id)}
              />
            )}

            {/* Overlay with photo name on hover */}
            <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-50 transition-all duration-200 flex items-end">
              <div className="p-1 text-white text-xs opacity-0 hover:opacity-100 transition-opacity duration-200 truncate w-full">
                {photo.photo_name}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface PhotoGridProps {
  photos: MaintenancePhoto[];
  onPhotoClick: (photo: MaintenancePhoto, index: number) => void;
  className?: string;
  columns?: 2 | 3 | 4 | 5;
}

export function PhotoGrid({
  photos,
  onPhotoClick,
  className = '',
  columns = 3,
}: PhotoGridProps) {
  const [loadingImages, setLoadingImages] = useState<Set<string>>(new Set());
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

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
    <div className={`grid ${gridCols[columns]} gap-3 ${className}`}>
      {photos.map((photo, index) => (
        <div
          key={photo.id}
          className="
            relative aspect-square rounded-lg overflow-hidden 
            border border-gray-200 cursor-pointer 
            hover:border-blue-300 hover:shadow-lg 
            transition-all duration-200 bg-gray-100
          "
          onClick={() => onPhotoClick(photo, index)}
        >
          {loadingImages.has(photo.id) && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          )}

          {failedImages.has(photo.id) ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          ) : (
            <img
              src={photo.photo_url}
              alt={photo.photo_name}
              className="w-full h-full object-cover"
              onLoadStart={() => handleImageLoadStart(photo.id)}
              onLoad={() => handleImageLoad(photo.id)}
              onError={() => handleImageError(photo.id)}
            />
          )}

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-200">
            <div className="absolute bottom-2 left-2 right-2">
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
  );
}