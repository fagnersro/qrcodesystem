'use client';

import React, { useRef, useCallback, useState, useEffect } from 'react';
import Webcam from 'react-webcam';
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff, RotateCcw, Keyboard, AlertTriangle } from 'lucide-react';
import { useCamera } from '@/hooks/useCamera';

interface QRScannerProps {
  onScan: (result: string) => void;
  onError: (error: string) => void;
  isActive: boolean;
  onToggleManualInput?: () => void;
}

export default function QRScanner({
  onScan,
  onError,
  isActive,
  onToggleManualInput
}: QRScannerProps) {
  const webcamRef = useRef<Webcam>(null);
  const codeReader = useRef<BrowserMultiFormatReader | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Use custom camera hook
  const { hasPermission, isSupported, requestPermission } = useCamera({
    facingMode,
    onError,
  });

  // Initialize code reader
  useEffect(() => {
    codeReader.current = new BrowserMultiFormatReader();
    return () => {
      if (codeReader.current) {
        codeReader.current.reset();
      }
    };
  }, []);

  // Toggle camera facing mode
  const toggleFacingMode = useCallback(() => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }, []);

  // Start scanning
  const startScanning = useCallback(() => {
    if (!isActive || !hasPermission || !webcamRef.current) return;

    setIsScanning(true);

    const scanQRCode = async () => {
      const webcam = webcamRef.current;
      if (!webcam || !codeReader.current) return;

      const canvas = webcam.getCanvas();
      if (!canvas) return;

      try {
        // Create a temporary image element from canvas
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

        // Decode from image URL
        const result = await codeReader.current.decodeFromImage(undefined, dataUrl);
        if (result) {
          setIsScanning(false);
          onScan(result.getText());
          return;
        }
      } catch (error) {
        // NotFoundException is expected when no QR code is found
        if (!(error instanceof NotFoundException)) {
          console.error('QR scanning error:', error);
        }
      }
    };

    // Scan every 500ms
    scanIntervalRef.current = setInterval(() => {
      scanQRCode().catch(error => {
        if (!(error instanceof NotFoundException)) {
          console.error('QR scanning error:', error);
        }
      });
    }, 500);
  }, [isActive, hasPermission, onScan]);

  // Stop scanning
  const stopScanning = useCallback(() => {
    setIsScanning(false);
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
  }, []);

  // Effect to handle scanning state
  useEffect(() => {
    if (isActive && hasPermission) {
      startScanning();
    } else {
      stopScanning();
    }

    return () => {
      stopScanning();
    };
  }, [isActive, hasPermission, startScanning, stopScanning]);

  // Request permission when facing mode changes
  useEffect(() => {
    if (isActive && hasPermission !== false) {
      requestPermission();
    }
  }, [isActive, facingMode, hasPermission, requestPermission]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, [stopScanning]);

  if (!isActive) {
    return null;
  }

  if (hasPermission === null) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg">
        <Camera className="w-12 h-12 text-gray-400 mb-4" />
        <p className="text-gray-600 text-center mb-4">
          Solicitando acesso à câmera...
        </p>
      </div>
    );
  }

  if (hasPermission === false) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-red-50 rounded-lg border border-red-200">
        <div className="flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
          {!isSupported ? (
            <AlertTriangle className="w-8 h-8 text-red-500" />
          ) : (
            <CameraOff className="w-8 h-8 text-red-500" />
          )}
        </div>

        <h3 className="text-lg font-semibold text-red-800 mb-2">
          {!isSupported ? 'Câmera não suportada' : 'Acesso à câmera negado'}
        </h3>

        <p className="text-red-600 text-center mb-6 max-w-sm">
          {!isSupported
            ? 'Seu navegador não suporta acesso à câmera. Use um navegador mais recente ou insira o ID da loja manualmente.'
            : 'Para escanear QR codes, você precisa permitir o acesso à câmera nas configurações do navegador.'
          }
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          {isSupported && (
            <Button
              onClick={requestPermission}
              variant="outline"
              size="sm"
              className="border-red-300 text-red-700 hover:bg-red-50"
            >
              <Camera className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          )}

          {onToggleManualInput && (
            <Button
              onClick={onToggleManualInput}
              variant="default"
              size="sm"
              className="bg-red-600 hover:bg-red-700"
            >
              <Keyboard className="w-4 h-4 mr-2" />
              Inserir ID Manualmente
            </Button>
          )}
        </div>

        {isSupported && (
          <div className="mt-4 p-3 bg-red-100 rounded-lg">
            <p className="text-xs text-red-700 text-center">
              💡 <strong>Dica:</strong> Clique no ícone de câmera na barra de endereços e permita o acesso
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="relative aspect-square bg-black rounded-lg overflow-hidden">
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          videoConstraints={{
            facingMode,
            width: 400,
            height: 400,
          }}
          className="w-full h-full object-cover"
          onUserMediaError={(error) => {
            console.error('Webcam error:', error);
            setHasPermission(false);
            onError('Erro ao inicializar a câmera. Verifique as permissões e tente novamente.');
          }}
        />

        {/* Scanning overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative">
            {/* Corner brackets */}
            <div className="absolute -top-4 -left-4 w-8 h-8 border-l-4 border-t-4 border-white rounded-tl-lg" />
            <div className="absolute -top-4 -right-4 w-8 h-8 border-r-4 border-t-4 border-white rounded-tr-lg" />
            <div className="absolute -bottom-4 -left-4 w-8 h-8 border-l-4 border-b-4 border-white rounded-bl-lg" />
            <div className="absolute -bottom-4 -right-4 w-8 h-8 border-r-4 border-b-4 border-white rounded-br-lg" />

            {/* Scanning area */}
            <div className="w-48 h-48 border-2 border-dashed border-white/50 rounded-lg" />

            {/* Scanning animation */}
            {isScanning && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full h-1 bg-gradient-to-r from-transparent via-white to-transparent animate-pulse" />
              </div>
            )}
          </div>
        </div>

        {/* Status indicator */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center">
          <div className="bg-black/50 text-white px-3 py-1 rounded-full text-sm">
            {isScanning ? 'Escaneando...' : 'Posicione o QR code'}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-2 mt-4">
        <Button
          onClick={toggleFacingMode}
          variant="outline"
          size="sm"
        >
          <RotateCcw className="w-4 h-4 mr-2" />
          Virar Câmera
        </Button>

        {onToggleManualInput && (
          <Button
            onClick={onToggleManualInput}
            variant="outline"
            size="sm"
          >
            <Keyboard className="w-4 h-4 mr-2" />
            Inserir ID
          </Button>
        )}
      </div>

      {/* Instructions */}
      <p className="text-center text-sm text-gray-600 mt-4">
        Posicione o QR code da loja dentro da área marcada para escanear automaticamente.
      </p>
    </div>
  );
}