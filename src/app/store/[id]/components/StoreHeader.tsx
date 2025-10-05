'use client';

import { ArrowLeft, MapPin, Package, QrCode, Share2, Bookmark } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Store } from '@/lib/supabase/types';
import { useState } from 'react';
import { toast } from '@/hooks/use-toast';

interface StoreHeaderProps {
  store: Store & { equipment_count: number };
}

export function StoreHeader({ store }: StoreHeaderProps) {
  const [isBookmarked, setIsBookmarked] = useState(false);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Loja ${store.name}`,
          text: `Confira os equipamentos da loja ${store.name}`,
          url: window.location.href,
        });
      } catch (error) {
        // User cancelled sharing
      }
    } else {
      // Fallback to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link copiado!",
          description: "O link da loja foi copiado para a área de transferência.",
        });
      } catch (error) {
        toast({
          title: "Erro ao copiar",
          description: "Não foi possível copiar o link.",
          variant: "destructive",
        });
      }
    }
  };

  const handleBookmark = () => {
    setIsBookmarked(!isBookmarked);
    const action = isBookmarked ? 'removido dos' : 'adicionado aos';
    toast({
      title: `Loja ${action} favoritos`,
      description: `${store.name} foi ${action} favoritos.`,
    });
  };

  const handleShowQR = () => {
    toast({
      title: "QR Code",
      description: `QR Code: ${store.qr_code}`,
    });
  };

  return (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm animate-slide-down">
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <Button 
              variant="ghost" 
              size="icon" 
              asChild
              className="shrink-0 hover-lift transition-smooth focus-ring"
            >
              <Link href="/dashboard">
                <ArrowLeft className="h-5 w-5" />
                <span className="sr-only">Voltar ao dashboard</span>
              </Link>
            </Button>
            
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-gray-900 truncate animate-fade-in">
                {store.name}
              </h1>
              <div className="flex items-center gap-4 mt-1 text-sm text-gray-600 animate-fade-in" style={{ animationDelay: '0.1s' }}>
                <div className="flex items-center gap-1 min-w-0">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span className="truncate">{store.address}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Package className="h-4 w-4" />
                  <span>
                    {store.equipment_count} {store.equipment_count === 1 ? 'equipamento' : 'equipamentos'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 animate-slide-left" style={{ animationDelay: '0.2s' }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleShowQR}
              className="hidden sm:flex hover-lift transition-smooth focus-ring"
              title="Ver QR Code"
            >
              <QrCode className="h-4 w-4" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBookmark}
              className={`hidden sm:flex hover-lift transition-smooth focus-ring ${
                isBookmarked ? 'text-yellow-600' : 'text-gray-600'
              }`}
              title={isBookmarked ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={handleShare}
              className="hover-lift transition-smooth focus-ring"
              title="Compartilhar loja"
            >
              <Share2 className="h-4 w-4" />
            </Button>
            
            {/* Store ID - Hidden on mobile */}
            <div className="hidden lg:block text-xs text-gray-500 ml-2 font-mono">
              ID: {store.id.slice(0, 8)}...
            </div>
          </div>
        </div>

        {/* Mobile Store ID */}
        <div className="lg:hidden mt-2 text-xs text-gray-500 font-mono animate-fade-in" style={{ animationDelay: '0.3s' }}>
          ID: {store.id}
        </div>

        {/* Quick Navigation Breadcrumb */}
        <div className="mt-3 pt-3 border-t border-gray-100 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <nav className="flex items-center space-x-2 text-sm text-gray-500">
            <Link 
              href="/dashboard" 
              className="hover:text-gray-700 transition-colors focus-ring rounded px-1"
            >
              Dashboard
            </Link>
            <span>/</span>
            <Link 
              href="/dashboard" 
              className="hover:text-gray-700 transition-colors focus-ring rounded px-1"
            >
              QR Scanner
            </Link>
            <span>/</span>
            <span className="text-gray-900 font-medium">{store.name}</span>
          </nav>
        </div>
      </div>
    </div>
  );
}