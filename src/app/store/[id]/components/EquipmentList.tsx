'use client';

import React, { useState } from 'react';
import { Equipment, EquipmentStatus } from '@/lib/supabase/types';
import { useEquipments } from '@/hooks/useStoreData';
import { usePerformanceMonitor } from '@/hooks/usePerformance';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { EquipmentListSkeleton } from './LoadingSkeleton';

interface EquipmentListProps {
  storeId: string;
}

interface EquipmentWithExpanded extends Equipment {
  isExpanded?: boolean;
}

function EquipmentListContent({ storeId }: EquipmentListProps) {
  const { equipments: rawEquipments, isLoading: loading, error } = useEquipments(storeId);
  const [equipments, setEquipments] = useState<EquipmentWithExpanded[]>([]);

  // Performance monitoring
  usePerformanceMonitor('EquipmentList');

  // Update local state when SWR data changes
  React.useEffect(() => {
    if (rawEquipments && rawEquipments.length >= 0) {
      setEquipments(rawEquipments.map(eq => ({ ...eq, isExpanded: false })));
    }
  }, [rawEquipments?.length, JSON.stringify(rawEquipments?.map(eq => eq.id))]);

  const toggleEquipmentExpansion = (equipmentId: string) => {
    setEquipments(prev =>
      prev.map(eq =>
        eq.id === equipmentId
          ? { ...eq, isExpanded: !eq.isExpanded }
          : eq
      )
    );
  };

  const getStatusBadge = (status: EquipmentStatus) => {
    const statusConfig = {
      active: { label: 'Ativo', className: 'bg-green-100 text-green-800' },
      inactive: { label: 'Inativo', className: 'bg-gray-100 text-gray-800' },
      maintenance: { label: 'Manutenção', className: 'bg-yellow-100 text-yellow-800' },
    };

    const config = statusConfig[status];
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        {config.label}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  if (loading) {
    return <EquipmentListSkeleton />;
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Lista de Equipamentos
        </h3>
        <div className="text-center py-8">
          <div className="text-red-600 mb-2">Erro ao carregar equipamentos</div>
          <div className="text-sm text-gray-500 mb-4">{error.message || error}</div>
          <Button onClick={() => window.location.reload()} variant="outline" size="sm">
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  if (equipments.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Lista de Equipamentos
        </h3>
        <div className="text-center py-8 text-gray-500">
          <div className="text-sm">Nenhum equipamento cadastrado</div>
          <div className="text-xs mt-1">
            Esta loja ainda não possui equipamentos registrados no sistema.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Lista de Equipamentos
        </h3>
        <div className="text-sm text-gray-500">
          {equipments.length} equipamento{equipments.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"></TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead>Número de Série</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {equipments.map((equipment) => [
              <TableRow
                key={equipment.id}
                className="cursor-pointer hover:bg-gray-50"
                onClick={() => toggleEquipmentExpansion(equipment.id)}
              >
                <TableCell>
                  {equipment.isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  )}
                </TableCell>
                <TableCell className="font-medium">{equipment.name}</TableCell>
                <TableCell>{equipment.model}</TableCell>
                <TableCell className="font-mono text-sm">{equipment.serial_number}</TableCell>
                <TableCell>{getStatusBadge(equipment.status)}</TableCell>
              </TableRow>,
              equipment.isExpanded && (
                <TableRow key={`${equipment.id}-details`}>
                  <TableCell colSpan={5} className="bg-gray-50 p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">ID do Equipamento:</span>
                        <div className="font-mono text-xs text-gray-600 mt-1">{equipment.id}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Data de Cadastro:</span>
                        <div className="text-gray-600 mt-1">{formatDate(equipment.created_at)}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Última Atualização:</span>
                        <div className="text-gray-600 mt-1">{formatDate(equipment.updated_at)}</div>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Status Detalhado:</span>
                        <div className="text-gray-600 mt-1">
                          {equipment.status === 'active' && 'Equipamento em funcionamento normal'}
                          {equipment.status === 'inactive' && 'Equipamento temporariamente desativado'}
                          {equipment.status === 'maintenance' && 'Equipamento em processo de manutenção'}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )
            ].filter(Boolean))}
          </TableBody>
        </Table>
      </div>


    </div>
  );
}

export function EquipmentList(props: EquipmentListProps) {
  return (
    <ErrorBoundary>
      <EquipmentListContent {...props} />
    </ErrorBoundary>
  );
}