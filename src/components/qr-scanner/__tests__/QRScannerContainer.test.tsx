import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useRouter } from 'next/navigation';
import QRScannerContainer from '../QRScannerContainer';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock the child components
jest.mock('../QRScanner', () => {
  return function MockQRScanner({ onScan, onError, isActive, onToggleManualInput }: any) {
    return (
      <div data-testid="qr-scanner">
        <button onClick={() => onScan('https://app.com/store/123e4567-e89b-12d3-a456-426614174000')}>Simulate Valid Scan</button>
        <button onClick={() => onScan('invalid-qr-code')}>Simulate Invalid Scan</button>
        <button onClick={() => onError('Test error')}>Simulate Error</button>
        <button onClick={onToggleManualInput}>Toggle Manual</button>
        <span>Active: {isActive.toString()}</span>
      </div>
    );
  };
});

jest.mock('../ManualStoreInput', () => {
  return function MockManualStoreInput({ onSubmit, onToggleScanner, isLoading }: any) {
    return (
      <div data-testid="manual-input">
        <button onClick={() => onSubmit('manual-store-id')}>Submit Manual</button>
        <button onClick={onToggleScanner}>Toggle Scanner</button>
        <span>Loading: {isLoading.toString()}</span>
      </div>
    );
  };
});

describe('QRScannerContainer', () => {
  const mockPush = jest.fn();
  const mockOnStoreFound = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });
  });

  describe('Rendering', () => {
    it('should render QR scanner by default', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
    });

    it('should toggle to manual input mode', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Toggle Manual'));
      
      await waitFor(() => {
        expect(screen.getByTestId('manual-input')).toBeInTheDocument();
      });
    });

    it('should toggle back to scanner mode', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Toggle Manual'));
      
      await waitFor(() => {
        expect(screen.getByTestId('manual-input')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Toggle Scanner'));
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
    });
  });

  describe('QR Code Processing', () => {
    it('should extract store ID from URL format', async () => {
      render(<QRScannerContainer onStoreFound={mockOnStoreFound} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Valid Scan'));
      
      await waitFor(() => {
        expect(mockOnStoreFound).toHaveBeenCalledWith('123e4567-e89b-12d3-a456-426614174000');
        expect(mockPush).toHaveBeenCalledWith('/store/123e4567-e89b-12d3-a456-426614174000');
      });
    });

    it('should handle invalid QR codes', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Invalid Scan'));
      
      await waitFor(() => {
        expect(screen.getByText(/QR code não contém um ID de loja válido/)).toBeInTheDocument();
      });
    });
  });

  describe('Manual Input Processing', () => {
    it('should handle manual store ID submission', async () => {
      render(<QRScannerContainer onStoreFound={mockOnStoreFound} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Toggle Manual'));
      
      await waitFor(() => {
        expect(screen.getByTestId('manual-input')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Submit Manual'));
      
      await waitFor(() => {
        expect(mockOnStoreFound).toHaveBeenCalledWith('manual-store-id');
        expect(mockPush).toHaveBeenCalledWith('/store/manual-store-id');
      });
    });
  });

  describe('Error Handling', () => {
    it('should display QR scanner errors', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Error'));
      
      await waitFor(() => {
        expect(screen.getByText('Test error')).toBeInTheDocument();
      });
    });

    it('should clear errors when switching modes', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Error'));
      
      await waitFor(() => {
        expect(screen.getByText('Test error')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Toggle Manual'));
      
      await waitFor(() => {
        expect(screen.queryByText('Test error')).not.toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading state during processing', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Valid Scan'));
      
      // Should show loading message
      expect(screen.getByText('Acessando loja...')).toBeInTheDocument();
    });

    it('should disable scanner during loading', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Valid Scan'));
      
      // Scanner should be inactive during loading
      expect(screen.getByText('Active: false')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should provide proper error announcements', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Error'));
      
      await waitFor(() => {
        const errorElement = screen.getByText('Test error');
        expect(errorElement).toBeInTheDocument();
        expect(errorElement.closest('div')).toHaveClass('bg-red-50');
      });
    });

    it('should provide loading announcements', async () => {
      render(<QRScannerContainer />);
      
      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Simulate Valid Scan'));
      
      const loadingElement = screen.getByText('Acessando loja...');
      expect(loadingElement).toBeInTheDocument();
      expect(loadingElement.closest('div')).toHaveClass('bg-blue-50');
    });
  });
});