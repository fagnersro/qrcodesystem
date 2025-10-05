import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { StoreHeader } from '../StoreHeader';
import { Store } from '@/lib/supabase/types';

// Mock Next.js router
const mockBack = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    back: mockBack,
  }),
}));

const mockStore: Store = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  name: 'Loja Teste',
  address: 'Rua Teste, 123 - Centro, São Paulo - SP',
  qr_code: 'QR123',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

describe('StoreHeader', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render store information correctly', () => {
      render(<StoreHeader store={mockStore} />);

      expect(screen.getByText('Loja Teste')).toBeInTheDocument();
      expect(screen.getByText('Rua Teste, 123 - Centro, São Paulo - SP')).toBeInTheDocument();
    });

    it('should render back button', () => {
      render(<StoreHeader store={mockStore} />);

      const backButton = screen.getByRole('button', { name: /voltar/i });
      expect(backButton).toBeInTheDocument();
    });

    it('should render store icon', () => {
      render(<StoreHeader store={mockStore} />);

      const storeIcon = screen.getByTestId('store-icon');
      expect(storeIcon).toBeInTheDocument();
    });

    it('should render location icon', () => {
      render(<StoreHeader store={mockStore} />);

      const locationIcon = screen.getByTestId('location-icon');
      expect(locationIcon).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('should call router.back() when back button is clicked', () => {
      render(<StoreHeader store={mockStore} />);

      const backButton = screen.getByRole('button', { name: /voltar/i });
      fireEvent.click(backButton);

      expect(mockBack).toHaveBeenCalledTimes(1);
    });

    it('should have proper keyboard navigation', () => {
      render(<StoreHeader store={mockStore} />);

      const backButton = screen.getByRole('button', { name: /voltar/i });
      
      // Should be focusable
      backButton.focus();
      expect(backButton).toHaveFocus();

      // Should respond to Enter key
      fireEvent.keyDown(backButton, { key: 'Enter', code: 'Enter' });
      expect(mockBack).toHaveBeenCalledTimes(1);
    });
  });

  describe('Loading State', () => {
    it('should render loading skeleton when store is not provided', () => {
      render(<StoreHeader store={null} />);

      expect(screen.getByTestId('store-header-skeleton')).toBeInTheDocument();
      expect(screen.queryByText('Loja Teste')).not.toBeInTheDocument();
    });

    it('should render loading skeleton when isLoading is true', () => {
      render(<StoreHeader store={mockStore} isLoading={true} />);

      expect(screen.getByTestId('store-header-skeleton')).toBeInTheDocument();
      expect(screen.queryByText('Loja Teste')).not.toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('should render error state when error is provided', () => {
      const errorMessage = 'Erro ao carregar dados da loja';
      render(<StoreHeader store={null} error={errorMessage} />);

      expect(screen.getByText('Erro ao carregar loja')).toBeInTheDocument();
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    it('should still show back button in error state', () => {
      const errorMessage = 'Erro ao carregar dados da loja';
      render(<StoreHeader store={null} error={errorMessage} />);

      const backButton = screen.getByRole('button', { name: /voltar/i });
      expect(backButton).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should have responsive classes for mobile', () => {
      render(<StoreHeader store={mockStore} />);

      const header = screen.getByRole('banner');
      expect(header).toHaveClass('px-4', 'py-3');
    });

    it('should truncate long store names', () => {
      const longNameStore = {
        ...mockStore,
        name: 'Nome de Loja Muito Longo Que Deveria Ser Truncado Para Não Quebrar o Layout',
      };

      render(<StoreHeader store={longNameStore} />);

      const storeName = screen.getByText(longNameStore.name);
      expect(storeName).toHaveClass('truncate');
    });

    it('should truncate long addresses', () => {
      const longAddressStore = {
        ...mockStore,
        address: 'Rua com Nome Muito Longo, 12345 - Bairro com Nome Extenso, Cidade com Nome Grande - Estado',
      };

      render(<StoreHeader store={longAddressStore} />);

      const address = screen.getByText(longAddressStore.address);
      expect(address).toHaveClass('truncate');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<StoreHeader store={mockStore} />);

      const backButton = screen.getByRole('button', { name: /voltar/i });
      expect(backButton).toHaveAttribute('aria-label', 'Voltar para página anterior');
    });

    it('should have proper heading hierarchy', () => {
      render(<StoreHeader store={mockStore} />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Loja Teste');
    });

    it('should have semantic header element', () => {
      render(<StoreHeader store={mockStore} />);

      const header = screen.getByRole('banner');
      expect(header).toBeInTheDocument();
    });

    it('should provide address as supplementary information', () => {
      render(<StoreHeader store={mockStore} />);

      const address = screen.getByText(mockStore.address);
      expect(address).toHaveAttribute('role', 'text');
    });
  });

  describe('Visual Design', () => {
    it('should have proper styling classes', () => {
      render(<StoreHeader store={mockStore} />);

      const header = screen.getByRole('banner');
      expect(header).toHaveClass('bg-white', 'border-b', 'border-gray-200');
    });

    it('should style back button correctly', () => {
      render(<StoreHeader store={mockStore} />);

      const backButton = screen.getByRole('button', { name: /voltar/i });
      expect(backButton).toHaveClass('p-2', 'rounded-lg', 'hover:bg-gray-100');
    });

    it('should style store name as heading', () => {
      render(<StoreHeader store={mockStore} />);

      const storeName = screen.getByRole('heading', { level: 1 });
      expect(storeName).toHaveClass('text-xl', 'font-semibold', 'text-gray-900');
    });

    it('should style address with muted color', () => {
      render(<StoreHeader store={mockStore} />);

      const address = screen.getByText(mockStore.address);
      expect(address).toHaveClass('text-sm', 'text-gray-600');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty store name', () => {
      const emptyNameStore = { ...mockStore, name: '' };
      render(<StoreHeader store={emptyNameStore} />);

      expect(screen.getByText('Loja sem nome')).toBeInTheDocument();
    });

    it('should handle empty address', () => {
      const emptyAddressStore = { ...mockStore, address: '' };
      render(<StoreHeader store={emptyAddressStore} />);

      expect(screen.getByText('Endereço não informado')).toBeInTheDocument();
    });

    it('should handle very short store name', () => {
      const shortNameStore = { ...mockStore, name: 'A' };
      render(<StoreHeader store={shortNameStore} />);

      expect(screen.getByText('A')).toBeInTheDocument();
    });

    it('should handle special characters in store name', () => {
      const specialCharStore = { ...mockStore, name: 'Loja & Cia. - Filial #1' };
      render(<StoreHeader store={specialCharStore} />);

      expect(screen.getByText('Loja & Cia. - Filial #1')).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const { rerender } = render(<StoreHeader store={mockStore} />);

      // Re-render with same props
      rerender(<StoreHeader store={mockStore} />);

      // Should still render correctly
      expect(screen.getByText('Loja Teste')).toBeInTheDocument();
    });

    it('should handle rapid prop changes', () => {
      const { rerender } = render(<StoreHeader store={mockStore} />);

      // Rapid changes
      rerender(<StoreHeader store={mockStore} isLoading={true} />);
      rerender(<StoreHeader store={mockStore} isLoading={false} />);
      rerender(<StoreHeader store={mockStore} error="Test error" />);
      rerender(<StoreHeader store={mockStore} />);

      // Should end up in correct state
      expect(screen.getByText('Loja Teste')).toBeInTheDocument();
    });
  });
});