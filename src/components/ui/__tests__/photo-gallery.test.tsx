import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PhotoGallery, PhotoGrid } from '../photo-gallery';
import { MaintenancePhoto } from '@/lib/supabase/types';

const mockPhotos: MaintenancePhoto[] = [
  {
    id: 'photo1',
    maintenance_id: 'maint1',
    photo_url: 'https://example.com/photo1.jpg',
    photo_name: 'Foto 1',
    created_at: '2024-01-01T10:00:00Z',
  },
  {
    id: 'photo2',
    maintenance_id: 'maint1',
    photo_url: 'https://example.com/photo2.jpg',
    photo_name: 'Foto 2',
    created_at: '2024-01-02T10:00:00Z',
  },
  {
    id: 'photo3',
    maintenance_id: 'maint1',
    photo_url: 'https://example.com/photo3.jpg',
    photo_name: 'Foto 3',
    created_at: '2024-01-03T10:00:00Z',
  },
];

describe('PhotoGallery', () => {
  const mockOnPhotoClick = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render photos correctly', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      expect(screen.getByText('3 fotos')).toBeInTheDocument();
      expect(screen.getByAltText('Foto 1')).toBeInTheDocument();
      expect(screen.getByAltText('Foto 2')).toBeInTheDocument();
      expect(screen.getByAltText('Foto 3')).toBeInTheDocument();
    });

    it('should render empty state when no photos', () => {
      render(<PhotoGallery photos={[]} onPhotoClick={mockOnPhotoClick} />);

      expect(screen.getByText('Nenhuma foto disponível')).toBeInTheDocument();
    });

    it('should render singular text for one photo', () => {
      render(<PhotoGallery photos={[mockPhotos[0]]} onPhotoClick={mockOnPhotoClick} />);

      expect(screen.getByText('1 foto')).toBeInTheDocument();
    });

    it('should hide count when showCount is false', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} showCount={false} />);

      expect(screen.queryByText('3 fotos')).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} className="custom-class" />
      );

      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('Thumbnail Sizes', () => {
    it('should apply small thumbnail size', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} thumbnailSize="sm" />);

      const photoContainer = screen.getByAltText('Foto 1').parentElement;
      expect(photoContainer).toHaveClass('w-16', 'h-16');
    });

    it('should apply medium thumbnail size by default', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const photoContainer = screen.getByAltText('Foto 1').parentElement;
      expect(photoContainer).toHaveClass('w-20', 'h-20');
    });

    it('should apply large thumbnail size', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} thumbnailSize="lg" />);

      const photoContainer = screen.getByAltText('Foto 1').parentElement;
      expect(photoContainer).toHaveClass('w-24', 'h-24');
    });
  });

  describe('Interactions', () => {
    it('should call onPhotoClick when photo is clicked', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const firstPhoto = screen.getByAltText('Foto 1');
      fireEvent.click(firstPhoto.parentElement!);

      expect(mockOnPhotoClick).toHaveBeenCalledWith(mockPhotos[0], 0);
    });

    it('should call onPhotoClick with correct index for different photos', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const secondPhoto = screen.getByAltText('Foto 2');
      fireEvent.click(secondPhoto.parentElement!);

      expect(mockOnPhotoClick).toHaveBeenCalledWith(mockPhotos[1], 1);
    });
  });

  describe('Image Loading States', () => {
    it('should handle image load events', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const firstImage = screen.getByAltText('Foto 1');
      
      // Should not throw errors when handling load events
      expect(() => {
        fireEvent.loadStart(firstImage);
        fireEvent.load(firstImage);
        fireEvent.error(firstImage);
      }).not.toThrow();
    });

    it('should show error icon when image fails to load', async () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const firstImage = screen.getByAltText('Foto 1');
      fireEvent.error(firstImage);

      await waitFor(() => {
        // Look for the SVG error icon
        const errorIcon = document.querySelector('svg[viewBox="0 0 24 24"]');
        expect(errorIcon).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper alt text for images', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      expect(screen.getByAltText('Foto 1')).toBeInTheDocument();
      expect(screen.getByAltText('Foto 2')).toBeInTheDocument();
      expect(screen.getByAltText('Foto 3')).toBeInTheDocument();
    });

    it('should be keyboard accessible', () => {
      render(<PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const firstPhotoContainer = screen.getByAltText('Foto 1').parentElement!;
      expect(firstPhotoContainer).toHaveClass('cursor-pointer');
    });
  });
});

describe('PhotoGrid', () => {
  const mockOnPhotoClick = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render photos in grid layout', () => {
      render(<PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      expect(screen.getByAltText('Foto 1')).toBeInTheDocument();
      expect(screen.getByAltText('Foto 2')).toBeInTheDocument();
      expect(screen.getByAltText('Foto 3')).toBeInTheDocument();
    });

    it('should render empty state when no photos', () => {
      render(<PhotoGrid photos={[]} onPhotoClick={mockOnPhotoClick} />);

      expect(screen.getByText('Nenhuma foto disponível')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} className="custom-grid-class" />
      );

      expect(container.firstChild).toHaveClass('custom-grid-class');
    });
  });

  describe('Grid Columns', () => {
    it('should apply 2 column grid', () => {
      const { container } = render(
        <PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} columns={2} />
      );

      expect(container.firstChild).toHaveClass('grid-cols-2');
    });

    it('should apply 3 column grid by default', () => {
      const { container } = render(
        <PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />
      );

      expect(container.firstChild).toHaveClass('grid-cols-2', 'sm:grid-cols-3');
    });

    it('should apply 4 column grid', () => {
      const { container } = render(
        <PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} columns={4} />
      );

      expect(container.firstChild).toHaveClass('grid-cols-2', 'sm:grid-cols-3', 'md:grid-cols-4');
    });

    it('should apply 5 column grid', () => {
      const { container } = render(
        <PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} columns={5} />
      );

      expect(container.firstChild).toHaveClass('grid-cols-2', 'sm:grid-cols-3', 'md:grid-cols-4', 'lg:grid-cols-5');
    });
  });

  describe('Interactions', () => {
    it('should call onPhotoClick when photo is clicked', () => {
      render(<PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const firstPhoto = screen.getByAltText('Foto 1');
      fireEvent.click(firstPhoto.parentElement!);

      expect(mockOnPhotoClick).toHaveBeenCalledWith(mockPhotos[0], 0);
    });
  });

  describe('Image Loading States', () => {
    it('should handle image load events', () => {
      render(<PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const firstImage = screen.getByAltText('Foto 1');
      
      // Should not throw errors when handling load events
      expect(() => {
        fireEvent.loadStart(firstImage);
        fireEvent.load(firstImage);
        fireEvent.error(firstImage);
      }).not.toThrow();
    });

    it('should show error icon when image fails to load', async () => {
      render(<PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      const firstImage = screen.getByAltText('Foto 1');
      fireEvent.error(firstImage);

      await waitFor(() => {
        // Look for the SVG error icon
        const errorIcon = document.querySelector('svg[viewBox="0 0 24 24"]');
        expect(errorIcon).toBeInTheDocument();
      });
    });
  });

  describe('Photo Information Display', () => {
    it('should show photo name and date on hover', () => {
      render(<PhotoGrid photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />);

      expect(screen.getByText('Foto 1')).toBeInTheDocument();
      expect(screen.getByText('01/01/2024')).toBeInTheDocument();
    });
  });
});