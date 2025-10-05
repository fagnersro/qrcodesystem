/**
 * Integration tests for responsive behavior across different screen sizes
 * Tests layout adaptation and touch interactions
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import StorePage from '@/app/store/[id]/page';
import { QRScannerContainer } from '@/components/qr-scanner/QRScannerContainer';
import { SWRProvider } from '@/providers/SWRProvider';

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

// Mock Supabase with test data
jest.mock('@/lib/supabase/client', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({
            data: {
              id: 'store-123',
              name: 'Test Store',
              address: '123 Test St'
            },
            error: null
          })),
          order: jest.fn(() => Promise.resolve({
            data: [
              { id: 'eq-1', name: 'Equipment 1', model: 'Model A', serial_number: 'SN001' },
              { id: 'eq-2', name: 'Equipment 2', model: 'Model B', serial_number: 'SN002' }
            ],
            error: null
          }))
        })),
        order: jest.fn(() => Promise.resolve({
          data: [],
          error: null
        }))
      }))
    }))
  }
}));

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

describe('Responsive Behavior Integration', () => {
  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <SWRProvider>
        {component}
      </SWRProvider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Mobile Viewport (375px)', () => {
    beforeEach(() => {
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

      // Trigger resize event
      act(() => {
        window.dispatchEvent(new Event('resize'));
      });
    });

    it('should adapt store page layout for mobile', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      });

      // Verify mobile layout classes
      const container = screen.getByTestId('store-container');
      expect(container).toHaveClass('mobile-layout');

      // Verify stacked layout instead of grid
      const contentArea = screen.getByTestId('store-content');
      expect(contentArea).toHaveClass('flex-col');
    });

    it('should show mobile navigation tabs', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        // Mobile should show tab navigation
        expect(screen.getByRole('tablist')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /equipment/i })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /maintenance/i })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /schedule/i })).toBeInTheDocument();
      });
    });

    it('should handle touch interactions on mobile', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText('Equipment 1')).toBeInTheDocument();
      });

      // Test touch interaction on equipment item
      const equipmentItem = screen.getByText('Equipment 1');
      
      // Simulate touch events
      fireEvent.touchStart(equipmentItem, {
        touches: [{ clientX: 100, clientY: 100 }]
      });
      
      fireEvent.touchEnd(equipmentItem, {
        changedTouches: [{ clientX: 100, clientY: 100 }]
      });

      // Verify touch feedback
      await waitFor(() => {
        expect(equipmentItem).toHaveClass('touch-feedback');
      });
    });

    it('should adapt QR scanner for mobile', async () => {
      renderWithProviders(<QRScannerContainer />);

      await waitFor(() => {
        const scanner = screen.getByTestId('qr-scanner');
        expect(scanner).toHaveClass('mobile-scanner');
        
        // Verify full-screen scanner on mobile
        expect(scanner).toHaveClass('fixed', 'inset-0');
      });
    });

    it('should show mobile-optimized buttons', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        // Buttons should be larger on mobile for better touch targets
        const buttons = screen.getAllByRole('button');
        buttons.forEach(button => {
          expect(button).toHaveClass('min-h-12'); // Minimum 48px height
        });
      });
    });
  });

  describe('Tablet Viewport (768px)', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      act(() => {
        window.dispatchEvent(new Event('resize'));
      });
    });

    it('should use tablet layout with sidebar', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      });

      // Verify tablet layout
      const container = screen.getByTestId('store-container');
      expect(container).toHaveClass('tablet-layout');

      // Should show sidebar navigation
      expect(screen.getByTestId('sidebar-nav')).toBeInTheDocument();
    });

    it('should adapt grid layouts for tablet', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        const equipmentGrid = screen.getByTestId('equipment-grid');
        expect(equipmentGrid).toHaveClass('grid-cols-2'); // 2 columns on tablet
      });
    });
  });

  describe('Desktop Viewport (1024px+)', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 768,
      });

      act(() => {
        window.dispatchEvent(new Event('resize'));
      });
    });

    it('should use full desktop layout', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText('Test Store')).toBeInTheDocument();
      });

      // Verify desktop layout
      const container = screen.getByTestId('store-container');
      expect(container).toHaveClass('desktop-layout');

      // Should show full sidebar and main content side by side
      expect(screen.getByTestId('desktop-sidebar')).toBeInTheDocument();
      expect(screen.getByTestId('desktop-main')).toBeInTheDocument();
    });

    it('should show desktop grid layouts', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        const equipmentGrid = screen.getByTestId('equipment-grid');
        expect(equipmentGrid).toHaveClass('grid-cols-3'); // 3 columns on desktop
      });
    });

    it('should support hover interactions on desktop', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText('Equipment 1')).toBeInTheDocument();
      });

      const equipmentItem = screen.getByText('Equipment 1');
      
      // Test hover interaction
      await user.hover(equipmentItem);
      
      await waitFor(() => {
        expect(equipmentItem).toHaveClass('hover:bg-gray-50');
      });
    });
  });

  describe('Orientation Changes', () => {
    it('should handle portrait to landscape transition', async () => {
      // Start in portrait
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
        expect(scanner).toHaveClass('portrait-mode');
      });

      // Change to landscape
      act(() => {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 667,
        });
        Object.defineProperty(window, 'innerHeight', {
          writable: true,
          configurable: true,
          value: 375,
        });
        window.dispatchEvent(new Event('resize'));
      });

      await waitFor(() => {
        const scanner = screen.getByTestId('qr-scanner');
        expect(scanner).toHaveClass('landscape-mode');
      });
    });
  });

  describe('Dynamic Viewport Changes', () => {
    it('should adapt layout when window is resized', async () => {
      // Start with desktop
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        const container = screen.getByTestId('store-container');
        expect(container).toHaveClass('desktop-layout');
      });

      // Resize to mobile
      act(() => {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 375,
        });
        window.dispatchEvent(new Event('resize'));
      });

      await waitFor(() => {
        const container = screen.getByTestId('store-container');
        expect(container).toHaveClass('mobile-layout');
      });
    });

    it('should maintain scroll position during resize', async () => {
      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      // Scroll down
      act(() => {
        window.scrollTo(0, 500);
      });

      const initialScrollY = window.scrollY;

      // Resize window
      act(() => {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 768,
        });
        window.dispatchEvent(new Event('resize'));
      });

      // Verify scroll position is maintained
      expect(window.scrollY).toBe(initialScrollY);
    });
  });

  describe('Accessibility on Different Screen Sizes', () => {
    it('should maintain keyboard navigation on all screen sizes', async () => {
      const user = userEvent.setup();
      
      // Test on mobile
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        expect(screen.getByText('Equipment 1')).toBeInTheDocument();
      });

      // Test tab navigation
      await user.tab();
      
      const focusedElement = document.activeElement;
      expect(focusedElement).toBeVisible();
      expect(focusedElement).toHaveAttribute('tabindex', '0');
    });

    it('should provide appropriate focus indicators on touch devices', async () => {
      // Mock touch device
      Object.defineProperty(window, 'ontouchstart', {
        writable: true,
        value: {},
      });

      renderWithProviders(<StorePage params={{ id: 'store-123' }} />);

      await waitFor(() => {
        const interactiveElements = screen.getAllByRole('button');
        interactiveElements.forEach(element => {
          expect(element).toHaveClass('focus-visible:ring-2');
        });
      });
    });
  });
});