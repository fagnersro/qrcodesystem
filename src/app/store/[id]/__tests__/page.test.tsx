import { render, screen } from '@testing-library/react';
import { StoreHeader } from '../components/StoreHeader';
import { StoreContent } from '../components/StoreContent';
import { LoadingSkeleton } from '../components/LoadingSkeleton';

// Mock Next.js components
jest.mock('next/link', () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
});

const mockStore = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  name: 'Test Store',
  address: 'Test Address',
  qr_code: 'test-qr',
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  equipment_count: 5,
};

describe('Store Components', () => {
  describe('StoreHeader', () => {
    it('should render store information correctly', () => {
      render(<StoreHeader store={mockStore} />);

      expect(screen.getByText('Test Store')).toBeInTheDocument();
      expect(screen.getByText('Test Address')).toBeInTheDocument();
      expect(screen.getByText('5 equipamentos')).toBeInTheDocument();
      expect(screen.getByText('ID: 123e4567-e89b-12d3-a456-426614174000')).toBeInTheDocument();
    });

    it('should show singular form for single equipment', () => {
      const storeWithOneEquipment = { ...mockStore, equipment_count: 1 };
      render(<StoreHeader store={storeWithOneEquipment} />);

      expect(screen.getByText('1 equipamento')).toBeInTheDocument();
    });
  });

  describe('StoreContent', () => {
    it('should render store summary with equipment count', () => {
      render(<StoreContent store={mockStore} />);

      expect(screen.getByText('Resumo da Loja')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument();
      expect(screen.getByText('Equipamentos')).toBeInTheDocument();
    });

    it('should show placeholder sections for future features', () => {
      render(<StoreContent store={mockStore} />);

      expect(screen.getByRole('heading', { name: 'Lista de Equipamentos' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Histórico de Manutenções' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Agendamentos Futuros' })).toBeInTheDocument();
    });

    it('should show appropriate message when no equipment', () => {
      const storeWithNoEquipment = { ...mockStore, equipment_count: 0 };
      render(<StoreContent store={storeWithNoEquipment} />);

      expect(screen.getByText('Nenhum equipamento cadastrado')).toBeInTheDocument();
    });
  });

  describe('LoadingSkeleton', () => {
    it('should render loading skeleton', () => {
      render(<LoadingSkeleton />);

      // Check for skeleton elements (they should have animate-pulse class)
      const skeletonElements = document.querySelectorAll('.animate-pulse');
      expect(skeletonElements.length).toBeGreaterThan(0);
    });
  });
});