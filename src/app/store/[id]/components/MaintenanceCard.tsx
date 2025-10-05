'use client';

import { Maintenance, MaintenancePhoto } from '@/lib/supabase/types';
import { formatDate, formatDateTime } from '@/lib/utils';

interface MaintenanceCardProps {
  maintenance: Maintenance;
  onImageClick: (photo: MaintenancePhoto, index: number, allPhotos: MaintenancePhoto[]) => void;
}

export function MaintenanceCard({ maintenance, onImageClick }: MaintenanceCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Concluída';
      case 'in_progress':
        return 'Em Andamento';
      case 'cancelled':
        return 'Cancelada';
      default:
        return status;
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
      {/* Header with date and status */}
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm font-medium text-gray-900">
          {formatDate(maintenance.service_date)}
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(maintenance.status)}`}>
          {getStatusText(maintenance.status)}
        </span>
      </div>

      {/* Service details */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Tipo de Serviço:</span>
          <span className="text-sm font-medium text-gray-900">{maintenance.service_type}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Técnico:</span>
          <span className="text-sm font-medium text-gray-900">{maintenance.technician_name}</span>
        </div>
      </div>

      {/* Description */}
      {maintenance.description && (
        <div className="mb-3">
          <p className="text-sm text-gray-700 bg-gray-50 rounded p-2">
            {maintenance.description}
          </p>
        </div>
      )}

      {/* Photo gallery */}
      {maintenance.photos && maintenance.photos.length > 0 && (
        <div className="mt-3">
          <div className="text-xs text-gray-600 mb-2">
            Fotos do Relatório ({maintenance.photos.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {maintenance.photos.map((photo, index) => (
              <button
                key={photo.id}
                onClick={() => onImageClick(photo, index, maintenance.photos)}
                className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 hover:border-gray-300 transition-colors group"
              >
                <img
                  src={photo.photo_url}
                  alt={photo.photo_name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Timestamp */}
      <div className="mt-3 pt-2 border-t border-gray-100">
        <div className="text-xs text-gray-500">
          Registrado em {formatDateTime(maintenance.created_at)}
        </div>
      </div>
    </div>
  );
}