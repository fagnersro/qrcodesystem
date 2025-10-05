import React from 'react';
import { render, screen } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import QRScanner from '../QRScanner';

// Mock the router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock the QRScannerContainer component
jest.mock('@/components/qr-scanner', () => ({
  QRScannerContainer: () => <div data-testid="qr-scanner-container">QR Scanner Container</div>,
}));

// Mock getUserMedia for QR Scanner
Object.defineProperty(navigator, 'mediaDevices', {
  writable: true,
  value: {
    getUserMedia: jest.fn().mockResolvedValue({
      getTracks: () => [{ stop: jest.fn() }],
    }),
  },
});

describe('QRScanner Section', () => {
  const mockPush = jest.fn();

  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render QR Scanner section with header', () => {
    render(<QRScanner />);

    expect(screen.getByText('QR Scanner')).toBeInTheDocument();
    expect(screen.getByText('Escaneie o QR code de uma loja para acessar suas informações')).toBeInTheDocument();
  });

  it('should render QRScannerContainer component', () => {
    render(<QRScanner />);

    expect(screen.getByTestId('qr-scanner-container')).toBeInTheDocument();
  });

  it('should render instructions section', () => {
    render(<QRScanner />);

    expect(screen.getByText('Como usar')).toBeInTheDocument();
    expect(screen.getByText('Posicione a câmera')).toBeInTheDocument();
    expect(screen.getByText('Aguarde o escaneamento')).toBeInTheDocument();
    expect(screen.getByText('Acesse as informações')).toBeInTheDocument();
  });

  it('should render features section', () => {
    render(<QRScanner />);

    expect(screen.getByText('Funcionalidades')).toBeInTheDocument();
    expect(screen.getByText('Informações completas da loja')).toBeInTheDocument();
    expect(screen.getByText('Lista de equipamentos e detalhes')).toBeInTheDocument();
    expect(screen.getByText('Histórico de manutenções com fotos')).toBeInTheDocument();
    expect(screen.getByText('Agendamentos futuros')).toBeInTheDocument();
  });

  it('should render tips section', () => {
    render(<QRScanner />);

    expect(screen.getByText('💡 Dicas')).toBeInTheDocument();
    expect(screen.getByText(/Certifique-se de que há boa iluminação/)).toBeInTheDocument();
    expect(screen.getByText(/Mantenha o QR code dentro da área marcada/)).toBeInTheDocument();
  });
});