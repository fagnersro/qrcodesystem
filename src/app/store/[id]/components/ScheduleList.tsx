'use client';

import { useMemo } from 'react';
import { Schedule } from '@/lib/supabase/types';
import { useSchedules } from '@/hooks/useStoreData';
import { formatDateTime, cn } from '@/lib/utils';
import { Calendar, Clock, User, Wrench, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

interface ScheduleListProps {
  storeId: string;
}

export function ScheduleList({ storeId }: ScheduleListProps) {
  const { schedules: rawSchedules, isLoading: loading, error } = useSchedules(storeId);

  // Process schedules to add conflict and upcoming flags
  const schedules = useMemo(() => {
    const now = new Date();
    const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    return rawSchedules.map(schedule => {
      const scheduledDate = new Date(schedule.scheduled_date);
      const isUpcoming = scheduledDate <= next24Hours && scheduledDate > now;
      
      // Simple conflict detection - check if there are overlapping schedules
      const hasConflict = rawSchedules.some(other => {
        if (other.id === schedule.id) return false;
        const otherDate = new Date(other.scheduled_date);
        const timeDiff = Math.abs(scheduledDate.getTime() - otherDate.getTime());
        return timeDiff < 2 * 60 * 60 * 1000; // 2 hours overlap
      });

      return {
        ...schedule,
        isUpcoming,
        hasConflict,
      };
    }).sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime());
  }, [rawSchedules]);

  const getStatusIcon = (status: Schedule['status']) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusText = (status: Schedule['status']) => {
    switch (status) {
      case 'confirmed':
        return 'Confirmado';
      case 'cancelled':
        return 'Cancelado';
      default:
        return 'Agendado';
    }
  };

  const getStatusColor = (status: Schedule['status']) => {
    switch (status) {
      case 'confirmed':
        return 'text-green-700 bg-green-50 border-green-200';
      case 'cancelled':
        return 'text-red-700 bg-red-50 border-red-200';
      default:
        return 'text-blue-700 bg-blue-50 border-blue-200';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Agendamentos Futuros
        </h3>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg">
                <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Agendamentos Futuros
        </h3>
        <div className="text-center py-8">
          <div className="text-red-600 mb-2">
            <AlertTriangle className="h-8 w-8 mx-auto" />
          </div>
          <p className="text-red-600 font-medium">Erro ao carregar agendamentos</p>
          <p className="text-gray-500 text-sm mt-1">{error}</p>
          <button
            onClick={loadSchedules}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  if (schedules.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Agendamentos Futuros
        </h3>
        <div className="text-center py-8">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Nenhum agendamento futuro</p>
          <p className="text-gray-400 text-sm mt-1">
            Não há agendamentos programados para esta loja
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Calendar className="h-5 w-5" />
        Agendamentos Futuros
        <span className="text-sm font-normal text-gray-500">
          ({schedules.length})
        </span>
      </h3>

      <div className="space-y-4">
        {schedules.map((schedule) => (
          <div
            key={schedule.id}
            className={cn(
              "relative p-4 border rounded-lg transition-all hover:shadow-md",
              schedule.isUpcoming 
                ? "border-orange-200 bg-orange-50 ring-2 ring-orange-100" 
                : "border-gray-200 bg-white hover:border-gray-300",
              schedule.hasConflict && "border-red-200 bg-red-50"
            )}
          >
            {/* Upcoming indicator */}
            {schedule.isUpcoming && (
              <div className="absolute -top-2 -right-2">
                <div className="bg-orange-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                  Próximo
                </div>
              </div>
            )}

            {/* Conflict indicator */}
            {schedule.hasConflict && (
              <div className="absolute -top-2 -left-2">
                <div className="bg-red-500 text-white p-1 rounded-full">
                  <AlertTriangle className="h-3 w-3" />
                </div>
              </div>
            )}

            <div className="flex items-start gap-4">
              {/* Status icon */}
              <div className="flex-shrink-0 mt-1">
                {getStatusIcon(schedule.status)}
              </div>

              {/* Schedule details */}
              <div className="flex-1 min-w-0">
                {/* Header with service type and status */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="font-medium text-gray-900 truncate">
                    {schedule.service_type}
                  </h4>
                  <span className={cn(
                    "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border",
                    getStatusColor(schedule.status)
                  )}>
                    {getStatusText(schedule.status)}
                  </span>
                </div>

                {/* Date and time */}
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <Clock className="h-4 w-4" />
                  <span>{formatDateTime(schedule.scheduled_date)}</span>
                </div>

                {/* Technician */}
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <User className="h-4 w-4" />
                  <span>{schedule.technician_assigned}</span>
                </div>

                {/* Equipment */}
                {schedule.equipment && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                    <Wrench className="h-4 w-4" />
                    <span>
                      {schedule.equipment.name} - {schedule.equipment.model}
                      {schedule.equipment.serial_number && (
                        <span className="text-gray-500 ml-1">
                          (S/N: {schedule.equipment.serial_number})
                        </span>
                      )}
                    </span>
                  </div>
                )}

                {/* Notes */}
                {schedule.notes && (
                  <div className="mt-2 p-2 bg-gray-50 rounded text-sm text-gray-700">
                    <strong>Observações:</strong> {schedule.notes}
                  </div>
                )}

                {/* Conflict warning */}
                {schedule.hasConflict && (
                  <div className="mt-2 p-2 bg-red-100 border border-red-200 rounded text-sm text-red-700">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      <strong>Conflito de horário detectado</strong>
                    </div>
                    <p className="mt-1 text-xs">
                      Este técnico possui outros agendamentos próximos a este horário.
                    </p>
                  </div>
                )}

                {/* Upcoming warning */}
                {schedule.isUpcoming && (
                  <div className="mt-2 p-2 bg-orange-100 border border-orange-200 rounded text-sm text-orange-700">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <strong>Agendamento próximo</strong>
                    </div>
                    <p className="mt-1 text-xs">
                      Este agendamento está programado para as próximas 24 horas.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Show more button if there might be more schedules */}
      {schedules.length >= 50 && (
        <div className="mt-4 text-center">
          <button
            onClick={() => {
              // Could implement pagination here
              console.log('Load more schedules');
            }}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            Ver mais agendamentos
          </button>
        </div>
      )}
    </div>
  );
}