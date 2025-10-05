import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getStoreWithEquipmentCount } from '@/lib/supabase/stores';
import { StoreHeader } from './components/StoreHeader';
import  { StoreContent } from './components/StoreContent';
import  { LoadingSkeleton } from './components/LoadingSkeleton';

interface StorePageProps {
  params: Promise<{ id: string }>;
}

async function StoreData({ storeId }: { storeId: string }) {
  const result = await getStoreWithEquipmentCount(storeId);
  
  if (!result.success || !result.data) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <StoreHeader store={result.data} />
      <div className="container-responsive py-responsive">
        <StoreContent store={result.data} />
      </div>
    </div>
  );
}

export default async function StorePage({ params }: StorePageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <StoreData storeId={id} />
    </Suspense>
  );
}

export async function generateMetadata({ params }: StorePageProps) {
  const { id } = await params;
  const result = await getStoreWithEquipmentCount(id);
  
  if (!result.success || !result.data) {
    return {
      title: 'Loja não encontrada',
      description: 'A loja solicitada não foi encontrada.',
    };
  }

  return {
    title: `${result.data.name} - Detalhes da Loja`,
    description: `Informações detalhadas sobre a loja ${result.data.name}, incluindo equipamentos, manutenções e agendamentos.`,
  };
}