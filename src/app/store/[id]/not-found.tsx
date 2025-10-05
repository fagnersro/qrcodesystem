import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function StoreNotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-6 max-w-md mx-auto px-4">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">
            Loja não encontrada
          </h1>
          <p className="text-gray-600">
            A loja que você está procurando não existe ou foi removida do sistema.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-gray-500">
            Verifique se o QR code escaneado está correto ou se o ID da loja é válido.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild>
              <Link href="/dashboard">
                <ArrowLeft className="w-4 h-4" />
                Voltar ao Dashboard
              </Link>
            </Button>
            
            <Button variant="outline" asChild>
              <Link href="/dashboard/qr-scanner">
                Escanear outro QR Code
              </Link>
            </Button>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Se você acredita que isso é um erro, entre em contato com o suporte técnico.
          </p>
        </div>
      </div>
    </div>
  );
}