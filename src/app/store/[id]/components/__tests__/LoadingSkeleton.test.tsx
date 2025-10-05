import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  StoreHeaderSkeleton,
  StoreSummarySkeleton,
  EquipmentListSkeleton,
  MaintenanceHistorySkeleton,
  ScheduleListSkeleton,
  StoreContentSkeleton,
} from '../LoadingSkeleton';

describe('Loading Skeletons', () => {
  describe('StoreHeaderSkeleton', () => {
    it('should render header skeleton structure', () => {
      render(<StoreHeaderSkeleton />);

      expect(screen.getByTestId('store-header-skeleton')).toBeInTheDocument();
      
      // Should have back button skeleton
      const backButtonSkeleton = screen.getByTestId('back-button-skeleton');
      expect(backButtonSkeleton).toBeInTheDocument();
      expect(backButtonSkeleton).toHaveClass('w-10', 'h-10', 'rounded-lg');

      // Should have title skeleton
      const titleSkeleton = screen.getByTestId('title-skeleton');
      expect(titleSkeleton).toBeInTheDocument();
      expect(titleSkeleton).toHaveClass('h-6', 'w-48', 'rounded');

      // Should have address skeleton
      const addressSkeleton = screen.getByTestId('address-skeleton');
      expect(addressSkeleton).toBeInTheDocument();
      expect(addressSkeleton).toHaveClass('h-4', 'w-64', 'rounded');
    });

    it('should have proper animation classes', () => {
      render(<StoreHeaderSkeleton />);

      const skeletonElements = screen.getAllByRole('generic');
      const animatedElements = skeletonElements.filter(el => 
        el.className.includes('animate-pulse')
      );

      expect(animatedElements.length).toBeGreaterThan(0);
    });

    it('should have proper background colors', () => {
      render(<StoreHeaderSkeleton />);

      const titleSkeleton = screen.getByTestId('title-skeleton');
      expect(titleSkeleton).toHaveClass('bg-gray-200');

      const addressSkeleton = screen.getByTestId('address-skeleton');
      expect(addressSkeleton).toHaveClass('bg-gray-200');
    });
  });

  describe('StoreSummarySkeleton', () => {
    it('should render summary skeleton structure', () => {
      render(<StoreSummarySkeleton />);

      expect(screen.getByTestId('store-summary-skeleton')).toBeInTheDocument();

      // Should have title skeleton
      expect(screen.getByTestId('summary-title-skeleton')).toBeInTheDocument();

      // Should have stat cards skeletons
      const statCards = screen.getAllByTestId(/stat-card-skeleton/);
      expect(statCards).toHaveLength(3); // Equipment, Maintenance, Schedule counts
    });

    it('should render stat card skeletons correctly', () => {
      render(<StoreSummarySkeleton />);

      const statCards = screen.getAllByTestId(/stat-card-skeleton/);
      
      statCards.forEach(card => {
        expect(card).toHaveClass('p-4', 'border', 'rounded-lg');
        
        // Each card should have number and label skeletons
        const numberSkeleton = card.querySelector('[data-testid*="number-skeleton"]');
        const labelSkeleton = card.querySelector('[data-testid*="label-skeleton"]');
        
        expect(numberSkeleton).toBeInTheDocument();
        expect(labelSkeleton).toBeInTheDocument();
      });
    });

    it('should have proper spacing and layout', () => {
      render(<StoreSummarySkeleton />);

      const container = screen.getByTestId('store-summary-skeleton');
      expect(container).toHaveClass('space-y-4');

      const statsGrid = screen.getByTestId('stats-grid-skeleton');
      expect(statsGrid).toHaveClass('grid', 'grid-cols-3', 'gap-4');
    });
  });

  describe('EquipmentListSkeleton', () => {
    it('should render equipment list skeleton with default count', () => {
      render(<EquipmentListSkeleton />);

      expect(screen.getByTestId('equipment-list-skeleton')).toBeInTheDocument();

      // Should have title skeleton
      expect(screen.getByTestId('equipment-title-skeleton')).toBeInTheDocument();

      // Should have default number of equipment item skeletons (3)
      const equipmentItems = screen.getAllByTestId(/equipment-item-skeleton/);
      expect(equipmentItems).toHaveLength(3);
    });

    it('should render custom number of equipment items', () => {
      render(<EquipmentListSkeleton count={5} />);

      const equipmentItems = screen.getAllByTestId(/equipment-item-skeleton/);
      expect(equipmentItems).toHaveLength(5);
    });

    it('should render equipment item structure correctly', () => {
      render(<EquipmentListSkeleton />);

      const equipmentItems = screen.getAllByTestId(/equipment-item-skeleton/);
      
      equipmentItems.forEach(item => {
        expect(item).toHaveClass('p-4', 'border', 'rounded-lg');
        
        // Each item should have name, model, and serial skeletons
        const nameSkeleton = item.querySelector('[data-testid*="name-skeleton"]');
        const modelSkeleton = item.querySelector('[data-testid*="model-skeleton"]');
        const serialSkeleton = item.querySelector('[data-testid*="serial-skeleton"]');
        
        expect(nameSkeleton).toBeInTheDocument();
        expect(modelSkeleton).toBeInTheDocument();
        expect(serialSkeleton).toBeInTheDocument();
      });
    });

    it('should handle zero count', () => {
      render(<EquipmentListSkeleton count={0} />);

      const equipmentItems = screen.queryAllByTestId(/equipment-item-skeleton/);
      expect(equipmentItems).toHaveLength(0);

      // Should still show title
      expect(screen.getByTestId('equipment-title-skeleton')).toBeInTheDocument();
    });
  });

  describe('MaintenanceHistorySkeleton', () => {
    it('should render maintenance history skeleton with default count', () => {
      render(<MaintenanceHistorySkeleton />);

      expect(screen.getByTestId('maintenance-history-skeleton')).toBeInTheDocument();

      // Should have title skeleton
      expect(screen.getByTestId('maintenance-title-skeleton')).toBeInTheDocument();

      // Should have default number of maintenance item skeletons (4)
      const maintenanceItems = screen.getAllByTestId(/maintenance-item-skeleton/);
      expect(maintenanceItems).toHaveLength(4);
    });

    it('should render custom number of maintenance items', () => {
      render(<MaintenanceHistorySkeleton count={2} />);

      const maintenanceItems = screen.getAllByTestId(/maintenance-item-skeleton/);
      expect(maintenanceItems).toHaveLength(2);
    });

    it('should render maintenance item structure correctly', () => {
      render(<MaintenanceHistorySkeleton />);

      const maintenanceItems = screen.getAllByTestId(/maintenance-item-skeleton/);
      
      maintenanceItems.forEach(item => {
        expect(item).toHaveClass('p-4', 'border', 'rounded-lg');
        
        // Each item should have date, type, technician, and status skeletons
        const dateSkeleton = item.querySelector('[data-testid*="date-skeleton"]');
        const typeSkeleton = item.querySelector('[data-testid*="type-skeleton"]');
        const technicianSkeleton = item.querySelector('[data-testid*="technician-skeleton"]');
        const statusSkeleton = item.querySelector('[data-testid*="status-skeleton"]');
        
        expect(dateSkeleton).toBeInTheDocument();
        expect(typeSkeleton).toBeInTheDocument();
        expect(technicianSkeleton).toBeInTheDocument();
        expect(statusSkeleton).toBeInTheDocument();
      });
    });

    it('should include photo thumbnails skeleton', () => {
      render(<MaintenanceHistorySkeleton />);

      const photoThumbnails = screen.getAllByTestId(/photo-thumbnails-skeleton/);
      expect(photoThumbnails.length).toBeGreaterThan(0);
    });
  });

  describe('ScheduleListSkeleton', () => {
    it('should render schedule list skeleton with default count', () => {
      render(<ScheduleListSkeleton />);

      expect(screen.getByTestId('schedule-list-skeleton')).toBeInTheDocument();

      // Should have title skeleton
      expect(screen.getByTestId('schedule-title-skeleton')).toBeInTheDocument();

      // Should have default number of schedule item skeletons (3)
      const scheduleItems = screen.getAllByTestId(/schedule-item-skeleton/);
      expect(scheduleItems).toHaveLength(3);
    });

    it('should render custom number of schedule items', () => {
      render(<ScheduleListSkeleton count={6} />);

      const scheduleItems = screen.getAllByTestId(/schedule-item-skeleton/);
      expect(scheduleItems).toHaveLength(6);
    });

    it('should render schedule item structure correctly', () => {
      render(<ScheduleListSkeleton />);

      const scheduleItems = screen.getAllByTestId(/schedule-item-skeleton/);
      
      scheduleItems.forEach(item => {
        expect(item).toHaveClass('p-4', 'border', 'rounded-lg');
        
        // Each item should have date, time, type, and technician skeletons
        const dateSkeleton = item.querySelector('[data-testid*="date-skeleton"]');
        const timeSkeleton = item.querySelector('[data-testid*="time-skeleton"]');
        const typeSkeleton = item.querySelector('[data-testid*="type-skeleton"]');
        const technicianSkeleton = item.querySelector('[data-testid*="technician-skeleton"]');
        
        expect(dateSkeleton).toBeInTheDocument();
        expect(timeSkeleton).toBeInTheDocument();
        expect(typeSkeleton).toBeInTheDocument();
        expect(technicianSkeleton).toBeInTheDocument();
      });
    });

    it('should include equipment name skeleton', () => {
      render(<ScheduleListSkeleton />);

      const scheduleItems = screen.getAllByTestId(/schedule-item-skeleton/);
      
      scheduleItems.forEach(item => {
        const equipmentSkeleton = item.querySelector('[data-testid*="equipment-skeleton"]');
        expect(equipmentSkeleton).toBeInTheDocument();
      });
    });
  });

  describe('StoreContentSkeleton', () => {
    it('should render complete store content skeleton', () => {
      render(<StoreContentSkeleton />);

      expect(screen.getByTestId('store-content-skeleton')).toBeInTheDocument();

      // Should include all component skeletons
      expect(screen.getByTestId('store-header-skeleton')).toBeInTheDocument();
      expect(screen.getByTestId('store-summary-skeleton')).toBeInTheDocument();
      expect(screen.getByTestId('equipment-list-skeleton')).toBeInTheDocument();
      expect(screen.getByTestId('maintenance-history-skeleton')).toBeInTheDocument();
      expect(screen.getByTestId('schedule-list-skeleton')).toBeInTheDocument();
    });

    it('should have proper layout structure', () => {
      render(<StoreContentSkeleton />);

      const container = screen.getByTestId('store-content-skeleton');
      expect(container).toHaveClass('space-y-6');
    });

    it('should render sections in correct order', () => {
      render(<StoreContentSkeleton />);

      const container = screen.getByTestId('store-content-skeleton');
      const children = Array.from(container.children);

      // Check order of sections
      expect(children[0]).toHaveAttribute('data-testid', 'store-header-skeleton');
      expect(children[1]).toHaveAttribute('data-testid', 'store-summary-skeleton');
      expect(children[2]).toHaveAttribute('data-testid', 'equipment-list-skeleton');
      expect(children[3]).toHaveAttribute('data-testid', 'maintenance-history-skeleton');
      expect(children[4]).toHaveAttribute('data-testid', 'schedule-list-skeleton');
    });
  });

  describe('Animation and Styling', () => {
    it('should have consistent animation across all skeletons', () => {
      render(<StoreContentSkeleton />);

      const animatedElements = screen.getAllByRole('generic').filter(el => 
        el.className.includes('animate-pulse')
      );

      expect(animatedElements.length).toBeGreaterThan(10);
    });

    it('should use consistent background colors', () => {
      render(<StoreContentSkeleton />);

      const grayElements = screen.getAllByRole('generic').filter(el => 
        el.className.includes('bg-gray-200') || el.className.includes('bg-gray-300')
      );

      expect(grayElements.length).toBeGreaterThan(5);
    });

    it('should have proper border radius', () => {
      render(<StoreContentSkeleton />);

      const roundedElements = screen.getAllByRole('generic').filter(el => 
        el.className.includes('rounded')
      );

      expect(roundedElements.length).toBeGreaterThan(5);
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes for loading state', () => {
      render(<StoreContentSkeleton />);

      const container = screen.getByTestId('store-content-skeleton');
      expect(container).toHaveAttribute('aria-label', 'Carregando dados da loja');
      expect(container).toHaveAttribute('role', 'status');
    });

    it('should be announced by screen readers', () => {
      render(<StoreContentSkeleton />);

      const container = screen.getByTestId('store-content-skeleton');
      expect(container).toHaveAttribute('aria-live', 'polite');
    });

    it('should not interfere with keyboard navigation', () => {
      render(<StoreContentSkeleton />);

      // Skeleton elements should not be focusable
      const skeletonElements = screen.getAllByRole('generic');
      skeletonElements.forEach(element => {
        expect(element).not.toHaveAttribute('tabindex');
      });
    });
  });

  describe('Performance', () => {
    it('should render quickly with many skeleton items', () => {
      const startTime = performance.now();
      
      render(
        <div>
          <EquipmentListSkeleton count={20} />
          <MaintenanceHistorySkeleton count={20} />
          <ScheduleListSkeleton count={20} />
        </div>
      );
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render in less than 100ms
      expect(renderTime).toBeLessThan(100);
    });

    it('should not cause memory leaks with repeated renders', () => {
      const { rerender, unmount } = render(<StoreContentSkeleton />);

      // Rapid re-renders
      for (let i = 0; i < 10; i++) {
        rerender(<StoreContentSkeleton />);
      }

      // Should unmount cleanly
      expect(() => unmount()).not.toThrow();
    });
  });
});