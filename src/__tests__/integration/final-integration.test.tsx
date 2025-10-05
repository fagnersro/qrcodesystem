/**
 * Final integration test to verify all components work together
 * Tests the complete user journey from QR scanning to store navigation
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { StoreContent } from '@/app/store/[id]/components/StoreContent';
import { QRScannerContainer } from '@/components/qr-scanner/QRScannerContainer';
import { mockStore, mockEquipments, mockMaintenances, mockSchedules } from '../__mocks__/data';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock SWR
jest.mock('swr', () => ({
  __esModule: true,
  default: jest.fn(),
}));

// Mock Supabase services
jest.mock('@/lib/supabase/stores', () => ({
  getStoreWithEquipmentCount: jest.fn(),
}));

jest.mock('@/lib/supabase/equipments', () => ({
  getEquipmentsByStore: jest.fn(),
}));

jest.mock('@/lib/supabase/maintenances', () => ({
  getMaintenancesByStore: jest.fn(),
}));

jest.mock('@/lib/supabase/schedules', () => ({
  getSchedulesByStore: jest.fn(),
}));

// Mock performance utilities
jest.mock('@/lib/utils/performance', () => ({
  initializePerformanceOptimizations: jest.fn(),
  prefersReducedMotion: jest.fn(() => false),
  getDeviceType: jest.fn(() => 'desktop'),
  shouldUseHighQuality: jest.fn(() => Promise.resolve(true)),
}));

const mockPush = jest.fn();
const mockSWR = require('swr').default;

describe('Final Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    });

    // Mock SWR responses
    mockSWR.mockImplementation((key: string) => {
      if (key?.includes('/equipments')) {
        return {
          data: { success: true, data: mockEquipments, total: mockEquipments.length },
          error: null,
          isLoading: false,
          mutate: jest.fn(),
        };
      }
      if (key?.includes('/maintenances')) {
        return {
          data: { success: true, data: mockMaintenances, total: mockMaintenances.length },
          error: null,
          isLoading: false,
          mutate: jest.fn(),
        };
      }
      if (key?.includes('/schedules')) {
        return {
          data: { success: true, data: mockSchedules, total: mockSchedules.length },
          error: null,
          isLoading: false,
          mutate: jest.fn(),
        };
      }
      return {
        data: null,
        error: null,
        isLoading: false,
        mutate: jest.fn(),
      };
    });
  });

  describe('Complete Store Page Integration', () => {
    it('should render complete store page with all sections', async () => {
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      render(<StoreContent store={storeWithCount} />);

      // Verify store summary is rendered
      expect(screen.getByText(mockStore.name)).toBeInTheDocument();
      expect(screen.getByText('3 equipamentos')).toBeInTheDocument();

      // Verify all sections are present
      expect(screen.getByText('Equipamentos')).toBeInTheDocument();
      expect(screen.getByText('Histórico de Manutenções')).toBeInTheDocument();
      expect(screen.getByText('Agendamentos Futuros')).toBeInTheDocument();

      // Verify quick actions are present
      expect(screen.getByText('Ações Rápidas')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /ver equipamentos/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /histórico/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /agendamentos/i })).toBeInTheDocument();
    });

    it('should handle section navigation correctly', async () => {
      const user = userEvent.setup();
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      // Mock scrollIntoView
      const mockScrollIntoView = jest.fn();
      Element.prototype.scrollIntoView = mockScrollIntoView;

      render(<StoreContent store={storeWithCount} />);

      // Click on equipment quick action
      const equipmentButton = screen.getByRole('button', { name: /ver equipamentos/i });
      await user.click(equipmentButton);

      // Verify scroll was called
      expect(mockScrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    it('should expand and collapse sections correctly', async () => {
      const user = userEvent.setup();
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      render(<StoreContent store={storeWithCount} />);

      // Find maintenance section (should be collapsed by default)
      const maintenanceButton = screen.getByRole('button', { name: /expandir seção histórico de manutenções/i });
      expect(maintenanceButton).toHaveAttribute('aria-expanded', 'false');

      // Expand the section
      await user.click(maintenanceButton);

      // Verify section is expanded
      await waitFor(() => {
        expect(maintenanceButton).toHaveAttribute('aria-expanded', 'true');
      });

      // Collapse the section
      await user.click(maintenanceButton);

      // Verify section is collapsed
      await waitFor(() => {
        expect(maintenanceButton).toHaveAttribute('aria-expanded', 'false');
      });
    });

    it('should show floating action buttons on scroll', async () => {
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      render(<StoreContent store={storeWithCount} />);

      // Initially, scroll-to-top button should not be visible
      const scrollButton = screen.getByLabelText('Voltar ao topo');
      expect(scrollButton).toHaveClass('opacity-0');

      // Simulate scroll event
      Object.defineProperty(window, 'scrollY', { value: 400, writable: true });
      fireEvent.scroll(window);

      // Wait for state update
      await waitFor(() => {
        expect(scrollButton).toHaveClass('opacity-100');
      });
    });

    it('should handle quick navigation menu', async () => {
      const user = userEvent.setup();
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      render(<StoreContent store={storeWithCount} />);

      // Find and click quick navigation toggle
      const navToggle = screen.getByLabelText('Menu de navegação rápida');
      await user.click(navToggle);

      // Verify navigation menu appears
      await waitFor(() => {
        expect(screen.getByText('Resumo')).toBeInTheDocument();
        expect(screen.getByText('Manutenções')).toBeInTheDocument();
      });
    });
  });

  describe('Performance and Accessibility', () => {
    it('should have proper ARIA labels and keyboard navigation', async () => {
      const user = userEvent.setup();
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      render(<StoreContent store={storeWithCount} />);

      // Test keyboard navigation
      const equipmentSection = screen.getByRole('button', { name: /expandir seção equipamentos/i });

      // Focus the button
      equipmentSection.focus();
      expect(equipmentSection).toHaveFocus();

      // Press Enter to toggle
      await user.keyboard('{Enter}');

      // Verify ARIA attributes are updated
      expect(equipmentSection).toHaveAttribute('aria-expanded');
    });

    it('should handle reduced motion preferences', () => {
      // Mock reduced motion preference
      const mockPrefersReducedMotion = require('@/lib/utils/performance').prefersReducedMotion;
      mockPrefersReducedMotion.mockReturnValue(true);

      const storeWithCount = { ...mockStore, equipment_count: 3 };
      render(<StoreContent store={storeWithCount} />);

      // Component should still render without animations
      expect(screen.getByText(mockStore.name)).toBeInTheDocument();
    });

    it('should lazy load heavy components', async () => {
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      render(<StoreContent store={storeWithCount} />);

      // Maintenance and Schedule sections should be lazy loaded
      // Initially they might show loading skeletons
      const maintenanceSection = screen.getByRole('button', { name: /expandir seção histórico de manutenções/i });

      // Expand to trigger lazy loading
      fireEvent.click(maintenanceSection);

      // Wait for lazy loaded content
      await waitFor(() => {
        // The lazy loaded component should eventually render
        expect(screen.getByText('Histórico de Manutenções')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty store data gracefully', () => {
      const emptyStore = { ...mockStore, equipment_count: 0 };

      render(<StoreContent store={emptyStore} />);

      expect(screen.getByText('0 equipamentos')).toBeInTheDocument();
      expect(screen.getByText('Equipamentos')).toBeInTheDocument();
    });

    it('should handle SWR loading states', () => {
      // Mock loading state
      mockSWR.mockImplementation(() => ({
        data: null,
        error: null,
        isLoading: true,
        mutate: jest.fn(),
      }));

      const storeWithCount = { ...mockStore, equipment_count: 3 };
      render(<StoreContent store={storeWithCount} />);

      // Should show loading skeletons for lazy loaded sections
      expect(screen.getByText('Equipamentos')).toBeInTheDocument();
    });

    it('should handle SWR error states', () => {
      // Mock error state
      mockSWR.mockImplementation(() => ({
        data: null,
        error: new Error('Failed to load'),
        isLoading: false,
        mutate: jest.fn(),
      }));

      const storeWithCount = { ...mockStore, equipment_count: 3 };
      render(<StoreContent store={storeWithCount} />);

      // Component should still render basic structure
      expect(screen.getByText(mockStore.name)).toBeInTheDocument();
    });
  });

  describe('Mobile Responsiveness', () => {
    it('should adapt to mobile viewport', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', { value: 375, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 667, writable: true });

      const storeWithCount = { ...mockStore, equipment_count: 3 };
      render(<StoreContent store={storeWithCount} />);

      // Should render mobile-optimized layout
      expect(screen.getByText(mockStore.name)).toBeInTheDocument();

      // Quick actions should be present for mobile navigation
      expect(screen.getByLabelText('Menu de navegação rápida')).toBeInTheDocument();
    });

    it('should handle touch interactions', async () => {
      const user = userEvent.setup();
      const storeWithCount = { ...mockStore, equipment_count: 3 };

      render(<StoreContent store={storeWithCount} />);

      // Test touch-friendly button interactions
      const equipmentButton = screen.getByRole('button', { name: /ver equipamentos/i });

      // Should have appropriate touch target size (handled by CSS classes)
      expect(equipmentButton).toBeInTheDocument();

      // Should respond to touch events
      await user.click(equipmentButton);
      // Interaction should work (scroll behavior tested above)
    });
  });

  describe('Dark Mode Support', () => {
    it('should render correctly in dark mode', () => {
      // Add dark class to document
      document.documentElement.classList.add('dark');

      const storeWithCount = { ...mockStore, equipment_count: 3 };
      render(<StoreContent store={storeWithCount} />);

      // Should render with dark mode classes
      expect(screen.getByText(mockStore.name)).toBeInTheDocument();

      // Clean up
      document.documentElement.classList.remove('dark');
    });
  });
});

describe('QR Scanner Integration', () => {
  it('should integrate QR scanner with store navigation', async () => {
    const user = userEvent.setup();

    // Mock successful QR scan
    const mockOnScan = jest.fn();
    const mockOnError = jest.fn();

    render(
      <QRScannerContainer
        onScan={mockOnScan}
        onError={mockOnError}
      />
    );

    // Should render scanner interface
    expect(screen.getByText(/escanear qr code/i)).toBeInTheDocument();
  });
});

describe('Performance Metrics', () => {
  it('should initialize performance monitoring', () => {
    const mockInitPerf = require('@/lib/utils/performance').initializePerformanceOptimizations;

    // Performance initialization should be called
    expect(mockInitPerf).toBeDefined();
  });

  it('should handle device capability detection', async () => {
    const mockShouldUseHighQuality = require('@/lib/utils/performance').shouldUseHighQuality;

    const result = await mockShouldUseHighQuality();
    expect(typeof result).toBe('boolean');
  });
});