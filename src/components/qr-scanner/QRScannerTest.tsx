'use client';

import React, { useState } from 'react';
import QRScanner from './QRScanner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function QRScannerTest() {
  const [isActive, setIsActive] = useState(false);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualId, setManualId] = useState('');

  const handleScan = (result: string) => {
    console.log('QR Code escaneado:', result);
    setScannedResult(result);
    setError(null);
    setIsActive(false);
  };

  const handleError = (errorMessage: string) => {
    console.error('Erro no scanner:', errorMessage);
    setError(errorMessage);
  };

  const handleManualSubmit = () => {
    if (manualId.trim()) {
      handleScan(manualId.trim());
      setManualId('');
      setShowManualInput(false);
    }
  };

  const resetTest = () => {
    setScannedResult(null);
    setError(null);
    setIsActive(false);
    setShowManualInput(false);
    setManualId('');
  };

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Teste do QR Scanner</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Controls */}
          <div className="flex gap-2">
            <Button
              onClick={() => setIsActive(!isActive)}
              variant={isActive ? 'destructive' : 'default'}
            >
              {isActive ? 'Parar Scanner' : 'Iniciar Scanner'}
            </Button>
            
            <Button
              onClick={() => setShowManualInput(!showManualInput)}
              variant="outline"
            >
              {showManualInput ? 'Ocultar' : 'Inserir'} ID Manual
            </Button>
            
            <Button onClick={resetTest} variant="outline">
              Reset
            </Button>
          </div>

          {/* Manual Input */}
          {showManualInput && (
            <div className="flex gap-2">
              <input
                type="text"
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                placeholder="Digite o ID da loja"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyPress={(e) => e.key === 'Enter' && handleManualSubmit()}
              />
              <Button onClick={handleManualSubmit} disabled={!manualId.trim()}>
                Confirmar
              </Button>
            </div>
          )}

          {/* QR Scanner */}
          {isActive && (
            <div className="border rounded-lg p-4">
              <QRScanner
                onScan={handleScan}
                onError={handleError}
                isActive={isActive}
                onToggleManualInput={() => setShowManualInput(true)}
              />
            </div>
          )}

          {/* Results */}
          {scannedResult && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">✅ Sucesso!</h3>
              <p className="text-green-700">
                <strong>Resultado:</strong> {scannedResult}
              </p>
            </div>
          )}

          {/* Errors */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <h3 className="font-semibold text-red-800 mb-2">❌ Erro</h3>
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {/* Debug Info */}
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2">🔍 Debug Info</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p><strong>Scanner Ativo:</strong> {isActive ? 'Sim' : 'Não'}</p>
              <p><strong>Navegador:</strong> {navigator.userAgent}</p>
              <p><strong>Suporte à Câmera:</strong> {
                navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? 'Sim' : 'Não'
              }</p>
              <p><strong>HTTPS:</strong> {location.protocol === 'https:' ? 'Sim' : 'Não'}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}