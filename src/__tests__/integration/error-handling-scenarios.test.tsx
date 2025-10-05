/**
 * Integration tests for error handling scenarios
 * Tests comprehensive error recovery and user feedback
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import StorePage from '@/app/store/[id]/page';
import { QRScannerContainer } from '@/components/qr-scanner/QRScannerContainer';
import { MaintenancePhotoManager } from '@/app/store/[id]/components/MaintenancePhotoManager';
import { SWRProvider } from '@/providers/SWRProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    replace: jest.fn(),
  })),
  useParams: jest.fn(() => ({ id: 'store-123' })),
}));

// Mock console.error to avoid noise in tests
const originalConsoleError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
});

describe('Error Handling Scenarios Integration', () => {
  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <SWRProvider>
        <ErrorBoundary>
          {component}
        </ErrorBoundary>
      </SWRProvider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Network Error Scenarios', () => {
    it('should handle complete network failure', async () => {
      // Mock network failure
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.reject(new Error('Network Error')))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Verify error state is displayed
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });

      // Verify retry functionality
      const retryButton = screen.getByRole('button', { name: /retry/i });
      expect(retryButton).toBeInTheDocument();
    });

    it('should handle intermittent connectivity issues', async () => {
      let callCount = 0;
      
      // Mock intermittent failure
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => {
                  callCount++;
                  if (callCount === 1) {
                    return Promise.reject(new Error('Timeout'));
                  }
                  return Promise.resolve({
                    data: { id: 'store-123', name: 'Test Store' },
                    error: null
                  });
                })
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // First attempt should fail
      await waitFor(() => {
        expect(screen.getByText(/timeout/i)).toBeInTheDocument();
      });

      // Retry should succeed
      const retryButton = screen.getByRole('button', { name: /retry/i });
      await userEvent.click(retryButton);

      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      });
    });

    it('should handle slow network with timeout', async () => {
      // Mock slow response
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => new Promise((resolve) => {
                  setTimeout(() => {
                    resolve({
                      data: { id: 'store-123', name: 'Test Store' },
                      error: null
                    });
                  }, 10000); // 10 second delay
                }))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Should show loading state
      expect(screen.getByTestId('loading-skeleton')).toBeInTheDocument();

      // Should show timeout message after delay
      await waitFor(() => {
        expect(screen.getByText(/taking longer than expected/i)).toBeInTheDocument();
      }, { timeout: 6000 });
    });
  });

  describe('Authentication and Authorization Errors', () => {
    it('should handle authentication failure', async () => {
      // Mock auth error
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.resolve({
                  data: null,
                  error: { message: 'Authentication required', code: 'PGRST301' }
                }))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText(/authentication required/i)).toBeInTheDocument();
      });

      // Should show login button
      expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
    });

    it('should handle insufficient permissions', async () => {
      // Mock permission error
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.resolve({
                  data: null,
                  error: { message: 'Insufficient permissions', code: 'PGRST116' }
                }))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText(/insufficient permissions/i)).toBeInTheDocument();
      });

      // Should show contact admin message
      expect(screen.getByText(/contact administrator/i)).toBeInTheDocument();
    });
  });

  describe('Data Validation Errors', () => {
    it('should handle malformed data responses', async () => {
      // Mock malformed data
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.resolve({
                  data: { invalid: 'data structure' }, // Missing required fields
                  error: null
                }))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText(/invalid data format/i)).toBeInTheDocument();
      });
    });

    it('should handle empty or null responses', async () => {
      // Mock null response
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.resolve({
                  data: null,
                  error: null
                }))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'nonexistent-store' }} />);

      await waitFor(() => {
        expect(screen.getByText(/store not found/i)).toBeInTheDocument();
      });

      // Should show navigation back option
      expect(screen.getByRole('button', { name: /go back/i })).toBeInTheDocument();
    });
  });

  describe('QR Scanner Error Scenarios', () => {
    it('should handle camera access denied', async () => {
      // Mock camera permission denied
      Object.defineProperty(navigator, 'mediaDevices', {
        writable: true,
        value: {
          getUserMedia: jest.fn(() => Promise.reject(new Error('Permission denied')))
        }
      });

      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        expect(screen.getByText(/camera permission denied/i)).toBeInTheDocument();
      });

      // Should show manual input fallback
      expect(screen.getByText(/enter store id manually/i)).toBeInTheDocument();
    });

    it('should handle camera hardware failure', async () => {
      // Mock camera hardware error
      Object.defineProperty(navigator, 'mediaDevices', {
        writable: true,
        value: {
          getUserMedia: jest.fn(() => Promise.reject(new Error('Camera not available')))
        }
      });

      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        expect(screen.getByText(/camera not available/i)).toBeInTheDocument();
      });

      // Should provide troubleshooting tips
      expect(screen.getByText(/check camera connection/i)).toBeInTheDocument();
    });

    it('should handle invalid QR code formats', async () => {
      renderWithProviders(<QRScannerContainer />);

      const scanner = screen.getByTestId('qr-scanner');
      
      // Simulate invalid QR code
      fireEvent(scanner, new CustomEvent('qr-scan', {
        detail: { result: 'not-a-valid-store-id' }
      }));

      await waitFor(() => {
        expect(screen.getByText(/invalid qr code format/i)).toBeInTheDocument();
      });

      // Should allow retry
      expect(screen.getByRole('button', { name: /scan again/i })).toBeInTheDocument();
    });
  });

  describe('File Upload Error Scenarios', () => {
    it('should handle file size limit exceeded', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(
        <MaintenancePhotoManager maintenanceId="maint-1" />
      );

      // Create oversized file (mock 50MB)
      const oversizedFile = new File(['x'.repeat(50000000)], 'huge-image.jpg', {
        type: 'image/jpeg'
      });

      const fileInput = screen.getByLabelText(/upload photo/i);
      await user.upload(fileInput, oversizedFile);

      await waitFor(() => {
        expect(screen.getByText(/file size too large/i)).toBeInTheDocument();
      });

      // Should show size limit information
      expect(screen.getByText(/maximum 10mb/i)).toBeInTheDocument();
    });

    it('should handle unsupported file types', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(
        <MaintenancePhotoManager maintenanceId="maint-1" />
      );

      // Create unsupported file type
      const unsupportedFile = new File(['content'], 'document.pdf', {
        type: 'application/pdf'
      });

      const fileInput = screen.getByLabelText(/upload photo/i);
      await user.upload(fileInput, unsupportedFile);

      await waitFor(() => {
        expect(screen.getByText(/unsupported file type/i)).toBeInTheDocument();
      });

      // Should show supported formats
      expect(screen.getByText(/jpg, png, gif supported/i)).toBeInTheDocument();
    });

    it('should handle storage quota exceeded', async () => {
      const user = userEvent.setup();
      
      // Mock storage quota error
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          storage: {
            from: jest.fn(() => ({
              upload: jest.fn(() => Promise.resolve({
                data: null,
                error: { message: 'Storage quota exceeded' }
              }))
            }))
          }
        }
      }));

      renderWithProviders(
        <MaintenancePhotoManager maintenanceId="maint-1" />
      );

      const file = new File(['content'], 'image.jpg', { type: 'image/jpeg' });
      const fileInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText(/storage quota exceeded/i)).toBeInTheDocument();
      });

      // Should show contact admin message
      expect(screen.getByText(/contact administrator/i)).toBeInTheDocument();
    });
  });

  describe('Component Error Boundaries', () => {
    it('should catch and display component errors', async () => {
      // Create a component that throws an error
      const ErrorComponent = () => {
        throw new Error('Component crashed');
      };

      renderWithProviders(<ErrorComponent />);

      await waitFor(() => {
        expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
      });

      // Should show error details in development
      expect(screen.getByText(/component crashed/i)).toBeInTheDocument();

      // Should provide recovery options
      expect(screen.getByRole('button', { name: /reload page/i })).toBeInTheDocument();
    });

    it('should handle async component errors', async () => {
      const AsyncErrorComponent = () => {
        React.useEffect(() => {
          setTimeout(() => {
            throw new Error('Async error');
          }, 100);
        }, []);
        
        return <div>Loading...</div>;
      };

      renderWithProviders(<AsyncErrorComponent />);

      await waitFor(() => {
        expect(screen.getByText(/unexpected error occurred/i)).toBeInTheDocument();
      });
    });
  });

  describe('Recovery and Retry Mechanisms', () => {
    it('should implement exponential backoff for retries', async () => {
      const user = userEvent.setup();
      let attemptCount = 0;
      
      // Mock failing then succeeding
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => {
                  attemptCount++;
                  if (attemptCount < 3) {
                    return Promise.reject(new Error('Temporary failure'));
                  }
                  return Promise.resolve({
                    data: { id: 'store-123', name: 'Test Store' },
                    error: null
                  });
                })
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // First failure
      await waitFor(() => {
        expect(screen.getByText(/temporary failure/i)).toBeInTheDocument();
      });

      // Auto-retry should happen
      await waitFor(() => {
        expect(screen.getByText(/retrying/i)).toBeInTheDocument();
      });

      // Eventually succeed
      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      }, { timeout: 10000 });
    });

    it('should provide manual recovery options', async () => {
      const user = userEvent.setup();
      
      // Mock persistent failure
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.reject(new Error('Persistent error')))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText(/persistent error/i)).toBeInTheDocument();
      });

      // Should show multiple recovery options
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /refresh page/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /go back/i })).toBeInTheDocument();
    });
  });

  describe('User Feedback and Notifications', () => {
    it('should show appropriate error messages for different error types', async () => {
      const errorScenarios = [
        { error: 'NETWORK_ERROR', message: /check your internet connection/i },
        { error: 'AUTH_ERROR', message: /please log in again/i },
        { error: 'PERMISSION_ERROR', message: /you don\'t have permission/i },
        { error: 'NOT_FOUND', message: /requested item was not found/i },
        { error: 'SERVER_ERROR', message: /server is temporarily unavailable/i }
      ];

      for (const scenario of errorScenarios) {
        jest.doMock('@/lib/supabase/client', () => ({
          supabase: {
            from: jest.fn(() => ({
              select: jest.fn(() => ({
                eq: jest.fn(() => ({
                  single: jest.fn(() => Promise.reject(new Error(scenario.error)))
                }))
              }))
            }))
          }
        }));

        renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

        await waitFor(() => {
          expect(screen.getByText(scenario.message)).toBeInTheDocument();
        });

        // Clean up for next iteration
        jest.clearAllMocks();
      }
    });

    it('should provide contextual help for error resolution', async () => {
      // Mock network error
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.reject(new Error('NETWORK_ERROR')))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText(/check your internet connection/i)).toBeInTheDocument();
      });

      // Should show help button
      const helpButton = screen.getByRole('button', { name: /help/i });
      await userEvent.click(helpButton);

      // Should show troubleshooting steps
      await waitFor(() => {
        expect(screen.getByText(/troubleshooting steps/i)).toBeInTheDocument();
      });
    });
  });
});