/**
 * Integration tests for store page navigation and data flow
 * Tests navigation between different sections and data loading
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import StorePage from '@/app/store/[id]/page';
import { SWRProvider } from '@/providers/SWRProvider';

// Mock Next.js router and params
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useParams: jest.fn(() => ({ id: 'store-123' })),
}));

// Mock Supabase with comprehensive test data
jest.mock('@/lib/supabase/client', () => ({
  supabase: {
    from: jest.fn((table) => {
      const mockData = {
        stores: {
          data: {
            id: 'store-123',
            name: 'Test Store',
            address: '123 Test St',
            qr_code: 'store-123',
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-01T00:00:00Z'
          },
          error: null
        },
        equipments: {
          data: [
            {
              id: 'eq-1',
              store_id: 'store-123',
              name: 'Freezer Unit 1',
              model: 'FZ-2000',
              serial_number: 'SN001',
              status: 'active'
            },
            {
              id: 'eq-2',
              store_id: 'store-123',
              name: 'AC Unit',
              model: 'AC-500',
              serial_number: 'SN002',
              status: 'maintenance'
            }
          ],
          error: null
        },
        maintenances: {
          data: [
            {
              id: 'maint-1',
              equipment_id: 'eq-1',
              service_type: 'Preventive',
              technician_name: 'John Doe',
              status: 'completed',
              service_date: '2024-01-15T10:00:00Z',
              description: 'Regular maintenance check'
            }
          ],
          error: null
        },
        schedules: {
          data: [
            {
              id: 'sched-1',
              equipment_id: 'eq-1',
              service_type: 'Inspection',
              technician_assigned: 'Jane Smith',
              scheduled_date: '2024-02-01T14:00:00Z',
              status: 'scheduled',
              notes: 'Monthly inspection'
            }
          ],
          error: null
        }
      };

      return {
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() => Promise.resolve(mockData[table] || { data: null, error: null })),
            order: jest.fn(() => Promise.resolve(mockData[table] || { data: [], error: null }))
          })),
          order: jest.fn(() => Promise.resolve(mockData[table] || { data: [], error: null }))
        }))
      };
    })
  }
}));

const mockPush = jest.fn();
const mockRouter = {
  push: mockPush,
  back: jest.fn(),
  forward: jest.fn(),
  refresh: jest.fn(),
  replace: jest.fn(),
};

describe('Store Navigation Integration', () => {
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

  describe('Store Page Data Loading', () => {
    it('should load and display all store sections', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Wait for store header to load
      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      });

      // Verify equipment list loads
      await waitFor(() => {
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
        expect(screen.getByText('AC Unit')).toBeInTheDocument();
      });

      // Verify maintenance history loads
      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Preventive')).toBeInTheDocument();
      });

      // Verify schedules load
      await waitFor(() => {
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
        expect(screen.getByText('Inspection')).toBeInTheDocument();
      });
    });

    it('should handle loading states properly', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Check for loading skeletons initially
      expect(screen.getAllByTestId('loading-skeleton')).toHaveLength.greaterThan(0);

      // Wait for content to load
      await waitFor(() => {
        expect(screen.queryByTestId('loading-skeleton')).not.toBeInTheDocument();
      });
    });
  });

  describe('Section Navigation', () => {
    it('should navigate between equipment details', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Wait for equipment list to load
      await waitFor(() => {
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
      });

      // Click on equipment item
      const equipmentItem = screen.getByText('Freezer Unit 1');
      await user.click(equipmentItem);

      // Verify equipment details expand or navigate
      await waitFor(() => {
        expect(screen.getByText('SN001')).toBeInTheDocument();
      });
    });

    it('should filter maintenance history by equipment', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByText('Freezer Unit 1')).toBeInTheDocument();
      });

      // Find and click filter button
      const filterButton = screen.getByRole('button', { name: /filter/i });
      await user.click(filterButton);

      // Select equipment filter
      const equipmentFilter = screen.getByText('Freezer Unit 1');
      await user.click(equipmentFilter);

      // Verify filtered results
      await waitFor(() => {
        expect(screen.getByText('Regular maintenance check')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling Navigation', () => {
    it('should handle store not found error', async () => {
      // Mock store not found
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.resolve({
                  data: null,
                  error: { message: 'Store not found' }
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
    });

    it('should handle network errors gracefully', async () => {
      // Mock network error
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          from: jest.fn(() => ({
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(() => Promise.reject(new Error('Network error')))
              }))
            }))
          }))
        }
      }));

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText(/error loading store data/i)).toBeInTheDocument();
      });

      // Verify retry button is available
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });
  });

  describe('Responsive Navigation', () => {
    it('should adapt navigation for mobile devices', async () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        // Check for mobile navigation elements
        expect(screen.getByTestId('mobile-nav')).toBeInTheDocument();
      });
    });

    it('should show desktop layout for larger screens', async () => {
      // Mock desktop viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        // Check for desktop layout
        expect(screen.getByTestId('desktop-layout')).toBeInTheDocument();
      });
    });
  });

  describe('Data Refresh and Real-time Updates', () => {
    it('should refresh data when returning to page', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      });

      // Simulate page refresh
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Verify loading state appears
      expect(screen.getByTestId('loading-skeleton')).toBeInTheDocument();

      // Wait for refresh to complete
      await waitFor(() => {
        expect(screen.queryByTestId('loading-skeleton')).not.toBeInTheDocument();
      });
    });
  });
});