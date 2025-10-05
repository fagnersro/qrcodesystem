import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MaintenanceHistory } from '../MaintenanceHistory';
import { getMaintenancesByStoreId } from '@/lib/supabase/maintenances';

// Mock the maintenances service
jest.mock('@/lib/supabase/maintenances', () => ({
  getMaintenancesByStoreId: jest.fn(),
}));

// Mock the ImageModal component
jest.mock('../ImageModal', () => {
  return function MockImageModal({ isOpen, onClose, imageUrl, imageName }: any) {
    if (!isOpen) return null;
    return (
      <div data-testid="image-modal">
        <button onClick={onClose}>Close Modal</button>
        <img src={imageUrl} alt={imageName} />
        <span>{imageName}</span>
      </div>
    );
  };
});

const mockGetMaintenancesByStoreId = getMaintenancesByStoreId as jest.MockedFunction<typeof getMaintenancesByStoreId>;

const mockMaintenances = [
  {
    id: '1',
    equipment_id: 'eq1',
    service_type: 'Manutenção Preventiva',
    technician_name: 'João Silva',
    status: 'completed' as const,
    description: 'Limpeza e verificação geral do equipamento',
    service_date: '2024-01-15',
    created_at: '2024-01-15T10:00:00Z',
    photos: [
      {
        id: 'photo1',
        maintenance_id: '1',
        photo_url: 'https://example.com/photo1.jpg',
        photo_name: 'antes_manutencao.jpg',
        created_at: '2024-01-15T10:30:00Z',
      },
      {
        id: 'photo2',
        maintenance_id: '1',
        photo_url: 'https://example.com/photo2.jpg',
        photo_name: 'depois_manutencao.jpg',
        created_at: '2024-01-15T11:00:00Z',
      },
    ],
    equipment: {
      id: 'eq1',
      store_id: 'store1',
      name: 'Ar Condicionado Central',
      model: 'LG Inverter 24000',
      serial_number: 'AC123456',
      status: 'active' as const,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    },
  },
  {
    id: '2',
    equipment_id: 'eq2',
    service_type: 'Reparo',
    technician_name: 'Maria Santos',
    status: 'in_progress' as const,
    description: 'Substituição de componente defeituoso',
    service_date: '2024-01-20',
    created_at: '2024-01-20T14:00:00Z',
    photos: [],
    equipment: {
      id: 'eq2',
      store_id: 'store1',
      name: 'Geladeira Comercial',
      model: 'Metalfrio VB99R',
      serial_number: 'GLD789012',
      status: 'maintenance' as const,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-20T14:00:00Z',
    },
  },
];

describe('MaintenanceHistory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    mockGetMaintenancesByStoreId.mockImplementation(() => new Promise(() => {}));
    
    render(<MaintenanceHistory storeId="store1" />);
    
    expect(screen.getByText('Histórico de Manutenções')).toBeInTheDocument();
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders maintenance history when data is loaded', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Manutenção Preventiva')).toBeInTheDocument();
      expect(screen.getByText('Reparo')).toBeInTheDocument();
      expect(screen.getByText('João Silva')).toBeInTheDocument();
      expect(screen.getByText('Maria Santos')).toBeInTheDocument();
      expect(screen.getByText('Ar Condicionado Central - LG Inverter 24000')).toBeInTheDocument();
      expect(screen.getByText('Geladeira Comercial - Metalfrio VB99R')).toBeInTheDocument();
    });

    expect(screen.getByText('2 manutenções')).toBeInTheDocument();
  });

  it('renders empty state when no maintenances', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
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

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Nenhuma manutenção registrada')).toBeInTheDocument();
      expect(screen.getByText('Esta loja ainda não possui histórico de manutenções.')).toBeInTheDocument();
    });
  });

  it('renders error state when loading fails', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: false,
      data: null,
      error: 'Erro de conexão',
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Erro ao carregar histórico')).toBeInTheDocument();
      expect(screen.getByText('Erro de conexão')).toBeInTheDocument();
      expect(screen.getByText('Tentar novamente')).toBeInTheDocument();
    });
  });

  it('displays correct status badges', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Concluída')).toBeInTheDocument();
      expect(screen.getByText('Em Andamento')).toBeInTheDocument();
    });
  });

  it('displays maintenance photos as thumbnails', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      // First maintenance has 2 photos
      const photoThumbnails = screen.getAllByAltText(/foto da manutenção/i);
      expect(photoThumbnails).toHaveLength(2);
      
      // Check photo names
      expect(screen.getByText('antes_manutencao.jpg')).toBeInTheDocument();
      expect(screen.getByText('depois_manutencao.jpg')).toBeInTheDocument();
    });
  });

  it('opens image modal when photo thumbnail is clicked', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      const firstPhoto = screen.getAllByAltText(/foto da manutenção/i)[0];
      fireEvent.click(firstPhoto);
    });

    await waitFor(() => {
      expect(screen.getByTestId('image-modal')).toBeInTheDocument();
      expect(screen.getByAltText('antes_manutencao.jpg')).toBeInTheDocument();
    });
  });

  it('closes image modal when close button is clicked', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      const firstPhoto = screen.getAllByAltText(/foto da manutenção/i)[0];
      fireEvent.click(firstPhoto);
    });

    await waitFor(() => {
      expect(screen.getByTestId('image-modal')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Close Modal'));

    await waitFor(() => {
      expect(screen.queryByTestId('image-modal')).not.toBeInTheDocument();
    });
  });

  it('displays "Sem fotos" when maintenance has no photos', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      // Second maintenance has no photos
      expect(screen.getByText('Sem fotos')).toBeInTheDocument();
    });
  });

  it('formats dates correctly', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      // Check if dates are formatted (Brazilian format)
      expect(screen.getByText('15/01/2024')).toBeInTheDocument();
      expect(screen.getByText('20/01/2024')).toBeInTheDocument();
    });
  });

  it('displays equipment information correctly', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Ar Condicionado Central - LG Inverter 24000')).toBeInTheDocument();
      expect(screen.getByText('Geladeira Comercial - Metalfrio VB99R')).toBeInTheDocument();
    });
  });

  it('handles maintenance without equipment information', async () => {
    const maintenanceWithoutEquipment = {
      ...mockMaintenances[0],
      equipment: undefined,
    };

    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: [maintenanceWithoutEquipment],
        count: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Manutenção Preventiva')).toBeInTheDocument();
      expect(screen.getByText('João Silva')).toBeInTheDocument();
      // Equipment info should not be displayed
      expect(screen.queryByText('Ar Condicionado Central - LG Inverter 24000')).not.toBeInTheDocument();
    });
  });

  it('sorts maintenances by date (most recent first)', async () => {
    const sortedMaintenances = [
      { ...mockMaintenances[1], service_date: '2024-01-20' }, // More recent
      { ...mockMaintenances[0], service_date: '2024-01-15' }, // Older
    ];

    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: sortedMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      const maintenanceCards = screen.getAllByTestId(/maintenance-card/);
      expect(maintenanceCards).toHaveLength(2);
      
      // First card should be the more recent maintenance
      expect(maintenanceCards[0]).toHaveTextContent('20/01/2024');
      expect(maintenanceCards[1]).toHaveTextContent('15/01/2024');
    });
  });

  it('retries loading when retry button is clicked', async () => {
    // First call fails
    mockGetMaintenancesByStoreId.mockResolvedValueOnce({
      success: false,
      data: null,
      error: 'Erro de conexão',
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Tentar novamente')).toBeInTheDocument();
    });

    // Second call succeeds
    mockGetMaintenancesByStoreId.mockResolvedValueOnce({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    fireEvent.click(screen.getByText('Tentar novamente'));

    await waitFor(() => {
      expect(screen.getByText('Manutenção Preventiva')).toBeInTheDocument();
    });

    expect(mockGetMaintenancesByStoreId).toHaveBeenCalledTimes(2);
  });

  it('handles pagination correctly', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 25,
        page: 1,
        limit: 10,
        totalPages: 3,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
      expect(screen.getByText('Anterior')).toBeDisabled();
      expect(screen.getByText('Próxima')).not.toBeDisabled();
    });
  });

  it('displays maintenance descriptions', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Limpeza e verificação geral do equipamento')).toBeInTheDocument();
      expect(screen.getByText('Substituição de componente defeituoso')).toBeInTheDocument();
    });
  });

  it('handles keyboard navigation for photo gallery', async () => {
    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockMaintenances,
        count: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      const firstPhoto = screen.getAllByAltText(/foto da manutenção/i)[0];
      
      // Test keyboard accessibility
      fireEvent.keyDown(firstPhoto, { key: 'Enter', code: 'Enter' });
    });

    await waitFor(() => {
      expect(screen.getByTestId('image-modal')).toBeInTheDocument();
    });
  });

  it('displays different status colors correctly', async () => {
    const maintenancesWithDifferentStatuses = [
      { ...mockMaintenances[0], status: 'completed' as const },
      { ...mockMaintenances[1], status: 'in_progress' as const },
      { ...mockMaintenances[0], id: '3', status: 'cancelled' as const },
    ];

    mockGetMaintenancesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: maintenancesWithDifferentStatuses,
        count: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      error: null,
    });

    render(<MaintenanceHistory storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Concluída')).toBeInTheDocument();
      expect(screen.getByText('Em Andamento')).toBeInTheDocument();
      expect(screen.getByText('Cancelada')).toBeInTheDocument();
    });
  });
});