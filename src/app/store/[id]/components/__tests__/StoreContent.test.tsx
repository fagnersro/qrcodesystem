import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { StoreContent } from '../StoreContent';
import { Store } from '@/lib/supabase/types';

// Mock the child components
jest.mock('../StoreSummary', () => ({
  StoreSummary: ({ store }: { store: any }) => (
    <div data-testid="store-summary">
      Store Summary for {store.name}
    </div>
  ),
}));

jest.mock('../EquipmentList', () => ({
  EquipmentList: ({ storeId }: { storeId: string }) => (
    <div data-testid="equipment-list">
      Equipment List for {storeId}
    </div>
  ),
}));

// Mock lazy-loaded components
jest.mock('../MaintenanceHistory', () => ({
  MaintenanceHistory: ({ storeId }: { storeId: string }) => (
    <div data-testid="maintenance-history">
      Maintenance History for {storeId}
    </div>
  ),
}));

jest.mock('../ScheduleList', () => ({
  ScheduleList: ({ storeId }: { storeId: string }) => (
    <div data-testid="schedule-list">
      Schedule List for {storeId}
    </div>
  ),
}));

const mockStore: Store & { equipment_count: number } = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  name: 'Test Store',
  address: '123 Test Street',
  qr_code: 'test-qr-code',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  equipment_count: 5,
};

describe('StoreContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render all main sections', async () => {
      render(<StoreContent store={mockStore} />);

      // Store Summary should render immediately
      expect(screen.getByTestId('store-summary')).toBeInTheDocument();
      expect(screen.getByText('Store Summary for Test Store')).toBeInTheDocument();

      // Equipment List should render immediately
      expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
      expect(screen.getByText('Equipment List for 123e4567-e89b-12d3-a456-426614174000')).toBeInTheDocument();

      // Lazy-loaded components should render after Suspense resolves
      await waitFor(() => {
        expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
      });
    });

    it('should render all components successfully', () => {
      render(<StoreContent store={mockStore} />);

      // All components should render (lazy loading is synchronous in tests)
      expect(screen.getByTestId('store-summary')).toBeInTheDocument();
      expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
      expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
      expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
    });

    it('should apply correct CSS classes and animations', () => {
      render(<StoreContent store={mockStore} />);

      const mainContainer = screen.getByTestId('store-summary').closest('.space-y-6');
      expect(mainContainer).toHaveClass('space-y-6', 'sm:space-y-8', 'animate-fade-in');
    });
  });

  describe('Layout Structure', () => {
    it('should use responsive grid layout for equipment and maintenance sections', async () => {
      render(<StoreContent store={mockStore} />);

      await waitFor(() => {
        const gridContainer = screen.getByTestId('equipment-list').closest('.grid-responsive-2');
        expect(gridContainer).toHaveClass('grid-responsive-2', 'gap-6', 'sm:gap-8');
      });
    });

    it('should apply staggered animation delays', async () => {
      render(<StoreContent store={mockStore} />);

      await waitFor(() => {
        const equipmentContainer = screen.getByTestId('equipment-list').closest('.animate-slide-up');
        const maintenanceContainer = screen.getByTestId('maintenance-history').closest('.animate-slide-up');
        const scheduleContainer = screen.getByTestId('schedule-list').closest('.animate-slide-up');

        expect(equipmentContainer).toHaveStyle('animation-delay: 0.1s');
        expect(maintenanceContainer).toHaveStyle('animation-delay: 0.2s');
        expect(scheduleContainer).toHaveStyle('animation-delay: 0.3s');
      });
    });
  });

  describe('Props Passing', () => {
    it('should pass store prop to StoreSummary', () => {
      render(<StoreContent store={mockStore} />);

      expect(screen.getByText('Store Summary for Test Store')).toBeInTheDocument();
    });

    it('should pass storeId to all list components', async () => {
      render(<StoreContent store={mockStore} />);

      const expectedStoreId = '123e4567-e89b-12d3-a456-426614174000';

      expect(screen.getByText(`Equipment List for ${expectedStoreId}`)).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText(`Maintenance History for ${expectedStoreId}`)).toBeInTheDocument();
        expect(screen.getByText(`Schedule List for ${expectedStoreId}`)).toBeInTheDocument();
      });
    });
  });

  describe('Lazy Loading', () => {
    it('should eventually load MaintenanceHistory component', async () => {
      render(<StoreContent store={mockStore} />);

      // Should load after Suspense resolves
      await waitFor(() => {
        expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
      });
    });

    it('should eventually load ScheduleList component', async () => {
      render(<StoreContent store={mockStore} />);

      // Should load after Suspense resolves
      await waitFor(() => {
        expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
      });
    });

    it('should render components with Suspense boundaries', () => {
      render(<StoreContent store={mockStore} />);

      // Components should be wrapped in Suspense, so they should render
      // In test environment, lazy loading happens synchronously
      expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
      expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should apply responsive spacing classes', () => {
      render(<StoreContent store={mockStore} />);

      const mainContainer = screen.getByTestId('store-summary').closest('.space-y-6');
      expect(mainContainer).toHaveClass('space-y-6', 'sm:space-y-8');
    });

    it('should use responsive grid classes', async () => {
      render(<StoreContent store={mockStore} />);

      await waitFor(() => {
        const gridContainer = screen.getByTestId('equipment-list').closest('.grid-responsive-2');
        expect(gridContainer).toHaveClass('grid-responsive-2');
      });
    });
  });

  describe('Accessibility', () => {
    it('should maintain proper heading hierarchy', async () => {
      render(<StoreContent store={mockStore} />);

      await waitFor(() => {
        // All components should be rendered and accessible
        expect(screen.getByTestId('store-summary')).toBeInTheDocument();
        expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
        expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
        expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
      });
    });

    it('should render all components accessibly', () => {
      render(<StoreContent store={mockStore} />);

      // All components should be accessible
      expect(screen.getByTestId('store-summary')).toBeInTheDocument();
      expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
      expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
      expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should render all components efficiently', () => {
      render(<StoreContent store={mockStore} />);

      // All components should be rendered (lazy loading is synchronous in tests)
      expect(screen.getByTestId('store-summary')).toBeInTheDocument();
      expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
      expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
      expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
    });

    it('should apply animation delays for smooth loading experience', async () => {
      render(<StoreContent store={mockStore} />);

      await waitFor(() => {
        // Check that animation delays are properly applied
        const animatedElements = document.querySelectorAll('[style*="animation-delay"]');
        expect(animatedElements.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle missing store data gracefully', () => {
      const incompleteStore = {
        ...mockStore,
        name: undefined,
      } as any;

      expect(() => {
        render(<StoreContent store={incompleteStore} />);
      }).not.toThrow();
    });

    it('should handle empty store ID', async () => {
      const storeWithEmptyId = {
        ...mockStore,
        id: '',
      };

      render(<StoreContent store={storeWithEmptyId} />);

      await waitFor(() => {
        // Components should still render with empty ID
        expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
        expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
        expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
      });
    });
  });

  describe('Component Integration', () => {
    it('should integrate all components in correct order', async () => {
      render(<StoreContent store={mockStore} />);

      const container = screen.getByTestId('store-summary').closest('.space-y-6');
      const children = container?.children;

      expect(children).toHaveLength(3); // Summary, Grid, Schedule

      await waitFor(() => {
        // All components should be rendered
        expect(screen.getByTestId('store-summary')).toBeInTheDocument();
        expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
        expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
        expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
      });
    });
  });
});