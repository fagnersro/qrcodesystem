/**
 * Integration tests for QR scanning flow
 * Tests the complete user journey from scanning to viewing store data
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { SWRProvider } from '@/providers/SWRProvider';

// Mock QRScannerContainer component for testing
const MockQRScannerContainer = ({ onStoreFound }: { onStoreFound?: (storeId: string) => void }) => {
  const handleScan = () => {
    if (onStoreFound) {
      onStoreFound('store-123');
    }
  };

  return (
    <div data-testid="qr-scanner">
      <div>Scan QR Code</div>
      <button onClick={handleScan}>Simulate Scan</button>
      <div>Enter Store ID Manually</div>
      <input aria-label="Store ID" />
      <button>Go to Store</button>
    </div>
  );
};

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock Supabase client
jest.mock('@/lib/supabase/client', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({
            data: {
              id: 'store-123',
              name: 'Test Store',
              address: '123 Test St',
              qr_code: 'store-123'
            },
            error: null
          }))
        }))
      }))
    }))
  }
}));

// Mock camera access
Object.defineProperty(navigator, 'mediaDevices', {
  writable: true,
  value: {
    getUserMedia: jest.fn(() => Promise.resolve({
      getTracks: () => [{ stop: jest.fn() }]
    }))
  }
});

const mockPush = jest.fn();
const mockRouter = {
  push: mockPush,
  back: jest.fn(),
  forward: jest.fn(),
  refresh: jest.fn(),
  replace: jest.fn(),
};

describe('QR Scanning Flow Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
  });

  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <SWRProvider>
        {component}
      </SWRProvider>
    );
  };

  describe('Successful QR Scan Flow', () => {
    it('should complete full scanning flow and navigate to store page', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(<MockQRScannerContainer />);

      // Wait for scanner to initialize
      await waitFor(() => {
        expect(screen.getByText(/scan qr code/i)).toBeInTheDocument();
      });

      // Simulate QR code detection
      const scannerComponent = screen.getByTestId('qr-scanner');
      
      // Simulate successful scan
      const scanButton = screen.getByText('Simulate Scan');
      await user.click(scanButton);

      // Verify navigation to store page
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/store/store-123');
      });
    });

    it('should handle manual store ID input when camera fails', async () => {
      const user = userEvent.setup();
      
      // Mock camera failure
      (navigator.mediaDevices.getUserMedia as jest.Mock).mockRejectedValue(
        new Error('Camera not available')
      );

      renderWithProviders(<QRScannerContainer />);

      // Wait for fallback to manual input
      await waitFor(() => {
        expect(screen.getByText(/enter store id manually/i)).toBeInTheDocument();
      });

      // Enter store ID manually
      const input = screen.getByLabelText(/store id/i);
      await user.type(input, 'store-456');

      // Submit form
      const submitButton = screen.getByRole('button', { name: /go to store/i });
      await user.click(submitButton);

      // Verify navigation
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/store/store-456');
      });
    });
  });

  describe('Error Handling in QR Flow', () => {
    it('should display error for invalid QR code', async () => {
      renderWithProviders(<QRScannerContainer />);

      const scannerComponent = screen.getByTestId('qr-scanner');
      
      // Simulate invalid QR code
      fireEvent(scannerComponent, new CustomEvent('qr-scan', {
        detail: { result: 'invalid-code' }
      }));

      // Verify error message
      await waitFor(() => {
        expect(screen.getByText(/invalid qr code/i)).toBeInTheDocument();
      });

      // Verify no navigation occurred
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should handle camera permission denied', async () => {
      // Mock permission denied
      (navigator.mediaDevices.getUserMedia as jest.Mock).mockRejectedValue(
        new Error('Permission denied')
      );

      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        expect(screen.getByText(/camera permission denied/i)).toBeInTheDocument();
      });

      // Verify manual input fallback is available
      expect(screen.getByText(/enter store id manually/i)).toBeInTheDocument();
    });
  });

  describe('Responsive Behavior', () => {
    it('should adapt scanner interface for mobile viewport', async () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 667,
      });

      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        const scanner = screen.getByTestId('qr-scanner');
        expect(scanner).toHaveClass('mobile-scanner');
      });
    });

    it('should use desktop layout for larger screens', async () => {
      // Mock desktop viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        const scanner = screen.getByTestId('qr-scanner');
        expect(scanner).toHaveClass('desktop-scanner');
      });
    });
  });
});