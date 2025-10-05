import QRScannerTest from '@/components/qr-scanner/QRScannerTest';

export default function TestQRPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8">
          Teste do QR Scanner
        </h1>
        <QRScannerTest />
      </div>
    </div>
  );
}