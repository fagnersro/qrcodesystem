'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function StoreError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Store page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-6 max-w-md mx-auto px-4">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-orange-600" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">
            Algo deu errado
          </h1>
          <p className="text-gray-600">
            Ocorreu um erro ao carregar as informações da loja.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-gray-500">
            Tente recarregar a página ou volte ao dashboard para tentar novamente.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={reset}>
              <RefreshCw className="w-4 h-4" />
              Tentar novamente
            </Button>
            
            <Button variant="outline" asChild>
              <Link href="/dashboard">
                <ArrowLeft className="w-4 h-4" />
                Voltar ao Dashboard
              </Link>
            </Button>
          </div>
        </div>

        {process.env.NODE_ENV === 'development' && (
          <div className="pt-4 border-t border-gray-200 text-left">
            <details className="text-xs text-gray-500">
              <summary className="cursor-pointer font-medium mb-2">
                Detalhes do erro (desenvolvimento)
              </summary>
              <pre className="whitespace-pre-wrap bg-gray-100 p-2 rounded text-xs overflow-auto">
                {error.message}
                {error.stack && '\n\n' + error.stack}
              </pre>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}