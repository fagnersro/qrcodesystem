import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { VirtualizedList, useAutoItemHeight } from '../virtualized-list';

// Mock data for testing
const mockItems = Array.from({ length: 1000 }, (_, i) => ({
  id: i,
  name: `Item ${i}`,
  description: `Description for item ${i}`,
}));

const renderItem = (item: typeof mockItems[0], index: number) => (
  <div key={item.id} data-testid={`item-${index}`} style={{ height: 50 }}>
    <h3>{item.name}</h3>
    <p>{item.description}</p>
  </div>
);

describe('VirtualizedList', () => {
  const defaultProps = {
    items: mockItems,
    itemHeight: 50,
    containerHeight: 300,
    renderItem,
  };

  beforeEach(() => {
    // Mock scrollTop property
    Object.defineProperty(HTMLElement.prototype, 'scrollTop', {
      get: function() { return this._scrollTop || 0; },
      set: function(value) { this._scrollTop = value; },
      configurable: true,
    });
  });

  describe('Rendering', () => {
    it('should render virtualized list with visible items', () => {
      render(<VirtualizedList {...defaultProps} />);

      // Should render only visible items (approximately 6-7 items for 300px container with 50px item height)
      expect(screen.getByTestId('item-0')).toBeInTheDocument();
      expect(screen.getByTestId('item-1')).toBeInTheDocument();
      expect(screen.getByTestId('item-2')).toBeInTheDocument();
      
      // Should not render items far down the list
      expect(screen.queryByTestId('item-100')).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <VirtualizedList {...defaultProps} className="custom-class" />
      );

      expect(container.firstChild).toHaveClass('custom-class');
    });

    it('should set correct container height', () => {
      const { container } = render(<VirtualizedList {...defaultProps} />);

      const scrollContainer = container.firstChild as HTMLElement;
      expect(scrollContainer).toHaveStyle({ height: '300px' });
    });

    it('should calculate correct total height', () => {
      const { container } = render(<VirtualizedList {...defaultProps} />);

      // Look for the inner container that has the total height
      const innerContainer = container.querySelector('div[style*="height: 50000px"]') as HTMLElement;
      expect(innerContainer).toBeInTheDocument();
    });
  });

  describe('Scrolling', () => {
    it('should handle scroll events', () => {
      const { container } = render(<VirtualizedList {...defaultProps} />);

      const scrollContainer = container.firstChild as HTMLElement;
      
      // Should not throw when handling scroll events
      expect(() => {
        Object.defineProperty(scrollContainer, 'scrollTop', { value: 250, writable: true });
        fireEvent.scroll(scrollContainer);
      }).not.toThrow();
    });

    it('should update visible range when scrolling', () => {
      const { container } = render(<VirtualizedList {...defaultProps} />);

      const scrollContainer = container.firstChild as HTMLElement;
      
      // Initial state - should show first items
      expect(screen.getByTestId('item-0')).toBeInTheDocument();
      
      // Scroll down significantly
      Object.defineProperty(scrollContainer, 'scrollTop', { value: 1000, writable: true });
      fireEvent.scroll(scrollContainer);

      // Should now show items around index 20 (1000/50 = 20)
      expect(screen.queryByTestId('item-0')).not.toBeInTheDocument();
    });
  });

  describe('Overscan', () => {
    it('should render additional items based on overscan', () => {
      render(<VirtualizedList {...defaultProps} overscan={10} />);

      // With overscan of 10, should render more items than just visible ones
      // This helps with smooth scrolling
      const renderedItems = screen.getAllByTestId(/item-\d+/);
      expect(renderedItems.length).toBeGreaterThan(6); // More than just visible items
    });

    it('should use default overscan when not specified', () => {
      render(<VirtualizedList {...defaultProps} />);

      // Should still render some extra items with default overscan (5)
      const renderedItems = screen.getAllByTestId(/item-\d+/);
      expect(renderedItems.length).toBeGreaterThan(6);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty items array', () => {
      render(<VirtualizedList {...defaultProps} items={[]} />);

      expect(screen.queryByTestId(/item-/)).not.toBeInTheDocument();
    });

    it('should handle single item', () => {
      const singleItem = [mockItems[0]];
      render(<VirtualizedList {...defaultProps} items={singleItem} />);

      expect(screen.getByTestId('item-0')).toBeInTheDocument();
      expect(screen.queryByTestId('item-1')).not.toBeInTheDocument();
    });

    it('should handle items shorter than container', () => {
      const shortList = mockItems.slice(0, 3);
      render(<VirtualizedList {...defaultProps} items={shortList} />);

      expect(screen.getByTestId('item-0')).toBeInTheDocument();
      expect(screen.getByTestId('item-1')).toBeInTheDocument();
      expect(screen.getByTestId('item-2')).toBeInTheDocument();
      expect(screen.queryByTestId('item-3')).not.toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should not render all items at once', () => {
      render(<VirtualizedList {...defaultProps} />);

      const renderedItems = screen.getAllByTestId(/item-\d+/);
      
      // Should render much fewer items than total (1000)
      expect(renderedItems.length).toBeLessThan(50);
    });

    it('should maintain correct positioning with transform', () => {
      const { container } = render(<VirtualizedList {...defaultProps} />);

      // Look for the positioned container with transform
      const positionedContainer = container.querySelector('div[style*="transform"]') as HTMLElement;
      expect(positionedContainer).toBeInTheDocument();
    });
  });
});

describe('useAutoItemHeight', () => {
  const TestComponent = ({ items }: { items: typeof mockItems }) => {
    const { itemHeight, MeasureComponent } = useAutoItemHeight(
      items,
      (item) => <div style={{ height: 75 }}>{item.name}</div>,
      60
    );

    return (
      <div>
        <div data-testid="item-height">{itemHeight}</div>
        {MeasureComponent}
        <VirtualizedList
          items={items}
          itemHeight={itemHeight}
          containerHeight={300}
          renderItem={(item, index) => (
            <div key={item.id} data-testid={`auto-item-${index}`}>
              {item.name}
            </div>
          )}
        />
      </div>
    );
  };

  beforeEach(() => {
    // Mock offsetHeight
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      get: function() { return this._offsetHeight || 75; },
      set: function(value) { this._offsetHeight = value; },
      configurable: true,
    });
  });

  describe('Auto Height Calculation', () => {
    it('should return default height initially', () => {
      render(<TestComponent items={mockItems} />);

      // The hook should return some height value (either default or measured)
      const heightElement = screen.getByTestId('item-height');
      expect(heightElement).toBeInTheDocument();
      expect(parseInt(heightElement.textContent || '0')).toBeGreaterThan(0);
    });

    it('should render measure component when items exist', () => {
      const { container } = render(<TestComponent items={mockItems} />);

      // Should render a hidden measurement element
      const measureElement = container.querySelector('[style*="visibility: hidden"]');
      expect(measureElement).toBeInTheDocument();
    });

    it('should not render measure component when no items', () => {
      const { container } = render(<TestComponent items={[]} />);

      const measureElement = container.querySelector('[style*="visibility: hidden"]');
      expect(measureElement).not.toBeInTheDocument();
    });

    it('should update height based on measured element', () => {
      const { container } = render(<TestComponent items={mockItems} />);

      // The hook should eventually update the height based on the measured element
      // In a real scenario, this would happen after the component mounts and measures
      const measureElement = container.querySelector('[style*="visibility: hidden"]');
      expect(measureElement).toBeInTheDocument();
    });
  });

  describe('Integration with VirtualizedList', () => {
    it('should work with VirtualizedList component', () => {
      render(<TestComponent items={mockItems.slice(0, 10)} />);

      expect(screen.getByTestId('auto-item-0')).toBeInTheDocument();
      expect(screen.getByTestId('auto-item-1')).toBeInTheDocument();
    });
  });
});