# QR Store Scanner - Guia de Integração

Este guia fornece instruções completas para integrar e usar o sistema QR Store Scanner em seu projeto.

## Visão Geral

O QR Store Scanner é um sistema completo para escaneamento de QR codes de lojas e visualização de informações detalhadas sobre equipamentos, manutenções e agendamentos. O sistema é construído com Next.js 14, Supabase e TypeScript.

## Arquitetura do Sistema

```mermaid
graph TB
    A[Cliente Next.js] --> B[API Routes]
    A --> C[QR Scanner]
    A --> D[Store Pages]
    
    B --> E[Supabase Client]
    E --> F[Database]
    E --> G[Storage]
    E --> H[Auth]
    
    C --> I[Camera API]
    C --> J[QR Decoder]
    
    D --> K[Store Components]
    K --> L[Equipment List]
    K --> M[Maintenance History]
    K --> N[Schedule List]
```

## Pré-requisitos

### Dependências do Sistema
- Node.js 18+ 
- npm ou yarn
- Supabase account
- HTTPS (obrigatório para câmera em produção)

### Dependências do Projeto
```json
{
  "dependencies": {
    "next": "^14.0.0",
    "@supabase/supabase-js": "^2.38.0",
    "react-qr-scanner": "^1.0.0",
    "swr": "^2.2.4",
    "lucide-react": "^0.294.0",
    "@radix-ui/react-accordion": "^1.1.2",
    "@radix-ui/react-dialog": "^1.0.5",
    "tailwindcss": "^3.3.6"
  }
}
```

## Configuração Inicial

### 1. Configuração do Supabase

#### Variáveis de Ambiente
```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

#### Schema do Banco de Dados
```sql
-- Tabela de lojas
CREATE TABLE stores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  qr_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de equipamentos
CREATE TABLE equipments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  model TEXT NOT NULL,
  serial_number TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de manutenções
CREATE TABLE maintenances (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  equipment_id UUID REFERENCES equipments(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL,
  technician_name TEXT NOT NULL,
  status TEXT DEFAULT 'completed' CHECK (status IN ('completed', 'in_progress', 'cancelled')),
  description TEXT,
  service_date TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de fotos de manutenção
CREATE TABLE maintenance_photos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  maintenance_id UUID REFERENCES maintenances(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  photo_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de agendamentos
CREATE TABLE schedules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  equipment_id UUID REFERENCES equipments(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL,
  technician_assigned TEXT NOT NULL,
  scheduled_date TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### Políticas RLS (Row Level Security)
```sql
-- Habilitar RLS
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenances ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;

-- Políticas de exemplo (ajustar conforme necessário)
CREATE POLICY "Users can view stores" ON stores FOR SELECT USING (true);
CREATE POLICY "Users can view equipments" ON equipments FOR SELECT USING (true);
CREATE POLICY "Users can view maintenances" ON maintenances FOR SELECT USING (true);
CREATE POLICY "Users can view maintenance_photos" ON maintenance_photos FOR SELECT USING (true);
CREATE POLICY "Users can view schedules" ON schedules FOR SELECT USING (true);
```

#### Configuração do Storage
```sql
-- Bucket para fotos de manutenção
INSERT INTO storage.buckets (id, name, public) VALUES ('maintenance-photos', 'maintenance-photos', true);

-- Política para upload de fotos
CREATE POLICY "Users can upload maintenance photos" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'maintenance-photos');

CREATE POLICY "Users can view maintenance photos" ON storage.objects
FOR SELECT USING (bucket_id = 'maintenance-photos');
```

### 2. Configuração do Next.js

#### next.config.ts
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-accordion'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
```

#### tailwind.config.js
```javascript
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      animation: {
        'fade-in': 'fadeIn 0.4s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
      },
    },
  },
  plugins: [],
}
```

## Estrutura do Projeto

```
src/
├── app/
│   ├── dashboard/
│   │   └── sections/
│   │       └── QRScanner.tsx
│   └── store/
│       └── [id]/
│           ├── page.tsx
│           └── components/
│               ├── StoreContent.tsx
│               ├── StoreHeader.tsx
│               ├── StoreSummary.tsx
│               ├── EquipmentList.tsx
│               ├── MaintenanceHistory.tsx
│               └── ScheduleList.tsx
├── components/
│   ├── qr-scanner/
│   │   ├── QRScannerContainer.tsx
│   │   ├── QRScanner.tsx
│   │   └── ManualStoreInput.tsx
│   └── ui/
│       ├── button.tsx
│       ├── toast.tsx
│       └── ...
├── lib/
│   └── supabase/
│       ├── client.ts
│       ├── stores.ts
│       ├── equipments.ts
│       ├── maintenances.ts
│       ├── schedules.ts
│       └── types.ts
└── hooks/
    ├── useStoreData.ts
    └── usePerformance.ts
```

## Integração Passo a Passo

### 1. Configurar Cliente Supabase

```typescript
// src/lib/supabase/client.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### 2. Implementar Tipos TypeScript

```typescript
// src/lib/supabase/types.ts
export interface Store {
  id: string;
  name: string;
  address: string;
  qr_code: string;
  created_at: string;
  updated_at: string;
}

export interface Equipment {
  id: string;
  store_id: string;
  name: string;
  model: string;
  serial_number: string;
  status: 'active' | 'inactive' | 'maintenance';
  created_at: string;
  updated_at: string;
}

// ... outros tipos
```

### 3. Criar Serviços de Dados

```typescript
// src/lib/supabase/stores.ts
import { supabase } from './client';
import { Store } from './types';

export async function getStoreWithEquipmentCount(storeId: string) {
  try {
    const { data: store, error: storeError } = await supabase
      .from('stores')
      .select('*')
      .eq('id', storeId)
      .single();

    if (storeError) throw storeError;

    const { count } = await supabase
      .from('equipments')
      .select('*', { count: 'exact', head: true })
      .eq('store_id', storeId);

    return {
      success: true,
      data: { ...store, equipment_count: count || 0 }
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    };
  }
}
```

### 4. Implementar QR Scanner

```typescript
// src/components/qr-scanner/QRScannerContainer.tsx
'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { QRScanner } from './QRScanner';
import { ManualStoreInput } from './ManualStoreInput';
import { toast } from '@/hooks/use-toast';

export function QRScannerContainer() {
  const [isScanning, setIsScanning] = useState(false);
  const router = useRouter();

  const handleScan = useCallback((result: string) => {
    // Validar e processar resultado do QR code
    const storeId = extractStoreId(result);
    if (storeId) {
      router.push(`/store/${storeId}`);
    } else {
      toast({
        title: "QR Code inválido",
        description: "Este QR code não corresponde a uma loja válida.",
        variant: "destructive"
      });
    }
  }, [router]);

  const handleError = useCallback((error: string) => {
    toast({
      title: "Erro no scanner",
      description: error,
      variant: "destructive"
    });
    setIsScanning(false);
  }, []);

  return (
    <div className="space-y-4">
      {isScanning ? (
        <QRScanner
          onScan={handleScan}
          onError={handleError}
          isActive={isScanning}
        />
      ) : (
        <ManualStoreInput
          onStoreSelect={(storeId) => router.push(`/store/${storeId}`)}
          onError={handleError}
        />
      )}
    </div>
  );
}

function extractStoreId(qrData: string): string | null {
  // Implementar lógica de extração do ID da loja
  // Exemplo: se o QR code contém uma URL como https://app.com/store/123
  const match = qrData.match(/store\/([a-zA-Z0-9-]+)/);
  return match ? match[1] : null;
}
```

### 5. Criar Páginas de Loja

```typescript
// src/app/store/[id]/page.tsx
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getStoreWithEquipmentCount } from '@/lib/supabase/stores';
import { StoreHeader } from './components/StoreHeader';
import { StoreContent } from './components/StoreContent';
import { LoadingSkeleton } from './components/LoadingSkeleton';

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
```

## Customização

### Temas e Estilos

```css
/* src/app/globals.css */
:root {
  --primary: #3b82f6;
  --secondary: #64748b;
  --success: #10b981;
  --warning: #f59e0b;
  --error: #ef4444;
}

.store-card {
  @apply bg-white rounded-lg shadow-sm border p-6 hover-lift;
}

.equipment-row {
  @apply border-b border-gray-100 py-3 hover:bg-gray-50 transition-colors;
}
```

### Configurações Personalizadas

```typescript
// src/config/app.ts
export const appConfig = {
  qrScanner: {
    cameraFacingMode: 'environment', // 'user' para câmera frontal
    scanDelay: 500, // ms entre scans
    maxRetries: 3
  },
  pagination: {
    defaultPageSize: 10,
    maxPageSize: 100
  },
  images: {
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp']
  }
};
```

## Performance

### Otimizações Recomendadas

1. **Lazy Loading:**
   ```typescript
   const LazyQRScanner = lazy(() => import('./QRScanner'));
   ```

2. **Memoização:**
   ```typescript
   const MemoizedEquipmentList = memo(EquipmentList);
   ```

3. **Cache com SWR:**
   ```typescript
   const { data, error } = useSWR(`/api/stores/${storeId}`, fetcher, {
     revalidateOnFocus: false,
     dedupingInterval: 60000
   });
   ```

### Monitoramento

```typescript
// src/lib/analytics.ts
export function trackQRScan(storeId: string) {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'qr_scan', {
      store_id: storeId,
      timestamp: new Date().toISOString()
    });
  }
}
```

## Testes

### Configuração de Testes

```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1'
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{ts,tsx}'
  ]
};
```

### Exemplo de Teste

```typescript
// src/components/qr-scanner/__tests__/QRScanner.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import { QRScanner } from '../QRScanner';

const mockOnScan = jest.fn();
const mockOnError = jest.fn();

describe('QRScanner', () => {
  beforeEach(() => {
    // Mock getUserMedia
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: jest.fn(() => Promise.resolve(mockStream))
      }
    });
  });

  it('should initialize camera when active', async () => {
    render(
      <QRScanner 
        onScan={mockOnScan} 
        onError={mockOnError} 
        isActive={true} 
      />
    );

    await waitFor(() => {
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalled();
    });
  });
});
```

## Deployment

### Vercel (Recomendado)

```bash
# Instalar Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Variáveis de Ambiente em Produção
```env
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_production_service_role_key
```

### Configurações de Domínio
- Certificado SSL obrigatório para câmera
- Configurar CORS no Supabase para seu domínio
- Configurar políticas CSP apropriadas

## Troubleshooting

### Problemas Comuns

1. **Câmera não funciona:**
   - Verificar HTTPS
   - Confirmar permissões do navegador
   - Testar em dispositivo real

2. **Dados não carregam:**
   - Verificar configuração do Supabase
   - Confirmar políticas RLS
   - Checar network tab no DevTools

3. **Performance lenta:**
   - Analisar bundle size
   - Verificar re-renders desnecessários
   - Otimizar queries de dados

### Logs e Debug

```typescript
// Habilitar logs detalhados
if (process.env.NODE_ENV === 'development') {
  console.log('QR Scanner Debug:', {
    cameraStream: stream,
    detectedCodes: codes,
    performance: performanceMetrics
  });
}
```

## Suporte

Para suporte e contribuições:

1. **Issues:** Reportar bugs no GitHub
2. **Documentação:** Consultar README.md dos componentes
3. **Comunidade:** Discord/Slack da equipe
4. **Email:** suporte@empresa.com

## Roadmap

### Próximas Funcionalidades

- [ ] Suporte offline com Service Workers
- [ ] Sincronização em background
- [ ] Notificações push para agendamentos
- [ ] Relatórios avançados
- [ ] Integração com sistemas externos
- [ ] App mobile nativo

### Melhorias Planejadas

- [ ] Otimização de bundle size
- [ ] Melhoria de acessibilidade
- [ ] Testes E2E automatizados
- [ ] Monitoramento de performance
- [ ] Documentação interativa