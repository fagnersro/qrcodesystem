import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { EquipmentList } from '../EquipmentList';
import { getEquipmentsByStoreId } from '@/lib/supabase/equipments';

// Mock the equipments service
jest.mock('@/lib/supabase/equipments', () => ({
  getEquipmentsByStoreId: jest.fn(),
}));

const mockGetEquipmentsByStoreId = getEquipmentsByStoreId as jest.MockedFunction<typeof getEquipmentsByStoreId>;

const mockEquipments = [
  {
    id: '1',
    store_id: 'store-1',
    name: 'Equipamento A',
    model: 'Modelo X',
    serial_number: 'SN001',
    status: 'active' as const,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    store_id: 'store-1',
    name: 'Equipamento B',
    model: 'Modelo Y',
    serial_number: 'SN002',
    status: 'maintenance' as const,
    created_at: '2024-01-02T00:00:00Z',
    updated_at: '2024-01-02T00:00:00Z',
  },
];

describe('EquipmentList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    mockGetEquipmentsByStoreId.mockImplementation(() => new Promise(() => {}));
    
    render(<EquipmentList storeId="store-1" />);
    
    expect(screen.getByText('Lista de Equipamentos')).toBeInTheDocument();
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders equipment list when data is loaded', async () => {
    mockGetEquipmentsByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockEquipments,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<EquipmentList storeId="store-1" />);

    await waitFor(() => {
      expect(screen.getByText('Equipamento A')).toBeInTheDocument();
      expect(screen.getByText('Equipamento B')).toBeInTheDocument();
      expect(screen.getByText('Modelo X')).toBeInTheDocument();
      expect(screen.getByText('Modelo Y')).toBeInTheDocument();
      expect(screen.getByText('SN001')).toBeInTheDocument();
      expect(screen.getByText('SN002')).toBeInTheDocument();
    });

    expect(screen.getByText('2 equipamentos')).toBeInTheDocument();
  });

  it('renders empty state when no equipments', async () => {
    mockGetEquipmentsByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: [],
        count: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      },
      error: null,
    });

    render(<EquipmentList storeId="store-1" />);

    await waitFor(() => {
      expect(screen.getByText('Nenhum equipamento cadastrado')).toBeInTheDocument();
      expect(screen.getByText('Esta loja ainda não possui equipamentos registrados no sistema.')).toBeInTheDocument();
    });
  });

  it('renders error state when loading fails', async () => {
    mockGetEquipmentsByStoreId.mockResolvedValue({
      success: false,
      data: null,
      error: 'Erro de conexão',
    });

    render(<EquipmentList storeId="store-1" />);

    await waitFor(() => {
      expect(screen.getByText('Erro ao carregar equipamentos')).toBeInTheDocument();
      expect(screen.getByText('Erro de conexão')).toBeInTheDocument();
      expect(screen.getByText('Tentar novamente')).toBeInTheDocument();
    });
  });

  it('expands equipment details when clicked', async () => {
    mockGetEquipmentsByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockEquipments,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<EquipmentList storeId="store-1" />);

    await waitFor(() => {
      expect(screen.getByText('Equipamento A')).toBeInTheDocument();
    });

    // Click on the first equipment row
    const equipmentRow = screen.getByText('Equipamento A').closest('tr');
    expect(equipmentRow).toBeInTheDocument();
    
    fireEvent.click(equipmentRow!);

    await waitFor(() => {
      expect(screen.getByText('ID do Equipamento:')).toBeInTheDocument();
      expect(screen.getByText('Data de Cadastro:')).toBeInTheDocument();
      expect(screen.getByText('Última Atualização:')).toBeInTheDocument();
      expect(screen.getByText('Status Detalhado:')).toBeInTheDocument();
    });
  });

  it('displays correct status badges', async () => {
    mockGetEquipmentsByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockEquipments,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<EquipmentList storeId="store-1" />);

    await waitFor(() => {
      expect(screen.getByText('Ativo')).toBeInTheDocument();
      expect(screen.getByText('Manutenção')).toBeInTheDocument();
    });
  });

  it('handles pagination correctly', async () => {
    mockGetEquipmentsByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockEquipments,
        count: 25,
        page: 1,
        limit: 10,
        totalPages: 3,
      },
      error: null,
    });

    render(<EquipmentList storeId="store-1" />);

    await waitFor(() => {
      expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
      expect(screen.getByText('Anterior')).toBeDisabled();
      expect(screen.getByText('Próxima')).not.toBeDisabled();
    });
  });

  it('retries loading when retry button is clicked', async () => {
    // First call fails
    mockGetEquipmentsByStoreId.mockResolvedValueOnce({
      success: false,
      data: null,
      error: 'Erro de conexão',
    });

    render(<EquipmentList storeId="store-1" />);

    await waitFor(() => {
      expect(screen.getByText('Tentar novamente')).toBeInTheDocument();
    });

    // Second call succeeds
    mockGetEquipmentsByStoreId.mockResolvedValueOnce({
      success: true,
      data: {
        data: mockEquipments,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    fireEvent.click(screen.getByText('Tentar novamente'));

    await waitFor(() => {
      expect(screen.getByText('Equipamento A')).toBeInTheDocument();
    });

    expect(mockGetEquipmentsByStoreId).toHaveBeenCalledTimes(2);
  });
});