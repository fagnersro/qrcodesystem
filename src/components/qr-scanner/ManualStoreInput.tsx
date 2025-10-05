'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { QrCode, ArrowRight } from 'lucide-react';

interface ManualStoreInputProps {
  onSubmit: (storeId: string) => void;
  onToggleScanner?: () => void;
  isLoading?: boolean;
}

export default function ManualStoreInput({ 
  onSubmit, 
  onToggleScanner, 
  isLoading = false 
}: ManualStoreInputProps) {
  const [storeId, setStoreId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!storeId.trim()) {
      setError('Por favor, insira o ID da loja');
      return;
    }

    // Basic validation for UUID format (optional)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(storeId.trim())) {
      setError('Formato de ID inválido. Use o formato UUID completo.');
      return;
    }

    setError('');
    onSubmit(storeId.trim());
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setStoreId(e.target.value);
    if (error) {
      setError('');
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg border">
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <QrCode className="w-8 h-8 text-blue-600" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Inserir ID da Loja
        </h2>
        <p className="text-gray-600 text-sm">
          Digite o ID da loja manualmente se não conseguir escanear o QR code
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label 
            htmlFor="storeId" 
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            ID da Loja
          </label>
          <input
            type="text"
            id="storeId"
            value={storeId}
            onChange={handleInputChange}
            placeholder="ex: 123e4567-e89b-12d3-a456-426614174000"
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              error ? 'border-red-300' : 'border-gray-300'
            }`}
            disabled={isLoading}
          />
          {error && (
            <p className="mt-1 text-sm text-red-600">{error}</p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={isLoading || !storeId.trim()}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Carregando...
            </>
          ) : (
            <>
              <ArrowRight className="w-4 h-4 mr-2" />
              Acessar Loja
            </>
          )}
        </Button>
      </form>

      {onToggleScanner && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <Button
            onClick={onToggleScanner}
            variant="outline"
            className="w-full"
            disabled={isLoading}
          >
            <QrCode className="w-4 h-4 mr-2" />
            Voltar ao Scanner
          </Button>
        </div>
      )}

      <div className="mt-4 p-3 bg-gray-50 rounded-md">
        <p className="text-xs text-gray-600">
          <strong>Dica:</strong> O ID da loja pode ser encontrado no QR code ou fornecido pelo administrador do sistema.
        </p>
      </div>
    </div>
  );
}