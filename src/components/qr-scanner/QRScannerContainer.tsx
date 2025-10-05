'use client';

import React, { useState, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';

// Lazy load heavy components
const QRScanner = lazy(() => import('./QRScanner'));
const ManualStoreInput = lazy(() => import('./ManualStoreInput'));

interface QRScannerContainerProps {
  onStoreFound?: (storeId: string) => void;
}

export default function QRScannerContainer({ onStoreFound }: QRScannerContainerProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'scanner' | 'manual'>('scanner');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extract store ID from QR code result
  const extractStoreId = useCallback((qrResult: string): string | null => {
    try {
      // Try to parse as URL first (e.g., https://app.com/store/uuid)
      const url = new URL(qrResult);
      const pathParts = url.pathname.split('/');
      const storeIndex = pathParts.indexOf('store');
      
      if (storeIndex !== -1 && pathParts[storeIndex + 1]) {
        return pathParts[storeIndex + 1];
      }
    } catch {
      // Not a valid URL, try other formats
    }

    // Try to extract UUID pattern from string
    const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;
    const match = qrResult.match(uuidRegex);
    
    if (match) {
      return match[0];
    }

    // If it's already a clean UUID, return it
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(qrResult)) {
      return qrResult;
    }

    return null;
  }, []);

  // Handle successful QR scan
  const handleQRScan = useCallback(async (result: string) => {
    setError(null);
    setIsLoading(true);

    try {
      const storeId = extractStoreId(result);
      
      if (!storeId) {
        throw new Error('QR code não contém um ID de loja válido');
      }

      // Call callback if provided
      if (onStoreFound) {
        onStoreFound(storeId);
      }

      // Navigate to store page
      router.push(`/store/${storeId}`);
      
    } catch (error) {
      console.error('QR scan error:', error);
      setError(error instanceof Error ? error.message : 'Erro ao processar QR code');
    } finally {
      setIsLoading(false);
    }
  }, [extractStoreId, onStoreFound, router]);

  // Handle manual store ID submission
  const handleManualSubmit = useCallback(async (storeId: string) => {
    setError(null);
    setIsLoading(true);

    try {
      // Call callback if provided
      if (onStoreFound) {
        onStoreFound(storeId);
      }

      // Navigate to store page
      router.push(`/store/${storeId}`);
      
    } catch (error) {
      console.error('Manual input error:', error);
      setError(error instanceof Error ? error.message : 'Erro ao acessar loja');
    } finally {
      setIsLoading(false);
    }
  }, [onStoreFound, router]);

  // Handle QR scanner errors
  const handleQRError = useCallback((errorMessage: string) => {
    setError(errorMessage);
  }, []);

  // Toggle between scanner and manual input
  const toggleMode = useCallback(() => {
    setMode(prev => prev === 'scanner' ? 'manual' : 'scanner');
    setError(null);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Error display */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-3" />
            <p className="text-blue-700 text-sm">Acessando loja...</p>
          </div>
        </div>
      )}

      {/* Main content */}
      <Suspense fallback={
        <div className="flex items-center justify-center p-8 bg-gray-50 rounded-lg">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-3" />
          <span className="text-gray-600">Carregando...</span>
        </div>
      }>
        {mode === 'scanner' ? (
          <QRScanner
            onScan={handleQRScan}
            onError={handleQRError}
            isActive={!isLoading}
            onToggleManualInput={toggleMode}
          />
        ) : (
          <ManualStoreInput
            onSubmit={handleManualSubmit}
            onToggleScanner={toggleMode}
            isLoading={isLoading}
          />
        )}
      </Suspense>
    </div>
  );
}