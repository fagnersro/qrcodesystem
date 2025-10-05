import { useState, useCallback, useEffect } from 'react';

interface UseCameraOptions {
  facingMode?: 'user' | 'environment';
  onError?: (error: string) => void;
}

interface UseCameraReturn {
  hasPermission: boolean | null;
  isSupported: boolean;
  requestPermission: () => Promise<void>;
  error: string | null;
}

export function useCamera({ facingMode = 'environment', onError }: UseCameraOptions = {}): UseCameraReturn {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Check if camera API is available
  const isSupported = useCallback(() => {
    return !!(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    );
  }, []);

  // Request camera permission
  const requestPermission = useCallback(async () => {
    setError(null);

    // Check if camera API is supported
    if (!isSupported()) {
      const errorMsg = 'Câmera não suportada neste navegador. Tente usar um navegador mais recente.';
      setError(errorMsg);
      setHasPermission(false);
      onError?.(errorMsg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode }
      });
      
      // Stop the stream immediately as we just wanted to check permission
      stream.getTracks().forEach(track => track.stop());
      
      setHasPermission(true);
      setError(null);
    } catch (err) {
      console.error('Camera permission error:', err);
      setHasPermission(false);
      
      let errorMsg = 'Erro desconhecido ao acessar a câmera.';
      
      if (err instanceof Error) {
        switch (err.name) {
          case 'NotAllowedError':
            errorMsg = 'Acesso à câmera negado. Por favor, permita o acesso à câmera.';
            break;
          case 'NotFoundError':
            errorMsg = 'Nenhuma câmera encontrada. Verifique se há uma câmera conectada.';
            break;
          case 'NotSupportedError':
            errorMsg = 'Câmera não suportada neste navegador.';
            break;
          case 'NotReadableError':
            errorMsg = 'Câmera está sendo usada por outro aplicativo.';
            break;
          case 'OverconstrainedError':
            errorMsg = 'Configurações de câmera não suportadas.';
            break;
          case 'SecurityError':
            errorMsg = 'Acesso à câmera bloqueado por questões de segurança.';
            break;
          default:
            errorMsg = `Erro ao acessar câmera: ${err.message}`;
        }
      }
      
      setError(errorMsg);
      onError?.(errorMsg);
    }
  }, [facingMode, onError, isSupported]);

  // Auto-request permission on mount if supported
  useEffect(() => {
    if (isSupported() && hasPermission === null) {
      requestPermission();
    }
  }, [isSupported, hasPermission, requestPermission]);

  return {
    hasPermission,
    isSupported: isSupported(),
    requestPermission,
    error,
  };
}