'use client';

import { useState } from 'react';
import { MaintenancePhoto } from '@/lib/supabase/types';
import { useMaintenances } from '@/hooks/useStoreData';
import { MaintenanceHistorySkeleton } from './LoadingSkeleton';
import { MaintenanceCard } from './MaintenanceCard';
import { ImageModal } from './ImageModal';

interface MaintenanceHistoryProps {
  storeId: string;
}

export function MaintenanceHistory({ storeId }: MaintenanceHistoryProps) {
  const { maintenances, isLoading: loading, error } = useMaintenances(storeId);
  const [selectedImageModal, setSelectedImageModal] = useState<{
    photos: MaintenancePhoto[];
    initialIndex: number;
  } | null>(null);

  const handleImageClick = (photo: MaintenancePhoto, index: number, allPhotos: MaintenancePhoto[]) => {
    setSelectedImageModal({ photos: allPhotos, initialIndex: index });
  };

  const handleCloseModal = () => {
    setSelectedImageModal(null);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Histórico de Manutenções
        </h3>
        <MaintenanceHistorySkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Histórico de Manutenções
        </h3>
        <div className="text-center py-8">
          <div className="text-red-600 text-sm mb-2">{error}</div>
          <button
            onClick={loadMaintenances}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Histórico de Manutenções
          </h3>
          <span className="text-sm text-gray-500">
            {maintenances.length} {maintenances.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        {maintenances.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-sm">
              Nenhuma manutenção registrada
            </div>
          </div>
        ) : (
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {maintenances.map((maintenance) => (
              <MaintenanceCard
                key={maintenance.id}
                maintenance={maintenance}
                onImageClick={handleImageClick}
              />
            ))}
          </div>
        )}
      </div>

      {selectedImageModal && (
        <ImageModal
          photos={selectedImageModal.photos}
          initialIndex={selectedImageModal.initialIndex}
          onClose={handleCloseModal}
        />
      )}
    </>
  );
}