import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ImageModal } from '../ImageModal';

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
  {
    id: '3',
    maintenance_id: 'maintenance-1',
    photo_url: 'https://example.com/photo3.jpg',
    photo_name: 'photo3.jpg',
    created_at: '2024-01-03T00:00:00Z',
  },
];

// Mock fetch for download functionality
global.fetch = jest.fn();
global.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = jest.fn();

describe('ImageModal', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    // Mock document.body.appendChild and removeChild
    document.body.appendChild = jest.fn();
    document.body.removeChild = jest.fn();
  });

  afterEach(() => {
    // Clean up any modal-related body styles
    document.body.style.overflow = 'unset';
  });

  it('renders modal with first image', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText('photo1.jpg')).toBeInTheDocument();
    expect(screen.getByText('1 de 3')).toBeInTheDocument();
    expect(screen.getByAltText('photo1.jpg')).toHaveAttribute('src', 'https://example.com/photo1.jpg');
  });

  it('renders modal with specified initial index', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={1}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText('photo2.jpg')).toBeInTheDocument();
    expect(screen.getByText('2 de 3')).toBeInTheDocument();
  });

  it('navigates to next image when next button is clicked', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    const nextButton = screen.getByTitle('Próxima imagem (→)');
    fireEvent.click(nextButton);

    expect(screen.getByText('photo2.jpg')).toBeInTheDocument();
    expect(screen.getByText('2 de 3')).toBeInTheDocument();
  });

  it('navigates to previous image when previous button is clicked', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={1}
        onClose={mockOnClose}
      />
    );

    const prevButton = screen.getByTitle('Imagem anterior (←)');
    fireEvent.click(prevButton);

    expect(screen.getByText('photo1.jpg')).toBeInTheDocument();
    expect(screen.getByText('1 de 3')).toBeInTheDocument();
  });

  it('wraps around when navigating past last image', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={2}
        onClose={mockOnClose}
      />
    );

    const nextButton = screen.getByTitle('Próxima imagem (→)');
    fireEvent.click(nextButton);

    expect(screen.getByText('photo1.jpg')).toBeInTheDocument();
    expect(screen.getByText('1 de 3')).toBeInTheDocument();
  });

  it('wraps around when navigating before first image', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    const prevButton = screen.getByTitle('Imagem anterior (←)');
    fireEvent.click(prevButton);

    expect(screen.getByText('photo3.jpg')).toBeInTheDocument();
    expect(screen.getByText('3 de 3')).toBeInTheDocument();
  });

  it('closes modal when close button is clicked', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    const closeButton = screen.getByTitle('Fechar (ESC)');
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('closes modal when escape key is pressed', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('navigates with arrow keys', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    // Navigate right
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByText('photo2.jpg')).toBeInTheDocument();

    // Navigate left
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(screen.getByText('photo1.jpg')).toBeInTheDocument();
  });

  it('zooms in and out with zoom buttons', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    const zoomInButton = screen.getByTitle('Aumentar zoom (+)');
    const zoomOutButton = screen.getByTitle('Diminuir zoom (-)');

    // Initial zoom should be 100%
    expect(screen.getByText('100%')).toBeInTheDocument();

    // Zoom in
    fireEvent.click(zoomInButton);
    expect(screen.getByText('150%')).toBeInTheDocument();

    // Zoom out
    fireEvent.click(zoomOutButton);
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('resets zoom when reset button is clicked', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    const zoomInButton = screen.getByTitle('Aumentar zoom (+)');
    const resetButton = screen.getByTitle('Resetar zoom (0)');

    // Zoom in first
    fireEvent.click(zoomInButton);
    expect(screen.getByText('150%')).toBeInTheDocument();

    // Reset zoom
    fireEvent.click(resetButton);
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('downloads image when download button is clicked', async () => {
    const mockBlob = new Blob(['mock image data'], { type: 'image/jpeg' });
    (global.fetch as jest.Mock).mockResolvedValue({
      blob: () => Promise.resolve(mockBlob),
    });

    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    const downloadButton = screen.getByTitle('Baixar imagem');
    fireEvent.click(downloadButton);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('https://example.com/photo1.jpg');
    });
  });

  it('navigates to specific image when thumbnail is clicked', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    // Find and click the third thumbnail
    const thumbnails = screen.getAllByRole('button');
    const thirdThumbnail = thumbnails.find(button => 
      button.querySelector('img')?.getAttribute('src') === 'https://example.com/photo3.jpg'
    );

    if (thirdThumbnail) {
      fireEvent.click(thirdThumbnail);
      expect(screen.getByText('photo3.jpg')).toBeInTheDocument();
      expect(screen.getByText('3 de 3')).toBeInTheDocument();
    }
  });

  it('handles single photo without navigation controls', () => {
    const singlePhoto = [mockPhotos[0]];

    render(
      <ImageModal
        photos={singlePhoto}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    expect(screen.queryByTitle('Próxima imagem (→)')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Imagem anterior (←)')).not.toBeInTheDocument();
    expect(screen.queryByText('1 de 1')).not.toBeInTheDocument();
  });

  it('sets body overflow to hidden when mounted', () => {
    render(
      <ImageModal
        photos={mockPhotos}
        initialIndex={0}
        onClose={mockOnClose}
      />
    );

    expect(document.body.style.overflow).toBe('hidden');
  });
});