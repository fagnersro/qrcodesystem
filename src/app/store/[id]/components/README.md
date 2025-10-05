# Store Components Documentation

Este diretório contém todos os componentes relacionados à visualização e interação com dados de lojas no sistema QR Store Scanner.

## Estrutura de Componentes

### Componentes Principais

#### `StoreContent.tsx`
**Propósito:** Componente principal que orquestra a exibição de todas as seções da loja.

**Características:**
- Navegação fluida entre seções com animações suaves
- Seções colapsáveis para melhor organização do conteúdo
- Lazy loading de componentes pesados para otimização de performance
- Ações rápidas para navegação direta às seções

**Props:**
```typescript
interface StoreContentProps {
  store: Store & { equipment_count: number };
}
```

**Uso:**
```tsx
<StoreContent store={storeData} />
```

#### `StoreHeader.tsx`
**Propósito:** Cabeçalho fixo com informações básicas da loja e navegação.

**Características:**
- Header sticky para acesso constante à navegação
- Informações resumidas da loja (nome, endereço, contagem de equipamentos)
- Botão de retorno ao dashboard
- Design responsivo

**Props:**
```typescript
interface StoreHeaderProps {
  store: Store & { equipment_count: number };
}
```

#### `StoreSummary.tsx`
**Propósito:** Resumo visual com métricas importantes da loja.

**Características:**
- Cards com contadores visuais
- Estados de loading e erro
- Informações detalhadas da loja
- Estado vazio quando não há equipamentos

**Props:**
```typescript
interface StoreSummaryProps {
  store: Store & { equipment_count: number };
  isLoading?: boolean;
  error?: string | null;
}
```

### Componentes de Lista

#### `EquipmentList.tsx`
**Propósito:** Lista paginada de equipamentos da loja.

**Características:**
- Tabela responsiva com informações dos equipamentos
- Paginação server-side para performance
- Estados de loading, erro e vazio
- Filtros e busca (quando implementados)

**Props:**
```typescript
interface EquipmentListProps {
  storeId: string;
}
```

#### `MaintenanceHistory.tsx`
**Propósito:** Histórico cronológico de manutenções realizadas.

**Características:**
- Timeline de manutenções ordenada por data
- Galeria de fotos integrada
- Filtros por período e tipo
- Lazy loading de imagens

**Props:**
```typescript
interface MaintenanceHistoryProps {
  storeId: string;
}
```

#### `ScheduleList.tsx`
**Propósito:** Lista de agendamentos futuros de manutenção.

**Características:**
- Agendamentos ordenados por data
- Destaque visual para agendamentos urgentes
- Estados de loading e vazio
- Informações do técnico e equipamento

**Props:**
```typescript
interface ScheduleListProps {
  storeId: string;
}
```

### Componentes de Manutenção

#### `MaintenanceCard.tsx`
**Propósito:** Card individual para exibição de uma manutenção.

**Características:**
- Layout compacto com informações essenciais
- Indicadores visuais de status
- Integração com galeria de fotos
- Animações suaves

#### `MaintenancePhotoGallery.tsx`
**Propósito:** Galeria de fotos de relatórios de manutenção.

**Características:**
- Grid responsivo de thumbnails
- Modal para visualização em tamanho completo
- Lazy loading de imagens
- Navegação por teclado e gestos

#### `MaintenancePhotoUpload.tsx`
**Propósito:** Interface para upload de fotos de manutenção.

**Características:**
- Drag & drop de arquivos
- Preview de imagens antes do upload
- Compressão automática
- Validação de tipos de arquivo

#### `MaintenancePhotoManager.tsx`
**Propósito:** Gerenciamento completo de fotos de manutenção.

**Características:**
- Combinação de galeria e upload
- Organização por manutenção
- Controles de edição e exclusão

### Componentes Utilitários

#### `ImageModal.tsx`
**Propósito:** Modal para visualização de imagens em tamanho completo.

**Características:**
- Zoom e pan de imagens
- Navegação entre múltiplas imagens
- Controles de teclado
- Otimização para dispositivos móveis

#### `LoadingSkeleton.tsx`
**Propósito:** Componente de loading com skeleton screens.

**Características:**
- Múltiplos layouts de skeleton
- Animações suaves
- Melhora a percepção de performance

## Padrões de Design

### Responsividade
Todos os componentes seguem o padrão mobile-first com breakpoints:
- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

### Animações
- **Entrada:** `animate-slide-up` com delays escalonados
- **Hover:** `hover-lift` para elementos interativos
- **Transições:** `transition-smooth` para mudanças de estado

### Estados de Loading
- Skeleton screens para carregamento inicial
- Spinners para ações específicas
- Estados vazios informativos

### Tratamento de Erros
- Error boundaries para captura de erros
- Mensagens contextuais de erro
- Fallbacks graceful

## Performance

### Otimizações Implementadas

1. **Lazy Loading:**
   - Componentes pesados carregados sob demanda
   - Imagens com lazy loading nativo
   - Code splitting automático

2. **Memoização:**
   - React.memo para componentes puros
   - useMemo para cálculos custosos
   - useCallback para funções estáveis

3. **Virtualização:**
   - Listas longas virtualizadas
   - Paginação server-side
   - Infinite scroll quando apropriado

4. **Cache:**
   - SWR para cache de dados
   - Cache de imagens otimizado
   - Revalidação inteligente

### Métricas de Performance

- **First Contentful Paint:** < 1.5s
- **Largest Contentful Paint:** < 2.5s
- **Cumulative Layout Shift:** < 0.1
- **First Input Delay:** < 100ms

## Acessibilidade

### Recursos Implementados

- **Navegação por Teclado:** Todos os elementos interativos
- **Screen Readers:** Labels e descrições apropriadas
- **Contraste:** Conformidade com WCAG 2.1 AA
- **Focus Management:** Estados de foco visíveis

### ARIA Labels
```tsx
// Exemplo de uso correto
<button
  aria-expanded={isExpanded}
  aria-controls="section-equipment"
  aria-label="Expandir seção de equipamentos"
>
```

## Testes

### Estratégia de Testes

1. **Testes Unitários:**
   - Jest + React Testing Library
   - Cobertura > 80%
   - Mocks para dependências externas

2. **Testes de Integração:**
   - Fluxos completos de usuário
   - Interação entre componentes
   - Estados de loading e erro

3. **Testes E2E:**
   - Playwright para cenários críticos
   - Testes de responsividade
   - Performance testing

### Executando Testes

```bash
# Testes unitários
npm run test

# Testes com cobertura
npm run test:coverage

# Testes E2E
npm run test:e2e

# Testes de performance
npm run test:performance
```

## Manutenção

### Adicionando Novos Componentes

1. Criar o componente seguindo os padrões estabelecidos
2. Adicionar testes unitários
3. Documentar props e uso
4. Atualizar esta documentação

### Otimizações Futuras

- [ ] Implementar Service Worker para cache offline
- [ ] Adicionar suporte a PWA
- [ ] Otimizar bundle splitting
- [ ] Implementar preload de rotas críticas

### Monitoramento

- **Bundle Size:** Monitorado via webpack-bundle-analyzer
- **Performance:** Core Web Vitals via Lighthouse
- **Erros:** Sentry para produção
- **Analytics:** Métricas de uso via Google Analytics

## Troubleshooting

### Problemas Comuns

1. **Imagens não carregam:**
   - Verificar configuração do Supabase Storage
   - Confirmar políticas RLS
   - Checar formato de URL

2. **Performance lenta:**
   - Verificar bundle size
   - Analisar re-renders desnecessários
   - Otimizar queries de dados

3. **Animações travando:**
   - Verificar GPU acceleration
   - Reduzir complexidade de animações
   - Usar will-change apropriadamente

### Debug

```tsx
// Habilitar debug mode
const DEBUG = process.env.NODE_ENV === 'development';

if (DEBUG) {
  console.log('Component rendered:', componentName);
}
```

## Contribuição

Para contribuir com melhorias:

1. Fork do repositório
2. Criar branch feature
3. Implementar mudanças seguindo os padrões
4. Adicionar/atualizar testes
5. Submeter Pull Request

### Code Review Checklist

- [ ] Componente segue padrões de design
- [ ] Testes unitários incluídos
- [ ] Documentação atualizada
- [ ] Performance otimizada
- [ ] Acessibilidade verificada
- [ ] Responsividade testada