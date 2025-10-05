import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useRouter } from 'next/navigation';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock QR Scanner components
import QRScannerContainer from '../QRScannerContainer';
import QRScanner from '../QRScanner';
import ManualStoreInput from '../ManualStoreInput';

// Mock the individual components for integration testing
jest.mock('../QRScanner', () => {
  return function MockQRScanner({ onScan, onError, isActive, onToggleManualInput }: any) {
    if (!isActive) return null;
    
    return (
      <div data-testid="qr-scanner-active">
        <div>Camera View</div>
        <button 
          onClick={() => onScan('https://app.com/store/test-store-123')}
          data-testid="simulate-valid-scan"
        >
          Simulate Valid QR Scan
        </button>
        <button 
          onClick={() => onScan('invalid-qr-data')}
          data-testid="simulate-invalid-scan"
        >
          Simulate Invalid QR Scan
        </button>
        <button 
          onClick={() => onError('Camera permission denied')}
          data-testid="simulate-error"
        >
          Simulate Error
        </button>
        <button 
          onClick={onToggleManualInput}
          data-testid="toggle-manual"
        >
          Manual Input
        </button>
      </div>
    );
  };
});

jest.mock('../ManualStoreInput', () => {
  return function MockManualStoreInput({ onSubmit, onToggleScanner, isLoading }: any) {
    return (
      <div data-testid="manual-input-active">
        <input 
          data-testid="manual-store-input"
          placeholder="Enter store ID"
          onChange={(e) => {
            // Auto-submit for testing
            if (e.target.value) {
              onSubmit(e.target.value);
            }
          }}
        />
        <button 
          onClick={onToggleScanner}
          data-testid="back-to-scanner"
          disabled={isLoading}
        >
          Back to Scanner
        </button>
        {isLoading && <div data-testid="loading-indicator">Loading...</div>}
      </div>
    );
  };
});

describe('QR Scanner Integration', () => {
  const mockPush = jest.fn();
  const mockOnStoreFound = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });
  });

  describe('Complete QR Scanning Flow', () => {
    it('should complete successful QR scan to store navigation', async () => {
      render(<QRScannerContainer onStoreFound={mockOnStoreFound} />);

      // Should start with QR scanner active
      expect(screen.getByTestId('qr-scanner-active')).toBeInTheDocument();
      expect(screen.queryByTestId('manual-input-active')).not.toBeInTheDocument();

      // Simulate successful QR scan
      fireEvent.click(screen.getByTestId('simulate-valid-scan'));

      await waitFor(() => {
        expect(mockOnStoreFound).toHaveBeenCalledWith('test-store-123');
        expect(mockPush).toHaveBeenCalledWith('/store/test-store-123');
      });
    });

    it('should handle invalid QR codes with error display', async () => {
      render(<QRScannerContainer />);

      // Simulate invalid QR scan
      fireEvent.click(screen.getByTestId('simulate-invalid-scan'));

      await waitFor(() => {
        expect(screen.getByText(/QR code não contém um ID de loja válido/)).toBeInTheDocument();
      });

      // Should not navigate
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should handle scanner errors gracefully', async () => {
      render(<QRScannerContainer />);

      // Simulate scanner error
      fireEvent.click(screen.getByTestId('simulate-error'));

      await waitFor(() => {
        expect(screen.getByText('Camera permission denied')).toBeInTheDocument();
      });

      // Should not navigate
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe('Manual Input Flow', () => {
    it('should switch to manual input and back', async () => {
      render(<QRScannerContainer />);

      // Start with QR scanner
      expect(screen.getByTestId('qr-scanner-active')).toBeInTheDocument();

      // Switch to manual input
      fireEvent.click(screen.getByTestId('toggle-manual'));

      await waitFor(() => {
        expect(screen.queryByTestId('qr-scanner-active')).not.toBeInTheDocument();
        expect(screen.getByTestId('manual-input-active')).toBeInTheDocument();
      });

      // Switch back to scanner
      fireEvent.click(screen.getByTestId('back-to-scanner'));

      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner-active')).toBeInTheDocument();
        expect(screen.queryByTestId('manual-input-active')).not.toBeInTheDocument();
      });
    });

    it('should complete manual store ID entry', async () => {
      render(<QRScannerContainer onStoreFound={mockOnStoreFound} />);

      // Switch to manual input
      fireEvent.click(screen.getByTestId('toggle-manual'));

      await waitFor(() => {
        expect(screen.getByTestId('manual-input-active')).toBeInTheDocument();
      });

      // Enter store ID
      const input = screen.getByTestId('manual-store-input');
      fireEvent.change(input, { target: { value: 'manual-store-456' } });

      await waitFor(() => {
        expect(mockOnStoreFound).toHaveBeenCalledWith('manual-store-456');
        expect(mockPush).toHaveBeenCalledWith('/store/manual-store-456');
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading state during navigation', async () => {
      render(<QRScannerContainer />);

      // Simulate QR scan
      fireEvent.click(screen.getByTestId('simulate-valid-scan'));

      // Should show loading message
      expect(screen.getByText('Acessando loja...')).toBeInTheDocument();

      // Scanner should be inactive during loading
      expect(screen.queryByTestId('qr-scanner-active')).not.toBeInTheDocument();
    });

    it('should show loading in manual input mode', async () => {
      render(<QRScannerContainer />);

      // Switch to manual input
      fireEvent.click(screen.getByTestId('toggle-manual'));

      await waitFor(() => {
        expect(screen.getByTestId('manual-input-active')).toBeInTheDocument();
      });

      // Enter store ID (triggers loading)
      const input = screen.getByTestId('manual-store-input');
      fireEvent.change(input, { target: { value: 'test-store' } });

      // Should show loading indicator
      expect(screen.getByTestId('loading-indicator')).toBeInTheDocument();
      
      // Back button should be disabled
      expect(screen.getByTestId('back-to-scanner')).toBeDisabled();
    });
  });

  describe('Error Recovery', () => {
    it('should clear errors when switching modes', async () => {
      render(<QRScannerContainer />);

      // Generate error in QR scanner
      fireEvent.click(screen.getByTestId('simulate-error'));

      await waitFor(() => {
        expect(screen.getByText('Camera permission denied')).toBeInTheDocument();
      });

      // Switch to manual input
      fireEvent.click(screen.getByTestId('toggle-manual'));

      await waitFor(() => {
        expect(screen.getByTestId('manual-input-active')).toBeInTheDocument();
        // Error should be cleared
        expect(screen.queryByText('Camera permission denied')).not.toBeInTheDocument();
      });
    });

    it('should allow retry after error', async () => {
      render(<QRScannerContainer />);

      // Generate error
      fireEvent.click(screen.getByTestId('simulate-error'));

      await waitFor(() => {
        expect(screen.getByText('Camera permission denied')).toBeInTheDocument();
      });

      // Should still be able to scan after error
      fireEvent.click(screen.getByTestId('simulate-valid-scan'));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/store/test-store-123');
      });
    });
  });

  describe('URL Processing', () => {
    it('should extract store ID from various URL formats', async () => {
      const testCases = [
        {
          qrData: 'https://app.com/store/uuid-123',
          expectedId: 'uuid-123',
          description: 'HTTPS URL'
        },
        {
          qrData: 'http://localhost:3000/store/local-store',
          expectedId: 'local-store',
          description: 'HTTP localhost URL'
        },
        {
          qrData: 'store-direct-id',
          expectedId: 'store-direct-id',
          description: 'Direct store ID'
        }
      ];

      for (const testCase of testCases) {
        const { rerender } = render(<QRScannerContainer onStoreFound={mockOnStoreFound} />);

        // Mock the QR scanner to return specific data
        jest.doMock('../QRScanner', () => {
          return function MockQRScanner({ onScan }: any) {
            return (
              <button 
                onClick={() => onScan(testCase.qrData)}
                data-testid={`scan-${testCase.expectedId}`}
              >
                Scan {testCase.description}
              </button>
            );
          };
        });

        rerender(<QRScannerContainer onStoreFound={mockOnStoreFound} />);

        fireEvent.click(screen.getByTestId(`scan-${testCase.expectedId}`));

        await waitFor(() => {
          expect(mockOnStoreFound).toHaveBeenCalledWith(testCase.expectedId);
        });

        jest.clearAllMocks();
      }
    });

    it('should reject malformed URLs', async () => {
      render(<QRScannerContainer />);

      // Mock scanner to return malformed URL
      jest.doMock('../QRScanner', () => {
        return function MockQRScanner({ onScan }: any) {
          return (
            <button 
              onClick={() => onScan('not-a-valid-url-or-id')}
              data-testid="scan-invalid"
            >
              Scan Invalid
            </button>
          );
        };
      });

      fireEvent.click(screen.getByTestId('simulate-invalid-scan'));

      await waitFor(() => {
        expect(screen.getByText(/QR code não contém um ID de loja válido/)).toBeInTheDocument();
      });

      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility Integration', () => {
    it('should maintain accessibility throughout the flow', async () => {
      render(<QRScannerContainer />);

      // Check initial accessibility
      expect(screen.getByTestId('qr-scanner-active')).toBeInTheDocument();

      // Switch to manual input
      fireEvent.click(screen.getByTestId('toggle-manual'));

      await waitFor(() => {
        const input = screen.getByTestId('manual-store-input');
        expect(input).toHaveAttribute('placeholder', 'Enter store ID');
        
        const backButton = screen.getByTestId('back-to-scanner');
        expect(backButton).toBeInTheDocument();
      });
    });

    it('should provide proper error announcements', async () => {
      render(<QRScannerContainer />);

      fireEvent.click(screen.getByTestId('simulate-error'));

      await waitFor(() => {
        const errorMessage = screen.getByText('Camera permission denied');
        expect(errorMessage).toBeInTheDocument();
        // Error should be in a container with proper styling for visibility
        expect(errorMessage.closest('div')).toHaveClass('bg-red-50');
      });
    });
  });

  describe('Performance Integration', () => {
    it('should handle rapid mode switching', async () => {
      render(<QRScannerContainer />);

      // Rapid switching between modes
      for (let i = 0; i < 5; i++) {
        fireEvent.click(screen.getByTestId('toggle-manual'));
        
        await waitFor(() => {
          expect(screen.getByTestId('manual-input-active')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('back-to-scanner'));
        
        await waitFor(() => {
          expect(screen.getByTestId('qr-scanner-active')).toBeInTheDocument();
        });
      }

      // Should still be functional
      expect(screen.getByTestId('qr-scanner-active')).toBeInTheDocument();
    });

    it('should handle multiple scan attempts', async () => {
      render(<QRScannerContainer onStoreFound={mockOnStoreFound} />);

      // Multiple scans
      fireEvent.click(screen.getByTestId('simulate-valid-scan'));
      fireEvent.click(screen.getByTestId('simulate-invalid-scan'));
      fireEvent.click(screen.getByTestId('simulate-valid-scan'));

      await waitFor(() => {
        // Should have processed valid scans
        expect(mockOnStoreFound).toHaveBeenCalledTimes(2);
        expect(mockPush).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('Edge Cases Integration', () => {
    it('should handle component unmounting during loading', async () => {
      const { unmount } = render(<QRScannerContainer />);

      // Start a scan
      fireEvent.click(screen.getByTestId('simulate-valid-scan'));

      // Unmount during loading
      unmount();

      // Should not cause errors or memory leaks
      expect(() => unmount()).not.toThrow();
    });

    it('should handle navigation failures gracefully', async () => {
      // Mock router to throw error
      mockPush.mockImplementation(() => {
        throw new Error('Navigation failed');
      });

      render(<QRScannerContainer />);

      // Should not crash on navigation failure
      expect(() => {
        fireEvent.click(screen.getByTestId('simulate-valid-scan'));
      }).not.toThrow();
    });
  });
});