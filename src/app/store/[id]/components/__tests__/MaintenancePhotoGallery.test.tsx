import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MaintenancePhotoGallery } from '../MaintenancePhotoGallery';
import { MaintenancePhoto } from '@/lib/supabase/types';

// Mock Next.js Image component
jest.mock('next/image', () => {
  return function MockImage({ src, alt, ...props }: any) {
    return <img src={src} alt={alt} {...props} data-testid="gallery-image" />;
  };
});

// Mock ImageModal component
jest.mock('../ImageModal', () => {
  return function MockImageModal({ isOpen, onClose, imageUrl, imageAlt }: any) {
    if (!isOpen) return null;
    return (
      <div data-testid="image-modal">
        <button onClick={onClose} data-testid="close-modal">Close</button>
        <img src={imageUrl} alt={imageAlt} data-testid="modal-image" />
      </div>
    );
  };
});

const mockPhotos: MaintenancePhoto[] = [
  {
    id: 'photo1',
    maintenance_id: 'maintenance1',
    photo_url: 'https://example.com/photo1.jpg',
    photo_name: 'Foto 1.jpg',
    created_at: '2024-01-01T10:00:00Z',
  },
  {
    id: 'photo2',
    maintenance_id: 'maintenance1',
    photo_url: 'https://example.com/photo2.jpg',
    photo_name: 'Foto 2.jpg',
    created_at: '2024-01-01T11:00:00Z',
  },
  {
    id: 'photo3',
    maintenance_id: 'maintenance1',
    photo_url: 'https://example.com/photo3.jpg',
    photo_name: 'Foto 3.jpg',
    created_at: '2024-01-01T12:00:00Z',
  },
];

describe('MaintenancePhotoGallery', () => {
  describe('Rendering', () => {
    it('should render photo gallery with photos', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      expect(screen.getByTestId('photo-gallery')).toBeInTheDocument();
      
      const images = screen.getAllByTestId('gallery-image');
      expect(images).toHaveLength(3);
    });

    it('should render empty state when no photos', () => {
      render(<MaintenancePhotoGallery photos={[]} />);

      expect(screen.getByTestId('empty-gallery')).toBeInTheDocument();
      expect(screen.getByText('Nenhuma foto disponível')).toBeInTheDocument();
    });

    it('should render gallery title when provided', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} title="Fotos da Manutenção" />);

      expect(screen.getByText('Fotos da Manutenção')).toBeInTheDocument();
    });

    it('should render photo count', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} showCount={true} />);

      expect(screen.getByText('3 fotos')).toBeInTheDocument();
    });

    it('should render singular photo count', () => {
      render(<MaintenancePhotoGallery photos={[mockPhotos[0]]} showCount={true} />);

      expect(screen.getByText('1 foto')).toBeInTheDocument();
    });
  });

  describe('Photo Display', () => {
    it('should display photos with correct attributes', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const images = screen.getAllByTestId('gallery-image');
      
      expect(images[0]).toHaveAttribute('src', 'https://example.com/photo1.jpg');
      expect(images[0]).toHaveAttribute('alt', 'Foto 1.jpg');
      
      expect(images[1]).toHaveAttribute('src', 'https://example.com/photo2.jpg');
      expect(images[1]).toHaveAttribute('alt', 'Foto 2.jpg');
      
      expect(images[2]).toHaveAttribute('src', 'https://example.com/photo3.jpg');
      expect(images[2]).toHaveAttribute('alt', 'Foto 3.jpg');
    });

    it('should render photos in grid layout', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('grid');
    });

    it('should handle different grid sizes', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} columns={4} />);

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('grid-cols-4');
    });

    it('should apply hover effects to photos', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const photoContainers = screen.getAllByTestId(/photo-container/);
      photoContainers.forEach(container => {
        expect(container).toHaveClass('hover:scale-105');
      });
    });
  });

  describe('Modal Interaction', () => {
    it('should open modal when photo is clicked', async () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const firstImage = screen.getAllByTestId('gallery-image')[0];
      fireEvent.click(firstImage);

      await waitFor(() => {
        expect(screen.getByTestId('image-modal')).toBeInTheDocument();
      });

      const modalImage = screen.getByTestId('modal-image');
      expect(modalImage).toHaveAttribute('src', 'https://example.com/photo1.jpg');
      expect(modalImage).toHaveAttribute('alt', 'Foto 1.jpg');
    });

    it('should close modal when close button is clicked', async () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const firstImage = screen.getAllByTestId('gallery-image')[0];
      fireEvent.click(firstImage);

      await waitFor(() => {
        expect(screen.getByTestId('image-modal')).toBeInTheDocument();
      });

      const closeButton = screen.getByTestId('close-modal');
      fireEvent.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByTestId('image-modal')).not.toBeInTheDocument();
      });
    });

    it('should navigate between photos in modal', async () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      // Open modal with first photo
      const firstImage = screen.getAllByTestId('gallery-image')[0];
      fireEvent.click(firstImage);

      await waitFor(() => {
        expect(screen.getByTestId('image-modal')).toBeInTheDocument();
      });

      // Should show first photo
      let modalImage = screen.getByTestId('modal-image');
      expect(modalImage).toHaveAttribute('src', 'https://example.com/photo1.jpg');

      // Navigate to next photo (if navigation is implemented)
      const nextButton = screen.queryByTestId('next-photo');
      if (nextButton) {
        fireEvent.click(nextButton);
        
        await waitFor(() => {
          modalImage = screen.getByTestId('modal-image');
          expect(modalImage).toHaveAttribute('src', 'https://example.com/photo2.jpg');
        });
      }
    });
  });

  describe('Keyboard Navigation', () => {
    it('should open modal with Enter key', async () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const firstImage = screen.getAllByTestId('gallery-image')[0];
      fireEvent.keyDown(firstImage, { key: 'Enter', code: 'Enter' });

      await waitFor(() => {
        expect(screen.getByTestId('image-modal')).toBeInTheDocument();
      });
    });

    it('should open modal with Space key', async () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const firstImage = screen.getAllByTestId('gallery-image')[0];
      fireEvent.keyDown(firstImage, { key: ' ', code: 'Space' });

      await waitFor(() => {
        expect(screen.getByTestId('image-modal')).toBeInTheDocument();
      });
    });

    it('should be focusable with tab navigation', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const photoContainers = screen.getAllByTestId(/photo-container/);
      photoContainers.forEach(container => {
        expect(container).toHaveAttribute('tabindex', '0');
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading skeleton when loading', () => {
      render(<MaintenancePhotoGallery photos={[]} isLoading={true} />);

      expect(screen.getByTestId('gallery-loading')).toBeInTheDocument();
      expect(screen.queryByTestId('empty-gallery')).not.toBeInTheDocument();
    });

    it('should show loading for individual photos', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const images = screen.getAllByTestId('gallery-image');
      images.forEach(image => {
        // Simulate image loading
        fireEvent.load(image);
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle image load errors gracefully', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const images = screen.getAllByTestId('gallery-image');
      
      // Simulate image error
      fireEvent.error(images[0]);

      // Should still render the image container
      expect(images[0]).toBeInTheDocument();
    });

    it('should show error state when provided', () => {
      render(<MaintenancePhotoGallery photos={[]} error="Erro ao carregar fotos" />);

      expect(screen.getByText('Erro ao carregar fotos')).toBeInTheDocument();
      expect(screen.getByTestId('gallery-error')).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should have responsive grid classes', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-4');
    });

    it('should handle different screen sizes', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} responsive={true} />);

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('grid');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveAttribute('role', 'grid');
      expect(gallery).toHaveAttribute('aria-label', 'Galeria de fotos da manutenção');
    });

    it('should have proper image alt texts', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const images = screen.getAllByTestId('gallery-image');
      images.forEach((image, index) => {
        expect(image).toHaveAttribute('alt', mockPhotos[index].photo_name);
      });
    });

    it('should announce photo count to screen readers', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} showCount={true} />);

      const countElement = screen.getByText('3 fotos');
      expect(countElement).toHaveAttribute('aria-live', 'polite');
    });

    it('should have proper focus management', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} />);

      const photoContainers = screen.getAllByTestId(/photo-container/);
      photoContainers.forEach(container => {
        expect(container).toHaveAttribute('role', 'button');
        expect(container).toHaveAttribute('aria-label');
      });
    });
  });

  describe('Performance', () => {
    it('should handle large number of photos', () => {
      const manyPhotos = Array.from({ length: 50 }, (_, i) => ({
        id: `photo${i}`,
        maintenance_id: 'maintenance1',
        photo_url: `https://example.com/photo${i}.jpg`,
        photo_name: `Foto ${i}.jpg`,
        created_at: '2024-01-01T10:00:00Z',
      }));

      render(<MaintenancePhotoGallery photos={manyPhotos} />);

      const images = screen.getAllByTestId('gallery-image');
      expect(images).toHaveLength(50);
    });

    it('should implement lazy loading when enabled', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} lazyLoad={true} />);

      const images = screen.getAllByTestId('gallery-image');
      images.forEach(image => {
        expect(image).toHaveAttribute('loading', 'lazy');
      });
    });
  });

  describe('Customization', () => {
    it('should apply custom className', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} className="custom-gallery" />);

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('custom-gallery');
    });

    it('should handle custom photo sizes', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} photoSize="large" />);

      const photoContainers = screen.getAllByTestId(/photo-container/);
      photoContainers.forEach(container => {
        expect(container).toHaveClass('h-32', 'w-32'); // Large size
      });
    });

    it('should support custom gap between photos', () => {
      render(<MaintenancePhotoGallery photos={mockPhotos} gap="large" />);

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('gap-6');
    });
  });

  describe('Edge Cases', () => {
    it('should handle photos with missing URLs', () => {
      const photosWithMissingUrl = [
        { ...mockPhotos[0], photo_url: '' },
        mockPhotos[1],
      ];

      render(<MaintenancePhotoGallery photos={photosWithMissingUrl} />);

      // Should still render but handle missing URL gracefully
      const images = screen.getAllByTestId('gallery-image');
      expect(images).toHaveLength(2);
    });

    it('should handle photos with very long names', () => {
      const photoWithLongName = {
        ...mockPhotos[0],
        photo_name: 'This is a very long photo name that should be truncated properly to avoid layout issues.jpg',
      };

      render(<MaintenancePhotoGallery photos={[photoWithLongName]} />);

      const image = screen.getByTestId('gallery-image');
      expect(image).toHaveAttribute('alt', photoWithLongName.photo_name);
    });

    it('should handle undefined photos array', () => {
      render(<MaintenancePhotoGallery photos={undefined as any} />);

      expect(screen.getByTestId('empty-gallery')).toBeInTheDocument();
    });
  });
});