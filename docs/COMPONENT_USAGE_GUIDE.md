# QR Store Scanner - Guia de Uso dos Componentes

Este documento fornece instruções detalhadas sobre como usar e integrar os componentes do sistema QR Store Scanner.

## Índice

1. [Visão Geral](#visão-geral)
2. [Componentes Principais](#componentes-principais)
3. [Padrões de Uso](#padrões-de-uso)
4. [Exemplos Práticos](#exemplos-práticos)
5. [Otimização de Performance](#otimização-de-performance)
6. [Troubleshooting](#troubleshooting)

## Visão Geral

O sistema QR Store Scanner é composto por componentes modulares e reutilizáveis que seguem os princípios de:

- **Composição**: Componentes pequenos e focados que podem ser combinados
- **Performance**: Lazy loading, memoização e otimizações automáticas
- **Acessibilidade**: Suporte completo a screen readers e navegação por teclado
- **Responsividade**: Design mobile-first com breakpoints adaptativos

## Componentes Principais

### 1. QRScanner

**Localização**: `src/components/qr-scanner/QRScanner.tsx`

**Propósito**: Escaneamento de QR codes usando a câmera do dispositivo.

```tsx
import { QRScanner } from '@/components/qr-scanner';

function MyComponent() {
  const handleScan = (result: string) => {
    console.log('QR Code escaneado:', result);
    // Redirecionar para a loja
    router.push(`/store/${result}`);
  };

  const handleError = (error: string) => {
    console.error('Erro no escaneamento:', error);
    // Mostrar fallback ou mensagem de erro
  };

  return (
    <QRScanner
      onScan={handleScan}
      onError={handleError}
      isActive={true}
    />
  );
}
```

**Props**:
- `onScan: (result: string) => void` - Callback quando QR é escaneado
- `onError: (error: string) => void` - Callback para erros
- `isActive: boolean` - Controla se o scanner está ativo

### 2. StoreContent

**Localização**: `src/app/store/[id]/components/StoreContent.tsx`

**Propósito**: Container principal para exibição de dados da loja.

```tsx
import { StoreContent } from './components/StoreContent';

function StorePage({ store }: { store: Store }) {
  return (
    <div className="min-h-screen bg-background">
      <StoreContent store={store} />
    </div>
  );
}
```

**Características**:
- Navegação fluida entre seções
- Lazy loading de componentes pesados
- Animações suaves e responsivas
- Botões de ação flutuantes

### 3. EquipmentList

**Localização**: `src/app/store/[id]/components/EquipmentList.tsx`

**Propósito**: Lista paginada de equipamentos da loja.

```tsx
import { EquipmentList } from './components/EquipmentList';

function EquipmentSection({ storeId }: { storeId: string }) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Equipamentos</h2>
      <EquipmentList storeId={storeId} />
    </div>
  );
}
```

**Características**:
- Paginação server-side
- Estados de loading e erro
- Filtros e busca (quando implementados)
- Design responsivo

### 4. MaintenanceHistory

**Localização**: `src/app/store/[id]/components/MaintenanceHistory.tsx`

**Propósito**: Histórico cronológico de manutenções com galeria de fotos.

```tsx
import { MaintenanceHistory } from './components/MaintenanceHistory';

function MaintenanceSection({ storeId }: { storeId: string }) {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <MaintenanceHistory storeId={storeId} />
    </Suspense>
  );
}
```

**Características**:
- Timeline cronológica
- Galeria de fotos integrada
- Lazy loading de imagens
- Filtros por período

### 5. ScheduleList

**Localização**: `src/app/store/[id]/components/ScheduleList.tsx`

**Propósito**: Lista de agendamentos futuros com destaque para urgentes.

```tsx
import { ScheduleList } from './components/ScheduleList';

function ScheduleSection({ storeId }: { storeId: string }) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Agendamentos</h2>
      <ScheduleList storeId={storeId} />
    </div>
  );
}
```

**Características**:
- Ordenação por data
- Destaque visual para urgentes
- Informações do técnico
- Estados vazios informativos

## Padrões de Uso

### 1. Lazy Loading

Use lazy loading para componentes pesados:

```tsx
import { lazy, Suspense } from 'react';

const LazyMaintenanceHistory = lazy(() => 
  import('./MaintenanceHistory').then(module => ({ 
    default: module.MaintenanceHistory 
  }))
);

function MyComponent() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <LazyMaintenanceHistory storeId={storeId} />
    </Suspense>
  );
}
```

### 2. Error Boundaries

Sempre envolva componentes críticos com error boundaries:

```tsx
import { ErrorBoundary } from '@/components/ErrorBoundary';

function MyComponent() {
  return (
    <ErrorBoundary>
      <CriticalComponent />
    </ErrorBoundary>
  );
}
```

### 3. Loading States

Use skeletons para melhor UX:

```tsx
import { LoadingSkeleton } from './components/LoadingSkeleton';

function MyComponent() {
  const { data, isLoading, error } = useSWR('/api/data');

  if (isLoading) return <LoadingSkeleton />;
  if (error) return <ErrorMessage error={error} />;
  
  return <DataComponent data={data} />;
}
```

### 4. Responsividade

Use classes utilitárias responsivas:

```tsx
function ResponsiveComponent() {
  return (
    <div className="container-responsive">
      <div className="grid-responsive-3">
        <Card className="p-responsive" />
        <Card className="p-responsive" />
        <Card className="p-responsive" />
      </div>
    </div>
  );
}
```

### 5. Animações

Use animações pré-definidas:

```tsx
function AnimatedComponent() {
  return (
    <div className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
      <Card className="hover-lift" />
    </div>
  );
}
```

## Exemplos Práticos

### Exemplo 1: Página de Loja Completa

```tsx
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getStoreWithEquipmentCount } from '@/lib/supabase/stores';
import { StoreHeader } from './components/StoreHeader';
import { StoreContent } from './components/StoreContent';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { ErrorBoundary } from '@/components/ErrorBoundary';

async function StoreData({ storeId }: { storeId: string }) {
  const result = await getStoreWithEquipmentCount(storeId);
  
  if (!result.success || !result.data) {
    notFound();
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background">
        <StoreHeader store={result.data} />
        <div className="container-responsive py-responsive">
          <StoreContent store={result.data} />
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default async function StorePage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <StoreData storeId={params.id} />
    </Suspense>
  );
}
```

### Exemplo 2: Integração com Dashboard

```tsx
import { QRScannerContainer } from '@/components/qr-scanner';

function DashboardQRSection() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">Escanear QR Code</h2>
        <p className="text-gray-600 mb-6">
          Aponte a câmera para o QR code da loja
        </p>
      </div>
      
      <QRScannerContainer />
      
      <div className="text-center">
        <p className="text-sm text-gray-500">
          Ou digite o ID da loja manualmente
        </p>
      </div>
    </div>
  );
}
```

### Exemplo 3: Galeria de Fotos Customizada

```tsx
import { MaintenancePhotoGallery } from './components/MaintenancePhotoGallery';

function CustomPhotoGallery({ maintenanceId }: { maintenanceId: string }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Fotos do Relatório</h3>
      
      <MaintenancePhotoGallery
        maintenanceId={maintenanceId}
        maxPhotos={6}
        showUpload={true}
        onPhotoClick={(photo) => {
          // Abrir modal customizado
          openPhotoModal(photo);
        }}
      />
    </div>
  );
}
```

## Otimização de Performance

### 1. Bundle Splitting

Os componentes já estão otimizados com code splitting automático:

```tsx
// Componentes pesados são carregados sob demanda
const LazyComponent = lazy(() => import('./HeavyComponent'));
```

### 2. Image Optimization

Use o utilitário de otimização de imagens:

```tsx
import { getOptimizedImageUrl } from '@/lib/utils/performance';

function OptimizedImage({ src, alt }: { src: string; alt: string }) {
  const optimizedSrc = getOptimizedImageUrl(src, 400, 300, 80);
  
  return (
    <img
      src={optimizedSrc}
      alt={alt}
      loading="lazy"
      className="rounded-lg"
    />
  );
}
```

### 3. Performance Monitoring

Use o timer de performance para monitorar operações:

```tsx
import { PerformanceTimer } from '@/lib/utils/performance';

async function expensiveOperation() {
  const timer = new PerformanceTimer('Data Loading');
  
  try {
    const data = await fetchData();
    return data;
  } finally {
    timer.end();
  }
}
```

### 4. Adaptive Loading

Adapte a qualidade baseada nas capacidades do dispositivo:

```tsx
import { shouldUseHighQuality } from '@/lib/utils/performance';

async function AdaptiveImageGallery() {
  const useHighQuality = await shouldUseHighQuality();
  
  return (
    <ImageGallery
      quality={useHighQuality ? 90 : 60}
      size={useHighQuality ? 'large' : 'medium'}
    />
  );
}
```

## Troubleshooting

### Problema: Componentes não carregam

**Solução**: Verifique se os imports estão corretos e se o Suspense está configurado:

```tsx
// ❌ Incorreto
import MaintenanceHistory from './MaintenanceHistory';

// ✅ Correto
import { MaintenanceHistory } from './MaintenanceHistory';

// ✅ Com Suspense
<Suspense fallback={<LoadingSkeleton />}>
  <MaintenanceHistory storeId={storeId} />
</Suspense>
```

### Problema: Animações não funcionam

**Solução**: Verifique se as classes CSS estão definidas e se o usuário não tem preferência por movimento reduzido:

```tsx
import { prefersReducedMotion } from '@/lib/utils/performance';

function AnimatedComponent() {
  const reduceMotion = prefersReducedMotion();
  
  return (
    <div className={reduceMotion ? '' : 'animate-slide-up'}>
      Content
    </div>
  );
}
```

### Problema: Performance lenta

**Soluções**:

1. **Verifique o bundle size**:
```bash
ANALYZE=true npm run build
```

2. **Use React DevTools Profiler** para identificar re-renders desnecessários

3. **Implemente memoização**:
```tsx
import { memo, useMemo, useCallback } from 'react';

const OptimizedComponent = memo(({ data }) => {
  const processedData = useMemo(() => 
    expensiveCalculation(data), [data]
  );
  
  const handleClick = useCallback(() => {
    // Handle click
  }, []);
  
  return <div onClick={handleClick}>{processedData}</div>;
});
```

### Problema: Imagens não carregam

**Soluções**:

1. **Verifique as políticas RLS do Supabase**
2. **Confirme as URLs de storage**
3. **Use fallbacks**:

```tsx
function SafeImage({ src, alt, fallback }: ImageProps) {
  const [error, setError] = useState(false);
  
  if (error) {
    return <div className="bg-gray-200 rounded">{fallback}</div>;
  }
  
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setError(true)}
      loading="lazy"
    />
  );
}
```

## Contribuindo

Para adicionar novos componentes ou melhorar os existentes:

1. **Siga os padrões estabelecidos**
2. **Adicione testes unitários**
3. **Documente props e uso**
4. **Otimize para performance**
5. **Teste em dispositivos móveis**

### Checklist para Novos Componentes

- [ ] Componente é responsivo
- [ ] Suporte a dark mode
- [ ] Acessibilidade (ARIA labels, navegação por teclado)
- [ ] Estados de loading e erro
- [ ] Testes unitários
- [ ] Documentação atualizada
- [ ] Performance otimizada
- [ ] TypeScript tipado

## Recursos Adicionais

- [Documentação do Next.js](https://nextjs.org/docs)
- [Guia do Tailwind CSS](https://tailwindcss.com/docs)
- [Radix UI Components](https://www.radix-ui.com/)
- [Supabase Documentation](https://supabase.com/docs)
- [Web Vitals](https://web.dev/vitals/)