# QR Scanner Components Documentation

Este diretório contém os componentes responsáveis pelo escaneamento de QR codes e navegação para lojas no sistema.

## Componentes

### `QRScannerContainer.tsx`
**Propósito:** Container principal que gerencia o estado do scanner e coordena os componentes filhos.

**Características:**
- Gerenciamento de estado do scanner (ativo/inativo)
- Tratamento de permissões de câmera
- Fallback para input manual
- Integração com roteamento Next.js

**Props:**
```typescript
interface QRScannerContainerProps {
  onScan?: (result: string) => void;
  onError?: (error: string) => void;
  className?: string;
}
```

**Uso:**
```tsx
<QRScannerContainer 
  onScan={(storeId) => router.push(`/store/${storeId}`)}
  onError={(error) => toast.error(error)}
/>
```

### `QRScanner.tsx`
**Propósito:** Componente core que implementa o escaneamento de QR codes usando a câmera.

**Características:**
- Acesso à câmera do dispositivo
- Decodificação de QR codes em tempo real
- Overlay visual para guiar o usuário
- Otimização para diferentes dispositivos

**Props:**
```typescript
interface QRScannerProps {
  onScan: (result: string) => void;
  onError: (error: string) => void;
  isActive: boolean;
  className?: string;
}
```

**Estados:**
- `scanning`: Scanner ativo e funcionando
- `loading`: Inicializando câmera
- `error`: Erro de acesso à câmera
- `inactive`: Scanner desativado

### `ManualStoreInput.tsx`
**Propósito:** Fallback para entrada manual do ID da loja quando o scanner não está disponível.

**Características:**
- Input validado para ID de loja
- Busca automática de lojas
- Sugestões de lojas existentes
- Validação em tempo real

**Props:**
```typescript
interface ManualStoreInputProps {
  onStoreSelect: (storeId: string) => void;
  onError: (error: string) => void;
  placeholder?: string;
  className?: string;
}
```

## Fluxo de Funcionamento

### 1. Inicialização
```mermaid
graph TD
    A[QRScannerContainer] --> B{Câmera Disponível?}
    B -->|Sim| C[QRScanner]
    B -->|Não| D[ManualStoreInput]
    C --> E[Solicitar Permissão]
    E --> F{Permissão Concedida?}
    F -->|Sim| G[Iniciar Scanner]
    F -->|Não| D
```

### 2. Escaneamento
```mermaid
graph TD
    A[Scanner Ativo] --> B[Detectar QR Code]
    B --> C{QR Válido?}
    C -->|Sim| D[Extrair Store ID]
    C -->|Não| E[Continuar Escaneando]
    D --> F{Loja Existe?}
    F -->|Sim| G[Navegar para Loja]
    F -->|Não| H[Mostrar Erro]
    E --> B
    H --> B
```

## Configuração

### Dependências
```json
{
  "react-qr-scanner": "^1.0.0",
  "qr-scanner": "^1.4.2"
}
```

### Permissões Necessárias
- **Camera:** Para acesso à câmera do dispositivo
- **HTTPS:** Obrigatório para acesso à câmera em produção

### Configuração do Navegador
```typescript
// Configurações de câmera otimizadas
const cameraConfig = {
  video: {
    facingMode: 'environment', // Câmera traseira
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30, max: 60 }
  }
};
```

## Tratamento de Erros

### Tipos de Erro

1. **Camera Access Denied:**
   ```typescript
   {
     type: 'CAMERA_PERMISSION_DENIED',
     message: 'Acesso à câmera negado pelo usuário',
     fallback: 'ManualStoreInput'
   }
   ```

2. **Camera Not Available:**
   ```typescript
   {
     type: 'CAMERA_NOT_AVAILABLE',
     message: 'Câmera não disponível neste dispositivo',
     fallback: 'ManualStoreInput'
   }
   ```

3. **Invalid QR Code:**
   ```typescript
   {
     type: 'INVALID_QR_CODE',
     message: 'QR code não reconhecido como ID de loja',
     action: 'continue_scanning'
   }
   ```

4. **Store Not Found:**
   ```typescript
   {
     type: 'STORE_NOT_FOUND',
     message: 'Loja não encontrada no sistema',
     action: 'show_manual_input'
   }
   ```

### Estratégias de Recuperação

```typescript
const errorRecoveryStrategies = {
  CAMERA_PERMISSION_DENIED: () => showManualInput(),
  CAMERA_NOT_AVAILABLE: () => showManualInput(),
  INVALID_QR_CODE: () => continuScanning(),
  STORE_NOT_FOUND: () => showErrorAndRetry(),
  NETWORK_ERROR: () => retryWithBackoff()
};
```

## Performance

### Otimizações Implementadas

1. **Lazy Loading:**
   ```typescript
   const QRScanner = lazy(() => import('./QRScanner'));
   ```

2. **Camera Stream Optimization:**
   - Resolução adaptativa baseada no dispositivo
   - Frame rate otimizado para performance
   - Cleanup automático de streams

3. **Memory Management:**
   - Cleanup de event listeners
   - Liberação de recursos de câmera
   - Garbage collection de frames processados

### Métricas de Performance

- **Tempo de Inicialização:** < 2s
- **Tempo de Detecção:** < 500ms
- **CPU Usage:** < 30% em dispositivos médios
- **Memory Usage:** < 50MB

## Responsividade

### Breakpoints Específicos

```css
/* Mobile Portrait */
@media (max-width: 480px) and (orientation: portrait) {
  .qr-scanner-container {
    height: 100vh;
    width: 100vw;
  }
}

/* Mobile Landscape */
@media (max-height: 480px) and (orientation: landscape) {
  .qr-scanner-overlay {
    padding: 1rem;
  }
}

/* Tablet */
@media (min-width: 768px) {
  .qr-scanner-container {
    max-width: 500px;
    margin: 0 auto;
  }
}
```

### Adaptações por Dispositivo

- **Mobile:** Scanner em tela cheia
- **Tablet:** Scanner centralizado com controles laterais
- **Desktop:** Scanner em modal ou seção dedicada

## Acessibilidade

### Recursos Implementados

1. **Screen Reader Support:**
   ```tsx
   <div
     role="application"
     aria-label="Scanner de QR Code para lojas"
     aria-describedby="scanner-instructions"
   >
   ```

2. **Keyboard Navigation:**
   - Tab para navegar entre controles
   - Enter para ativar/desativar scanner
   - Escape para fechar scanner

3. **Voice Announcements:**
   ```typescript
   const announceToScreenReader = (message: string) => {
     const announcement = document.createElement('div');
     announcement.setAttribute('aria-live', 'polite');
     announcement.textContent = message;
     document.body.appendChild(announcement);
     setTimeout(() => document.body.removeChild(announcement), 1000);
   };
   ```

## Testes

### Estratégia de Testes

1. **Unit Tests:**
   ```typescript
   describe('QRScanner', () => {
     it('should initialize camera on mount', async () => {
       render(<QRScanner onScan={mockOnScan} onError={mockOnError} isActive={true} />);
       await waitFor(() => {
         expect(mockGetUserMedia).toHaveBeenCalled();
       });
     });
   });
   ```

2. **Integration Tests:**
   ```typescript
   describe('QR Scanner Flow', () => {
     it('should navigate to store page after successful scan', async () => {
       const { getByTestId } = render(<QRScannerContainer />);
       
       // Simulate QR code detection
       fireEvent(getByTestId('qr-scanner'), createQREvent('store-123'));
       
       await waitFor(() => {
         expect(mockRouter.push).toHaveBeenCalledWith('/store/store-123');
       });
     });
   });
   ```

3. **E2E Tests:**
   ```typescript
   test('QR Scanner complete flow', async ({ page }) => {
     await page.goto('/dashboard');
     await page.click('[data-testid="qr-scanner-button"]');
     
     // Mock camera permission
     await page.evaluate(() => {
       navigator.mediaDevices.getUserMedia = () => Promise.resolve(mockStream);
     });
     
     // Simulate QR code scan
     await page.evaluate(() => {
       window.dispatchEvent(new CustomEvent('qr-detected', { 
         detail: { data: 'store-123' } 
       }));
     });
     
     await expect(page).toHaveURL('/store/store-123');
   });
   ```

### Mocking para Testes

```typescript
// Mock da câmera
const mockGetUserMedia = jest.fn(() => 
  Promise.resolve({
    getTracks: () => [{ stop: jest.fn() }],
    getVideoTracks: () => [{ stop: jest.fn() }]
  })
);

Object.defineProperty(navigator, 'mediaDevices', {
  value: { getUserMedia: mockGetUserMedia }
});

// Mock do QR Scanner
jest.mock('react-qr-scanner', () => ({
  __esModule: true,
  default: ({ onScan, onError }: any) => (
    <div data-testid="qr-scanner" onClick={() => onScan('test-store-id')} />
  )
}));
```

## Troubleshooting

### Problemas Comuns

1. **Scanner não inicializa:**
   - Verificar permissões de câmera
   - Confirmar HTTPS em produção
   - Checar compatibilidade do navegador

2. **QR codes não são detectados:**
   - Verificar qualidade da câmera
   - Ajustar iluminação
   - Confirmar formato do QR code

3. **Performance lenta:**
   - Reduzir resolução da câmera
   - Otimizar frame rate
   - Verificar recursos do dispositivo

### Debug Mode

```typescript
const DEBUG_MODE = process.env.NODE_ENV === 'development';

if (DEBUG_MODE) {
  console.log('QR Scanner Debug Info:', {
    cameraStream: stream,
    detectedCodes: codes,
    performance: performanceMetrics
  });
}
```

## Segurança

### Considerações de Segurança

1. **Validação de QR Codes:**
   ```typescript
   const validateQRCode = (data: string): boolean => {
     // Verificar formato esperado
     const storeIdPattern = /^[a-zA-Z0-9-]{8,}$/;
     return storeIdPattern.test(data);
   };
   ```

2. **Sanitização de Dados:**
   ```typescript
   const sanitizeStoreId = (id: string): string => {
     return id.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase();
   };
   ```

3. **Rate Limiting:**
   ```typescript
   const rateLimiter = {
     maxScansPerMinute: 10,
     lastScanTime: 0,
     scanCount: 0
   };
   ```

## Contribuição

### Adicionando Novos Recursos

1. **Novos Tipos de QR Code:**
   - Adicionar parser específico
   - Implementar validação
   - Atualizar testes

2. **Melhorias de UX:**
   - Feedback visual aprimorado
   - Animações suaves
   - Guias contextuais

### Guidelines de Desenvolvimento

- Sempre testar em dispositivos reais
- Considerar diferentes condições de iluminação
- Otimizar para performance em dispositivos baixo-end
- Manter compatibilidade com navegadores principais