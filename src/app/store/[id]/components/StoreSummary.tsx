'use client';

import { Package, Wrench, Calendar, AlertCircle } from 'lucide-react';
import { Store } from '@/lib/supabase/types';

interface StoreSummaryProps {
  store: Store & { equipment_count: number };
  isLoading?: boolean;
  error?: string | null;
}

interface SummaryCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  colorClass: string;
  isLoading?: boolean;
}

function SummaryCard({ title, value, icon, colorClass, isLoading }: SummaryCardProps) {
  if (isLoading) {
    return (
      <div className="text-center p-4 bg-gray-50 rounded-lg">
        <div className="h-12 w-16 bg-gray-200 rounded animate-pulse mx-auto mb-2" />
        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse mx-auto" />
      </div>
    );
  }

  return (
    <div className={`text-center p-4 rounded-lg ${colorClass}`}>
      <div className="flex justify-center mb-2">
        {icon}
      </div>
      <div className="text-3xl font-bold mb-1">
        {value}
      </div>
      <div className="text-sm text-gray-600">
        {title}
      </div>
    </div>
  );
}

export function StoreSummary({ store, isLoading = false, error }: StoreSummaryProps) {
  if (error) {
    return (
      <div className="bg-white rounded-lg border border-red-200 p-6">
        <div className="flex items-center gap-3 text-red-600 mb-4">
          <AlertCircle className="h-5 w-5" />
          <h2 className="text-lg font-semibold">
            Erro ao carregar resumo
          </h2>
        </div>
        <p className="text-red-600 text-sm">
          {error}
        </p>
      </div>
    );
  }

  const equipmentCount = store?.equipment_count ?? 0;
  const equipmentText = equipmentCount === 1 ? 'Equipamento' : 'Equipamentos';

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">
        Resumo da Loja
      </h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        <SummaryCard
          title={equipmentText}
          value={equipmentCount}
          icon={<Package className="h-8 w-8 text-blue-600" />}
          colorClass="bg-blue-50 border border-blue-100"
          isLoading={isLoading}
        />
        
        <SummaryCard
          title="Manutenções Ativas"
          value={0}
          icon={<Wrench className="h-8 w-8 text-green-600" />}
          colorClass="bg-green-50 border border-green-100"
          isLoading={isLoading}
        />
        
        <SummaryCard
          title="Agendamentos Futuros"
          value={0}
          icon={<Calendar className="h-8 w-8 text-orange-600" />}
          colorClass="bg-orange-50 border border-orange-100"
          isLoading={isLoading}
        />
      </div>

      {/* Store Information */}
      {!isLoading && store && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-700">Nome:</span>
              <span className="ml-2 text-gray-600">{store.name}</span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Endereço:</span>
              <span className="ml-2 text-gray-600">{store.address}</span>
            </div>
            <div>
              <span className="font-medium text-gray-700">ID da Loja:</span>
              <span className="ml-2 text-gray-600 font-mono text-xs">{store.id}</span>
            </div>
            <div>
              <span className="font-medium text-gray-700">QR Code:</span>
              <span className="ml-2 text-gray-600 font-mono text-xs">{store.qr_code}</span>
            </div>
          </div>
        </div>
      )}

      {/* Empty State Message */}
      {!isLoading && equipmentCount === 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="text-center py-4">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">
              Esta loja ainda não possui equipamentos cadastrados.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}