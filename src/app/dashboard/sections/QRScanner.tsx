'use client';

import React from 'react';
import { QRScannerContainer } from '@/components/qr-scanner';
import { QrCode, Smartphone, Store, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { Button } from '@/components/ui/button';

export default function QRScanner() {
  const { user, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-6xl mx-auto">
        <div className="animate-pulse">
          <div className="h-6 sm:h-8 bg-gray-200 rounded w-1/2 sm:w-1/3 mb-3 sm:mb-4"></div>
          <div className="h-3 sm:h-4 bg-gray-200 rounded w-3/4 sm:w-1/2 mb-6 sm:mb-8"></div>
          <div className="space-y-4 sm:space-y-6">
            <div className="h-48 sm:h-64 bg-gray-200 rounded"></div>
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
              <div className="h-32 sm:h-48 bg-gray-200 rounded"></div>
              <div className="h-32 sm:h-48 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-4 sm:p-6 max-w-6xl mx-auto">
        <div className="text-center py-8 sm:py-12">
          <QrCode className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Autenticação Necessária</h2>
          <p className="text-sm sm:text-base text-gray-600 mb-6 px-4">
            Faça login para usar o scanner de QR code.
          </p>
          <Button
            onClick={() => window.location.href = '/auth/login'}
            className="w-full sm:w-auto"
          >
            Fazer Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        {/* Mobile Header */}
        <div className="block sm:hidden mb-4 dashboard-header-mobile">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <QrCode className="w-5 h-5 text-blue-600" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">QR Scanner</h1>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={signOut}
              className="flex items-center gap-1 min-w-[2.5rem] mobile-touch"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden min-[480px]:inline">Sair</span>
            </Button>
          </div>
          <p className="text-sm text-gray-600 mb-2">
            Escaneie o QR code de uma loja para acessar suas informações
          </p>
          <div className="text-xs text-gray-500 truncate">
            Logado como: <span className="font-medium">{user.email}</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden sm:block">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <QrCode className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">QR Scanner</h1>
                <p className="text-gray-600">Escaneie o QR code de uma loja para acessar suas informações</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-600">
                Logado como: <span className="font-medium">{user.email}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={signOut}
                className="flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-4 sm:space-y-6 dashboard-content-mobile">
        {/* Scanner Section - Always first on mobile */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 qr-scanner-mobile">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Escanear QR Code</h2>
          <div className="w-full max-w-md mx-auto qr-camera-container">
            <QRScannerContainer />
          </div>
        </div>

        {/* Content Grid - Responsive layout */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          {/* Instructions Section */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Como usar</h2>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-xs sm:text-sm font-semibold text-blue-600">1</span>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 text-sm sm:text-base">Posicione a câmera</h3>
                  <p className="text-xs sm:text-sm text-gray-600">
                    Aponte a câmera do seu dispositivo para o QR code da loja
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-xs sm:text-sm font-semibold text-blue-600">2</span>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 text-sm sm:text-base">Aguarde o escaneamento</h3>
                  <p className="text-xs sm:text-sm text-gray-600">
                    O sistema irá detectar automaticamente o QR code e processar as informações
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-xs sm:text-sm font-semibold text-blue-600">3</span>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 text-sm sm:text-base">Acesse as informações</h3>
                  <p className="text-xs sm:text-sm text-gray-600">
                    Você será redirecionado para a página da loja com todos os detalhes dos equipamentos
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Features and Tips Combined Section */}
          <div className="space-y-4 sm:space-y-6">
            {/* Features Section */}
            <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Funcionalidades</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 sm:gap-3">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Store className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 flex-shrink-0" />
                  <span className="text-xs sm:text-sm text-gray-700">Informações completas da loja</span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 flex-shrink-0" />
                  <span className="text-xs sm:text-sm text-gray-700">Lista de equipamentos e detalhes</span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <QrCode className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 flex-shrink-0" />
                  <span className="text-xs sm:text-sm text-gray-700">Histórico de manutenções com fotos</span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <Store className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 flex-shrink-0" />
                  <span className="text-xs sm:text-sm text-gray-700">Agendamentos futuros</span>
                </div>
              </div>
            </div>

            {/* Tips Section */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 sm:p-4">
              <h3 className="font-medium text-amber-800 mb-2 text-sm sm:text-base">💡 Dicas</h3>
              <ul className="text-xs sm:text-sm text-amber-700 space-y-1">
                <li>• Certifique-se de que há boa iluminação</li>
                <li>• Mantenha o QR code dentro da área marcada</li>
                <li>• Se a câmera não funcionar, use a opção &quot;Inserir ID&quot;</li>
                <li>• Você pode alternar entre câmera frontal e traseira</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}