import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import QRScanner from '../QRScanner';

// Mock Webcam component
jest.mock('react-webcam', () => {
  return React.forwardRef<HTMLVideoElement, any>((props, ref) => (
    <video
      ref={ref}
      data-testid="webcam"
      className={props.className}
      {...props}
    />
  ));
});

// Mock @zxing/library
const mockDecodeFromImageData = jest.fn();
const mockReset = jest.fn();

jest.mock('@zxing/library', () => ({
  BrowserMultiFormatReader: jest.fn().mockImplementation(() => ({
    decodeFromImageData: mockDecodeFromImageData,
    reset: mockReset,
  })),
  NotFoundException: class NotFoundException extends Error {
    constructor(message?: string) {
      super(message);
      this.name = 'NotFoundException';
    }
  },
  Result: jest.fn(),
}));

// Mock navigator.mediaDevices
const mockGetUserMedia = jest.fn();
Object.defineProperty(navigator, 'mediaDevices', {
  writable: true,
  value: {
    getUserMedia: mockGetUserMedia,
  },
});

// Mock canvas context
const mockGetContext = jest.fn();
const mockGetImageData = jest.fn();
const mockGetCanvas = jest.fn();

HTMLCanvasElement.prototype.getContext = mockGetContext;

describe('QRScanner', () => {
  const mockOnScan = jest.fn();
  const mockOnError = jest.fn();
  const mockOnToggleManualInput = jest.fn();

  const defaultProps = {
    onScan: mockOnScan,
    onError: mockOnError,
    isActive: true,
    onToggleManualInput: mockOnToggleManualInput,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup canvas mock
    mockGetContext.mockReturnValue({
      getImageData: mockGetImageData,
    });
    
    mockGetCanvas.mockReturnValue({
      getContext: mockGetContext,
      width: 400,
      height: 400,
    });

    // Setup successful camera permission by default
    mockGetUserMedia.mockResolvedValue({
      getTracks: () => [{ stop: jest.fn() }],
    });
  });

  describe('Rendering', () => {
    it('should not render when not active', () => {
      render(<QRScanner {...defaultProps} isActive={false} />);
      expect(screen.queryByTestId('webcam')).not.toBeInTheDocument();
    });

    it('should show permission request initially', async () => {
      render(<QRScanner {...defaultProps} />);
      
      expect(screen.getByText('Solicitando acesso à câmera...')).toBeInTheDocument();
    });

    it('should show camera interface after permission granted', async () => {
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('webcam')).toBeInTheDocument();
      });
      
      expect(screen.getByText('Posicione o QR code')).toBeInTheDocument();
      expect(screen.getByText('Virar Câmera')).toBeInTheDocument();
      expect(screen.getByText('Inserir ID')).toBeInTheDocument();
    });

    it('should show error state when camera permission denied', async () => {
      mockGetUserMedia.mockRejectedValue(new Error('Permission denied'));
      
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText(/Acesso à câmera negado/)).toBeInTheDocument();
      });
      
      expect(screen.getByText('Tentar Novamente')).toBeInTheDocument();
      expect(screen.getByText('Inserir Manualmente')).toBeInTheDocument();
    });
  });

  describe('Camera Permission', () => {
    it('should request camera permission on mount', async () => {
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(mockGetUserMedia).toHaveBeenCalledWith({
          video: { facingMode: 'environment' }
        });
      });
    });

    it('should handle permission denial', async () => {
      const error = new Error('Permission denied');
      mockGetUserMedia.mockRejectedValue(error);
      
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith(
          'Acesso à câmera negado. Por favor, permita o acesso à câmera para escanear QR codes.'
        );
      });
    });

    it('should retry permission request when button clicked', async () => {
      mockGetUserMedia.mockRejectedValueOnce(new Error('Permission denied'));
      mockGetUserMedia.mockResolvedValueOnce({
        getTracks: () => [{ stop: jest.fn() }],
      });
      
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Tentar Novamente')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Tentar Novamente'));
      
      await waitFor(() => {
        expect(mockGetUserMedia).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('Camera Controls', () => {
    it('should toggle facing mode when button clicked', async () => {
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Virar Câmera')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Virar Câmera'));
      
      await waitFor(() => {
        expect(mockGetUserMedia).toHaveBeenCalledWith({
          video: { facingMode: 'user' }
        });
      });
    });

    it('should call onToggleManualInput when manual input button clicked', async () => {
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Inserir ID')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByText('Inserir ID'));
      
      expect(mockOnToggleManualInput).toHaveBeenCalled();
    });
  });

  describe('QR Code Scanning', () => {
    beforeEach(() => {
      // Mock webcam ref methods
      const mockWebcamRef = {
        current: {
          getCanvas: mockGetCanvas,
        },
      };
      
      // We need to mock the useRef hook to return our mock
      jest.spyOn(React, 'useRef').mockReturnValue(mockWebcamRef);
    });

    it('should scan QR code successfully', async () => {
      const mockResult = { getText: () => 'test-qr-result' };
      mockDecodeFromImageData.mockResolvedValue(mockResult);
      
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('webcam')).toBeInTheDocument();
      });
      
      // Wait for scanning to start and complete
      await waitFor(() => {
        expect(mockOnScan).toHaveBeenCalledWith('test-qr-result');
      }, { timeout: 3000 });
    });

    it('should handle scanning errors gracefully', async () => {
      const { NotFoundException } = require('@zxing/library');
      mockDecodeFromImageData.mockRejectedValue(new NotFoundException());
      
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('webcam')).toBeInTheDocument();
      });
      
      // Should not call onError for NotFoundException
      await new Promise(resolve => setTimeout(resolve, 1000));
      expect(mockOnError).not.toHaveBeenCalled();
    });

    it('should show scanning status', async () => {
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Escaneando...')).toBeInTheDocument();
      });
    });
  });

  describe('Cleanup', () => {
    it('should cleanup code reader on unmount', async () => {
      const { unmount } = render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('webcam')).toBeInTheDocument();
      });
      
      unmount();
      
      expect(mockReset).toHaveBeenCalled();
    });

    it('should stop scanning when component becomes inactive', async () => {
      const { rerender } = render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('webcam')).toBeInTheDocument();
      });
      
      rerender(<QRScanner {...defaultProps} isActive={false} />);
      
      expect(screen.queryByTestId('webcam')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', async () => {
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('webcam')).toBeInTheDocument();
      });
      
      // Check for buttons with proper labels
      expect(screen.getByRole('button', { name: /virar câmera/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /inserir id/i })).toBeInTheDocument();
    });

    it('should provide helpful instructions', async () => {
      render(<QRScanner {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText(/posicione o qr code da loja/i)).toBeInTheDocument();
      });
    });
  });
});