import { render, screen } from '@testing-library/react';
import { StoreSummary } from '../StoreSummary';
import { Store } from '@/lib/supabase/types';

const mockStore: Store & { equipment_count: number } = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  name: 'Loja Teste',
  address: 'Rua Teste, 123',
  qr_code: 'QR123',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  equipment_count: 5,
};

describe('StoreSummary', () => {
  it('renders store summary with equipment count', () => {
    render(<StoreSummary store={mockStore} />);

    expect(screen.getByText('Resumo da Loja')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Equipamentos')).toBeInTheDocument();
    expect(screen.getByText('Loja Teste')).toBeInTheDocument();
    expect(screen.getByText('Rua Teste, 123')).toBeInTheDocument();
  });

  it('renders singular equipment text when count is 1', () => {
    const storeWithOneEquipment = { ...mockStore, equipment_count: 1 };
    render(<StoreSummary store={storeWithOneEquipment} />);

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('Equipamento')).toBeInTheDocument();
  });

  it('renders empty state when equipment count is 0', () => {
    const storeWithNoEquipment = { ...mockStore, equipment_count: 0 };
    render(<StoreSummary store={storeWithNoEquipment} />);

    expect(screen.getAllByText('0')).toHaveLength(3); // Equipment, maintenance, and schedule counts
    expect(screen.getByText('Esta loja ainda não possui equipamentos cadastrados.')).toBeInTheDocument();
  });

  it('renders loading state', () => {
    render(<StoreSummary store={mockStore} isLoading={true} />);

    expect(screen.getByText('Resumo da Loja')).toBeInTheDocument();
    // Check for loading skeletons
    const loadingElements = screen.getAllByRole('generic');
    expect(loadingElements.some(el => el.className.includes('animate-pulse'))).toBe(true);
  });

  it('renders error state', () => {
    const errorMessage = 'Erro ao carregar dados da loja';
    render(<StoreSummary store={mockStore} error={errorMessage} />);

    expect(screen.getByText('Erro ao carregar resumo')).toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('displays maintenance and schedule placeholders', () => {
    render(<StoreSummary store={mockStore} />);

    expect(screen.getByText('Manutenções Ativas')).toBeInTheDocument();
    expect(screen.getByText('Agendamentos Futuros')).toBeInTheDocument();
    // Both should show 0 for now as they're placeholders
    expect(screen.getAllByText('0')).toHaveLength(2);
  });

  it('displays store information correctly', () => {
    render(<StoreSummary store={mockStore} />);

    expect(screen.getByText('Nome:')).toBeInTheDocument();
    expect(screen.getByText('Endereço:')).toBeInTheDocument();
    expect(screen.getByText('ID da Loja:')).toBeInTheDocument();
    expect(screen.getByText('QR Code:')).toBeInTheDocument();
    expect(screen.getByText('QR123')).toBeInTheDocument();
  });
});