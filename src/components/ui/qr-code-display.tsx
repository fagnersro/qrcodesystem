import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Download, QrCode } from 'lucide-react';

interface QRCodeDisplayProps {
  qrCode: string;
  storeName: string;
  size?: number;
  showControls?: boolean;
  className?: string;
}

export function QRCodeDisplay({ 
  qrCode, 
  storeName, 
  size = 200, 
  showControls = true,
  className = '' 
}: QRCodeDisplayProps) {
  // Generate QR Code URL using QR Server API
  const getQRCodeURL = (customSize?: number) => {
    const qrSize = customSize || size;
    const baseUrl = 'https://api.qrserver.com/v1/create-qr-code/';
    const params = new URLSearchParams({
      size: `${qrSize}x${qrSize}`,
      data: qrCode,
      format: 'png',
      bgcolor: 'ffffff',
      color: '000000',
      qzone: '2',
      margin: '10',
    });
    
    return `${baseUrl}?${params.toString()}`;
  };

  // Copy QR Code to clipboard
  const copyQRCode = async () => {
    try {
      await navigator.clipboard.writeText(qrCode);
      // You could add a toast notification here
      console.log('QR Code copied to clipboard');
    } catch (error) {
      console.error('Failed to copy QR code:', error);
    }
  };

  // Generate filename for download
  const getFileName = () => {
    const sanitizedName = storeName
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, '-')
      .toLowerCase();
    return `qr-code-${sanitizedName}.png`;
  };

  return (
    <div className={`text-center ${className}`}>
      {/* QR Code Image */}
      <div className="inline-block p-4 bg-white border-2 border-gray-200 rounded-lg shadow-sm">
        <img
          src={getQRCodeURL()}
          alt={`QR Code para ${storeName}`}
          className="block mx-auto"
          style={{ width: size, height: size }}
          onError={(e) => {
            // Fallback in case the QR service fails
            const target = e.target as HTMLImageElement;
            target.src = `data:image/svg+xml;base64,${btoa(`
              <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
                <rect width="100%" height="100%" fill="#f3f4f6"/>
                <text x="50%" y="50%" text-anchor="middle" dy=".3em" font-family="Arial" font-size="14" fill="#6b7280">
                  QR Code
                </text>
              </svg>
            `)}`;
          }}
        />
      </div>

      {/* QR Code Text */}
      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-center gap-2">
          <QrCode className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">QR Code ID</span>
        </div>
        <code className="block text-xs bg-gray-100 px-3 py-2 rounded border font-mono break-all">
          {qrCode}
        </code>
      </div>

      {/* Controls */}
      {showControls && (
        <div className="mt-4 flex flex-col sm:flex-row gap-2 justify-center">
          <Button
            size="sm"
            variant="outline"
            onClick={copyQRCode}
            className="flex items-center gap-2"
          >
            <Copy className="w-3 h-3" />
            Copiar ID
          </Button>
          
          <Button
            size="sm"
            variant="outline"
            asChild
            className="flex items-center gap-2"
          >
            <a
              href={getQRCodeURL(400)} // Higher resolution for download
              download={getFileName()}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download className="w-3 h-3" />
              Baixar PNG
            </a>
          </Button>
        </div>
      )}

      {/* Instructions */}
      <p className="mt-3 text-xs text-gray-500 max-w-xs mx-auto">
        Imprima este QR code e coloque na loja para facilitar o acesso às informações
      </p>
    </div>
  );
}