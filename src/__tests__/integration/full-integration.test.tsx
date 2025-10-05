/**
 * Full integration test suite
 * Tests complete user workflows from start to finish
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { useRouter } from 'next/navigation';
import { QRScannerContainer } from '@/components/qr-scanner/QRScannerContainer';
import StorePage from '@/app/store/[id]/page';
import { SWRProvider } from '@/providers/SWRProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  createMockStore,
  createMockEquipment,
  createMockMaintenance,
  createMockSchedule,
  createMockPhoto,
  setMobileViewport,
  setDesktopViewport,
  mockCameraSuccess,
  cleanupMocks,
  waitForLoadingToFinish,
} from './setup';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useParams: jest.fn(() => ({ id: 'store-123' })),
}));

const mockPush = jest.fn();
const mockRouter = {
  push: mockPush,
  back: jest.fn(),
  forward: jest.fn(),
  refresh: jest.fn(),
  replace: jest.fn(),
};

// Mock Supabase with comprehensive test data
const mockSupabaseData = {
  stores: createMockStore(),
  equipments: [
    createMockEquipment({ id: 'eq-1', name: 'Freezer Unit 1' }),
    createMockEquipment({ id: 'eq-2', name: 'AC Unit', status: 'maintenance' }),
  ],
  maintenances: [
    createMockMaintenance({ id: 'maint-1', equipment_id: 'eq-1' }),
    createMockMaintenance({ 
      id: 'maint-2', 
      equipment_id: 'eq-2', 
      service_type: 'Repair',
      status: 'in_progress' 
    }),
  ],
  schedules: [
    createMockSchedule({ id: 'sched-1', equipment_id: 'eq-1' }),
  ],
  photos: [
    createMockPhoto({ id: 'photo-1', maintenance_id: 'maint-1' }),
  ],
};

jest.mock('@/lib/supabase/client', () => ({
  supabase: {
    from: jest.fn((table) => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({
            data: mockSupabaseData[table as keyof typeof mockSupabaseData],
            error: null,
          })),
          order: jest.fn(() => Promise.resolve({
            data: Array.isArray(mockSupabaseData[table as keyof typeof mockSupabaseData]) 
              ? mockSupabaseData[table as keyof typeof mockSupabaseData]
              : [mockSupabaseData[table as keyof typeof mockSupabaseData]],
            error: null,
          })),
        })),
        order: jest.fn(() => Promise.resolve({
          data: Array.isArray(mockSupabaseData[table as keyof typeof mockSupabaseData])
            ? mockSupabaseData[table as keyof typeof mockSupabaseData]
            : [mockSupabaseData[table as keyof typeof mockSupabaseData]],
          error: null,
        })),
      })),
    })),
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(() => Promise.resolve({
          data: { path: 'maintenance-photos/test.jpg' },
          error: null,
        })),
        getPublicUrl: jest.fn(() => ({
          data: { publicUrl: 'https://example.com/test.jpg' },
        })),
      })),
    },
  },
}));

describe('Full Integration Test Suite', () => {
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
    cleanupMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    mockCameraSuccess();
  });

  describe('Complete QR Scanning to Store View Workflow', () => {
    it('should complete full user journey from QR scan to store data viewing', async () => {
      const user = userEvent.setup();

      // Step 1: Start with QR Scanner
      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        expect(screen.getByTestId('qr-scanner')).toBeInTheDocument();
      });

      // Step 2: Simulate successful QR scan
      const scanner = screen.getByTestId('qr-scanner');
      fireEvent(scanner, new CustomEvent('qr-scan', {
        detail: { result: 'store-123' }
      }));

      // Step 3: Verify navigation to store page
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/store/store-123');
      });

      // Step 4: Render store page
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Step 5: Wait for all data to load
      await waitForLoadingToFinish();

      // Step 6: Verify all sections are displayed
      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
        expect(screen.getByText('AC Unit')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      });

      // Step 7: Test equipment interaction
      const equipmentItem = screen.getByText('Freezer Unit 1');
      await user.click(equipmentItem);

      await waitFor(() => {
        expect(screen.getByText('SN123456')).toBeInTheDocument();
      });
    });

    it('should handle complete workflow on mobile device', async () => {
      const user = userEvent.setup();
      
      // Set mobile viewport
      setMobileViewport();

      // Start QR scanning workflow
      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        const scanner = screen.getByTestId('qr-scanner');
        expect(scanner).toHaveClass('mobile-scanner');
      });

      // Simulate scan and navigation
      const scanner = screen.getByTestId('qr-scanner');
      fireEvent(scanner, new CustomEvent('qr-scan', {
        detail: { result: 'store-123' }
      }));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/store/store-123');
      });

      // Render mobile store page
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      // Verify mobile layout
      await waitFor(() => {
        expect(screen.getByTestId('store-container')).toHaveClass('mobile-layout');
        expect(screen.getByRole('tablist')).toBeInTheDocument();
      });

      // Test mobile navigation
      const maintenanceTab = screen.getByRole('tab', { name: /maintenance/i });
      await user.click(maintenanceTab);

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
      });
    });
  });

  describe('Error Recovery Workflows', () => {
    it('should recover from network errors and complete workflow', async () => {
      const user = userEvent.setup();
      let attemptCount = 0;

      // Mock initial failure then success
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => {
                  attemptCount++;
                  if (attemptCount === 1) {
                    return Promise.reject(new Error('Network Error'));
                  }
                  return Promise.resolve({
                    data: mockSupabaseData.stores,
                    error: null,
                  });
                }),
              })),
            })),
          })),
        },
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Wait for error state
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });

      // Click retry
      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      // Wait for successful load
      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      });
    });

    it('should handle camera failure and use manual input', async () => {
      const user = userEvent.setup();

      // Mock camera failure
      Object.defineProperty(navigator, 'mediaDevices', {
        writable: true,
        value: {
          getUserMedia: jest.fn(() => Promise.reject(new Error('Camera not available'))),
        },
      });

      renderWithProviders(<QRScannerContainer />);

      // Wait for fallback to manual input
      await waitFor(() => {
        expect(screen.getByText(/camera not available/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/store id/i)).toBeInTheDocument();
      });

      // Use manual input
      const input = screen.getByLabelText(/store id/i);
      await user.type(input, 'store-123');

      const submitButton = screen.getByRole('button', { name: /go to store/i });
      await user.click(submitButton);

      // Verify navigation
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/store/store-123');
      });
    });
  });

  describe('Multi-Device Responsive Workflows', () => {
    it('should adapt workflow for different screen sizes', async () => {
      const user = userEvent.setup();

      // Test desktop workflow
      setDesktopViewport();
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      await waitFor(() => {
        expect(screen.getByTestId('desktop-layout')).toBeInTheDocument();
        expect(screen.getByTestId('desktop-sidebar')).toBeInTheDocument();
      });

      // Switch to mobile during usage
      act(() => {
        setMobileViewport();
      });

      await waitFor(() => {
        expect(screen.getByTestId('store-container')).toHaveClass('mobile-layout');
      });

      // Verify functionality still works
      const equipmentTab = screen.getByRole('tab', { name: /equipment/i });
      await user.click(equipmentTab);

      await waitFor(() => {
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
      });
    });
  });

  describe('Data Interaction Workflows', () => {
    it('should handle complete maintenance photo workflow', async () => {
      const user = userEvent.setup();

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      // Navigate to maintenance section
      const maintenanceSection = screen.getByText(/maintenance history/i);
      await user.click(maintenanceSection);

      // Verify maintenance data loads
      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
      });

      // Click on maintenance item to view photos
      const maintenanceItem = screen.getByText('John Doe');
      await user.click(maintenanceItem);

      // Verify photo gallery appears
      await waitFor(() => {
        expect(screen.getByTestId('photo-gallery')).toBeInTheDocument();
      });

      // Click on photo to open modal
      const photo = screen.getByAltText('photo.jpg');
      await user.click(photo);

      // Verify modal opens
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Close modal with escape key
      await user.keyboard('{Escape}');

      // Verify modal closes
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('should handle equipment filtering and search workflow', async () => {
      const user = userEvent.setup();

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      // Verify all equipment is shown initially
      await waitFor(() => {
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
        expect(screen.getByText('AC Unit')).toBeInTheDocument();
      });

      // Use search functionality
      const searchInput = screen.getByPlaceholderText(/search equipment/i);
      await user.type(searchInput, 'Freezer');

      // Verify filtered results
      await waitFor(() => {
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
        expect(screen.queryByText('AC Unit')).not.toBeInTheDocument();
      });

      // Clear search
      await user.clear(searchInput);

      // Verify all equipment shows again
      await waitFor(() => {
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
        expect(screen.getByText('AC Unit')).toBeInTheDocument();
      });
    });
  });

  describe('Performance and Loading Workflows', () => {
    it('should handle large datasets efficiently', async () => {
      // Mock large dataset
      const largeEquipmentList = Array.from({ length: 100 }, (_, i) => 
        createMockEquipment({ 
          id: `eq-${i}`, 
          name: `Equipment ${i}`,
          serial_number: `SN${i.toString().padStart(6, '0')}` 
        })
      );

      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn((table) => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.resolve({
                  data: table === 'equipments' ? null : mockSupabaseData.stores,
                  error: null,
                })),
                order: jest.fn(() => Promise.resolve({
                  data: table === 'equipments' ? largeEquipmentList : [],
                  error: null,
                })),
              })),
              order: jest.fn(() => Promise.resolve({
                data: table === 'equipments' ? largeEquipmentList : [],
                error: null,
              })),
            })),
          })),
        },
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      // Verify virtualization is working (not all items rendered)
      await waitFor(() => {
        const equipmentItems = screen.getAllByText(/Equipment \d+/);
        expect(equipmentItems.length).toBeLessThan(100); // Should be virtualized
        expect(equipmentItems.length).toBeGreaterThan(0);
      });
    });

    it('should maintain performance during rapid interactions', async () => {
      const user = userEvent.setup();

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      // Rapid tab switching
      const tabs = ['equipment', 'maintenance', 'schedule'];
      
      for (let i = 0; i < 5; i++) {
        for (const tabName of tabs) {
          const tab = screen.getByRole('tab', { name: new RegExp(tabName, 'i') });
          await user.click(tab);
          
          // Small delay to simulate real usage
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }

      // Verify final state is correct
      await waitFor(() => {
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility Workflows', () => {
    it('should support complete keyboard navigation workflow', async () => {
      const user = userEvent.setup();

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      // Navigate through page using only keyboard
      await user.tab(); // First focusable element
      await user.tab(); // Second focusable element
      
      // Verify focus is visible
      const focusedElement = document.activeElement;
      expect(focusedElement).toBeVisible();
      expect(focusedElement).toHaveAttribute('tabindex');

      // Use arrow keys for navigation
      await user.keyboard('{ArrowDown}');
      
      // Verify focus moved
      const newFocusedElement = document.activeElement;
      expect(newFocusedElement).not.toBe(focusedElement);
    });

    it('should provide screen reader friendly content', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitForLoadingToFinish();

      // Verify ARIA labels and roles
      await waitFor(() => {
        expect(screen.getByRole('main')).toBeInTheDocument();
        expect(screen.getByRole('navigation')).toBeInTheDocument();
        
        // Verify equipment list has proper ARIA
        const equipmentList = screen.getByRole('list');
        expect(equipmentList).toHaveAttribute('aria-label');
        
        // Verify buttons have accessible names
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          expect(button).toHaveAccessibleName();
        });
      });
    });
  });
});