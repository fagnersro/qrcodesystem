import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MaintenancePhotoManager } from '../MaintenancePhotoManager';
import { MaintenanceService } from '@/lib/supabase/maintenances';
import { StorageService } from '@/lib/supabase/storage';

// Mock the services
jest.mock('@/lib/supabase/maintenances');
jest.mock('@/lib/supabase/storage');

const mockMaintenanceService = MaintenanceService as jest.Mocked<typeof MaintenanceService>;
const mockStorageService = StorageService as jest.Mocked<typeof StorageService>;

const mockPhotos = [
  {
    id: '1',
    maintenance_id: 'maintenance-1',
    photo_url: 'https://example.com/photo1.jpg',
    photo_name: 'photo1.jpg',
    created_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    maintenance_id: 'maintenance-1',
    photo_url: 'https://example.com/photo2.jpg',
    photo_name: 'photo2.jpg',
    created_at: '2024-01-02T00:00:00Z',
  },
];

describe('MaintenancePhotoManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with initial photos', () => {
    render(
      <MaintenancePhotoManager
        maintenanceId="maintenance-1"
        initialPhotos={mockPhotos}
      />
    );

    expect(screen.getByText('Fotos do Relatório')).toBeInTheDocument();
    expect(screen.getByText('(2 fotos)')).toBeInTheDocument();
  });

  it('loads photos when no initial photos provided', async () => {
    mockMaintenanceService.getMaintenancePhotos.mockResolvedValue({
      success: true,
      data: mockPhotos,
      error: null,
    });

    render(
      <MaintenancePhotoManager maintenanceId="maintenance-1" />
    );

    expect(screen.getByText('Carregando fotos...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('(2 fotos)')).toBeInTheDocument();
    });

    expect(mockMaintenanceService.getMaintenancePhotos).toHaveBeenCalledWith('maintenance-1');
  });

  it('shows error when loading photos fails', async () => {
    mockMaintenanceService.getMaintenancePhotos.mockResolvedValue({
      success: false,
      data: null,
      error: 'Failed to load photos',
    });

    render(
      <MaintenancePhotoManager maintenanceId="maintenance-1" />
    );

    await waitFor(() => {
      expect(screen.getByText('Failed to load photos')).toBeInTheDocument();
    });
  });

  it('shows upload section when add photos button is clicked', () => {
    render(
      <MaintenancePhotoManager
        maintenanceId="maintenance-1"
        initialPhotos={mockPhotos}
      />
    );

    const addButton = screen.getByText('Adicionar Fotos');
    fireEvent.click(addButton);

    expect(screen.getByText('Cancelar')).toBeInTheDocument();
  });

  it('hides upload section in read-only mode', () => {
    render(
      <MaintenancePhotoManager
        maintenanceId="maintenance-1"
        initialPhotos={mockPhotos}
        readOnly={true}
      />
    );

    expect(screen.queryByText('Adicionar Fotos')).not.toBeInTheDocument();
  });

  it('shows quick upload button when no photos', () => {
    render(
      <MaintenancePhotoManager
        maintenanceId="maintenance-1"
        initialPhotos={[]}
      />
    );

    expect(screen.getByText('Adicionar Primeira Foto')).toBeInTheDocument();
  });

  it('calls onPhotosChanged when photos are updated', () => {
    const onPhotosChanged = jest.fn();

    render(
      <MaintenancePhotoManager
        maintenanceId="maintenance-1"
        initialPhotos={mockPhotos}
        onPhotosChanged={onPhotosChanged}
      />
    );

    expect(onPhotosChanged).toHaveBeenCalledWith(mockPhotos);
  });

  it('retries loading photos when retry button is clicked', async () => {
    mockMaintenanceService.getMaintenancePhotos
      .mockResolvedValueOnce({
        success: false,
        data: null,
        error: 'Network error',
      })
      .mockResolvedValueOnce({
        success: true,
        data: mockPhotos,
        error: null,
      });

    render(
      <MaintenancePhotoManager maintenanceId="maintenance-1" />
    );

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });

    const retryButton = screen.getByText('Tentar novamente');
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('(2 fotos)')).toBeInTheDocument();
    });

    expect(mockMaintenanceService.getMaintenancePhotos).toHaveBeenCalledTimes(2);
  });
});