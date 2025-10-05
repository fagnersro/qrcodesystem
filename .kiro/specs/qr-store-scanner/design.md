# Documento de Design

## Visão Geral

O sistema QR Store Scanner será implementado como uma extensão do dashboard existente em Next.js, adicionando funcionalidades de escaneamento de QR codes e visualização de dados de lojas. O sistema utilizará Supabase para armazenamento de dados, autenticação e storage de imagens, mantendo consistência com a arquitetura atual baseada em componentes React e Tailwind CSS.

## Arquitetura

### Arquitetura Geral
```mermaid
graph TB
    A[Cliente - Next.js App] --> B[API Routes]
    B --> C[Supabase Client]
    C --> D[Supabase Database]
    C --> E[Supabase Storage]
    C --> F[Supabase Auth]
    
    G[QR Scanner] --> H[Camera API]
    G --> I[QR Code Library]
    
    A --> G
    A --> J[Store Pages]
    J --> K[Equipment Components]
    J --> L[Maintenance Components]
    J --> M[Schedule Components]
```

### Estrutura de Dados
```mermaid
erDiagram
    STORES ||--o{ EQUIPMENTS : contains
    EQUIPMENTS ||--o{ MAINTENANCES : has
    EQUIPMENTS ||--o{ SCHEDULES : has
    MAINTENANCES ||--o{ MAINTENANCE_PHOTOS : includes
    
    STORES {
        uuid id PK
        string name
        string address
        string qr_code
        timestamp created_at
        timestamp updated_at
    }
    
    EQUIPMENTS {
        uuid id PK
        uuid store_id FK
        string name
        string model
        string serial_number
        string status
        timestamp created_at
        timestamp updated_at
    }
    
    MAINTENANCES {
        uuid id PK
        uuid equipment_id FK
        string service_type
        string technician_name
        string status
        text description
        timestamp service_date
        timestamp created_at
    }
    
    MAINTENANCE_PHOTOS {
        uuid id PK
        uuid maintenance_id FK
        string photo_url
        string photo_name
        timestamp created_at
    }
    
    SCHEDULES {
        uuid id PK
        uuid equipment_id FK
        string service_type
        string technician_assigned
        timestamp scheduled_date
        string status
        text notes
        timestamp created_at
    }
```

## Componentes e Interfaces

### 1. QR Scanner Component
**Localização:** `src/components/qr-scanner/QRScanner.tsx`

**Responsabilidades:**
- Acessar câmera do dispositivo
- Decodificar QR codes
- Redirecionar para rota da loja
- Tratar erros de escaneamento

**Props Interface:**
```typescript
interface QRScannerProps {
  onScan: (result: string) => void;
  onError: (error: string) => void;
  isActive: boolean;
}
```

### 2. Store Page Component
**Localização:** `src/app/store/[id]/page.tsx`

**Responsabilidades:**
- Buscar dados da loja
- Renderizar informações gerais
- Coordenar componentes filhos
- Gerenciar estados de loading

### 3. Equipment List Component
**Localização:** `src/components/store/EquipmentList.tsx`

**Responsabilidades:**
- Exibir lista de equipamentos
- Implementar paginação
- Filtros e busca
- Navegação para detalhes

**Props Interface:**
```typescript
interface EquipmentListProps {
  storeId: string;
  equipments: Equipment[];
  totalCount: number;
  onEquipmentSelect: (equipment: Equipment) => void;
}
```

### 4. Maintenance History Component
**Localização:** `src/components/store/MaintenanceHistory.tsx`

**Responsabilidades:**
- Exibir histórico cronológico
- Galeria de fotos
- Filtros por período/tipo
- Modal para visualização de imagens

### 5. Schedule List Component
**Localização:** `src/components/store/ScheduleList.tsx`

**Responsabilidades:**
- Exibir agendamentos futuros
- Destacar agendamentos urgentes
- Permitir ações rápidas
- Integração com calendário

### 6. Supabase Service Layer
**Localização:** `src/lib/supabase/`

**Estrutura:**
```
src/lib/supabase/
├── client.ts          # Cliente Supabase configurado
├── stores.ts          # Operações de lojas
├── equipments.ts      # Operações de equipamentos
├── maintenances.ts    # Operações de manutenções
├── schedules.ts       # Operações de agendamentos
└── types.ts           # Tipos TypeScript
```

## Modelos de Dados

### Store Model
```typescript
interface Store {
  id: string;
  name: string;
  address: string;
  qr_code: string;
  created_at: string;
  updated_at: string;
  equipment_count?: number;
}
```

### Equipment Model
```typescript
interface Equipment {
  id: string;
  store_id: string;
  name: string;
  model: string;
  serial_number: string;
  status: 'active' | 'inactive' | 'maintenance';
  created_at: string;
  updated_at: string;
}
```

### Maintenance Model
```typescript
interface Maintenance {
  id: string;
  equipment_id: string;
  service_type: string;
  technician_name: string;
  status: 'completed' | 'in_progress' | 'cancelled';
  description: string;
  service_date: string;
  created_at: string;
  photos: MaintenancePhoto[];
}

interface MaintenancePhoto {
  id: string;
  maintenance_id: string;
  photo_url: string;
  photo_name: string;
  created_at: string;
}
```

### Schedule Model
```typescript
interface Schedule {
  id: string;
  equipment_id: string;
  service_type: string;
  technician_assigned: string;
  scheduled_date: string;
  status: 'scheduled' | 'confirmed' | 'cancelled';
  notes: string;
  created_at: string;
  equipment?: Equipment;
}
```

## Tratamento de Erros

### Estratégia de Error Handling
1. **QR Code Errors:**
   - QR inválido: Exibir toast com mensagem clara
   - Loja não encontrada: Redirecionar para página 404 customizada
   - Erro de câmera: Fallback para input manual de ID

2. **Database Errors:**
   - Timeout de conexão: Retry automático com backoff
   - Dados não encontrados: Estados vazios informativos
   - Erro de permissão: Redirecionamento para login

3. **Image Loading Errors:**
   - Imagem não carrega: Placeholder com ícone
   - Storage indisponível: Mensagem de erro contextual

### Error Boundaries
```typescript
// src/components/ErrorBoundary.tsx
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}
```

## Estratégia de Testes

### Testes Unitários
- **Componentes:** Jest + React Testing Library
- **Hooks:** @testing-library/react-hooks
- **Utilitários:** Jest para funções puras
- **Supabase Services:** Mock do cliente Supabase

### Testes de Integração
- **QR Scanner:** Simulação de escaneamento
- **API Routes:** Supertest para endpoints
- **Database:** Supabase local para testes

### Testes E2E
- **Playwright:** Fluxos críticos de usuário
- **Cenários:** Escaneamento → Visualização → Navegação

### Estrutura de Testes
```
__tests__/
├── components/
│   ├── QRScanner.test.tsx
│   ├── EquipmentList.test.tsx
│   └── MaintenanceHistory.test.tsx
├── pages/
│   └── store/[id].test.tsx
├── lib/
│   └── supabase/
│       ├── stores.test.ts
│       └── equipments.test.ts
└── e2e/
    ├── qr-scanning.spec.ts
    └── store-navigation.spec.ts
```

## Considerações de Performance

### Otimizações Implementadas
1. **Image Optimization:**
   - Next.js Image component para fotos
   - Lazy loading para galerias
   - Compressão automática via Supabase

2. **Data Fetching:**
   - SWR para cache e revalidação
   - Paginação server-side
   - Prefetch de dados relacionados

3. **Bundle Optimization:**
   - Dynamic imports para QR scanner
   - Code splitting por rota
   - Tree shaking de bibliotecas

4. **Mobile Performance:**
   - Service Worker para cache offline
   - Compressão de imagens adaptativa
   - Debounce em inputs de busca

## Segurança

### Medidas de Segurança
1. **Autenticação:** Supabase Auth com JWT
2. **Autorização:** Row Level Security (RLS) no Supabase
3. **Validação:** Zod para validação de schemas
4. **Sanitização:** DOMPurify para conteúdo HTML
5. **Rate Limiting:** Implementado nas API routes

### Políticas RLS Supabase
```sql
-- Exemplo de política para tabela stores
CREATE POLICY "Users can view stores they have access to" ON stores
FOR SELECT USING (auth.uid() IN (
  SELECT user_id FROM store_access WHERE store_id = stores.id
));
```

## Responsividade

### Breakpoints
- **Mobile:** < 768px
- **Tablet:** 768px - 1024px  
- **Desktop:** > 1024px

### Adaptações Mobile
- QR Scanner em tela cheia
- Navegação por tabs
- Gestos de swipe para galerias
- Botões de ação flutuantes

### Design System
- Utilização do Radix UI existente
- Componentes Tailwind CSS customizados
- Tokens de design consistentes
- Modo escuro/claro