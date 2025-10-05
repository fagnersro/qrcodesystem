/**
 * Integration tests for image upload and visualization flow
 * Tests complete image handling from upload to gallery display
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MaintenancePhotoManager } from '@/app/store/[id]/components/MaintenancePhotoManager';
import { PhotoGallery } from '@/components/ui/photo-gallery';
import { ImageModal } from '@/app/store/[id]/components/ImageModal';
import { SWRProvider } from '@/providers/SWRProvider';

// Mock Supabase storage
jest.mock('@/lib/supabase/client', () => ({
  supabase: {
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(() => Promise.resolve({
          data: { path: 'maintenance-photos/test-image.jpg' },
          error: null
        })),
        getPublicUrl: jest.fn(() => ({
          data: { publicUrl: 'https://example.com/test-image.jpg' }
        })),
        remove: jest.fn(() => Promise.resolve({ error: null }))
      }))
    },
    from: jest.fn(() => ({
      insert: jest.fn(() => Promise.resolve({
        data: [{
          id: 'photo-1',
          maintenance_id: 'maint-1',
          photo_url: 'https://example.com/test-image.jpg',
          photo_name: 'test-image.jpg'
        }],
        error: null
      })),
      select: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({
          data: [
            {
              id: 'photo-1',
              maintenance_id: 'maint-1',
              photo_url: 'https://example.com/test-image.jpg',
              photo_name: 'test-image.jpg',
              created_at: '2024-01-01T00:00:00Z'
            }
          ],
          error: null
        }))
      })),
      delete: jest.fn(() => Promise.resolve({ error: null }))
    }))
  }
}));

// Mock file reading
global.FileReader = class {
  readAsDataURL = jest.fn();
  result = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=';
  onload = null;
  onerror = null;
  
  constructor() {
    setTimeout(() => {
      if (this.onload) {
        this.onload({ target: this } as any);
      }
    }, 100);
  }
};

// Mock URL.createObjectURL
global.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = jest.fn();

describe('Image Upload and Visualization Integration', () => {
  const mockMaintenanceId = 'maint-1';
  
  const renderWithProviders = (component: React.ReactElement) => {
    return render(
      <SWRProvider>
        {component}
      </SWRProvider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Complete Upload Flow', () => {
    it('should handle full image upload process', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(
        <MaintenancePhotoManager maintenanceId={mockMaintenanceId} />
      );

      // Create mock file
      const file = new File(['test image content'], 'test-image.jpg', {
        type: 'image/jpeg'
      });

      // Find file input
      const fileInput = screen.getByLabelText(/upload photo/i);
      
      // Upload file
      await user.upload(fileInput, file);

      // Verify upload progress indicator
      await waitFor(() => {
        expect(screen.getByText(/uploading/i)).toBeInTheDocument();
      });

      // Wait for upload completion
      await waitFor(() => {
        expect(screen.getByText(/upload successful/i)).toBeInTheDocument();
      });

      // Verify image appears in gallery
      await waitFor(() => {
        expect(screen.getByAltText('test-image.jpg')).toBeInTheDocument();
      });
    });

    it('should handle multiple file uploads', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(
        <MaintenancePhotoManager maintenanceId={mockMaintenanceId} />
      );

      // Create multiple mock files
      const files = [
        new File(['image 1'], 'image1.jpg', { type: 'image/jpeg' }),
        new File(['image 2'], 'image2.jpg', { type: 'image/jpeg' }),
        new File(['image 3'], 'image3.jpg', { type: 'image/jpeg' })
      ];

      const fileInput = screen.getByLabelText(/upload photo/i);
      
      // Upload multiple files
      await user.upload(fileInput, files);

      // Verify batch upload progress
      await waitFor(() => {
        expect(screen.getByText(/uploading 3 files/i)).toBeInTheDocument();
      });

      // Wait for all uploads to complete
      await waitFor(() => {
        expect(screen.getByText(/3 files uploaded successfully/i)).toBeInTheDocument();
      });
    });

    it('should handle upload errors gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock upload failure
      jest.doMock('@/lib/supabase/client', () => ({
        supabase: {
          storage: {
            from: jest.fn(() => ({
              upload: jest.fn(() => Promise.resolve({
                data: null,
                error: { message: 'Upload failed' }
              }))
            }))
          }
        }
      }));

      renderWithProviders(
        <MaintenancePhotoManager maintenanceId={mockMaintenanceId} />
      );

      const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const fileInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(fileInput, file);

      // Verify error message
      await waitFor(() => {
        expect(screen.getByText(/upload failed/i)).toBeInTheDocument();
      });

      // Verify retry option
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });
  });

  describe('Gallery Visualization', () => {
    const mockPhotos = [
      {
        id: 'photo-1',
        photo_url: 'https://example.com/image1.jpg',
        photo_name: 'image1.jpg',
        created_at: '2024-01-01T00:00:00Z'
      },
      {
        id: 'photo-2',
        photo_url: 'https://example.com/image2.jpg',
        photo_name: 'image2.jpg',
        created_at: '2024-01-02T00:00:00Z'
      }
    ];

    it('should display photos in gallery grid', async () => {
      renderWithProviders(
        <PhotoGallery photos={mockPhotos} onPhotoClick={jest.fn()} />
      );

      // Verify all photos are displayed
      await waitFor(() => {
        expect(screen.getByAltText('image1.jpg')).toBeInTheDocument();
        expect(screen.getByAltText('image2.jpg')).toBeInTheDocument();
      });

      // Verify grid layout
      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('grid');
    });

    it('should handle photo click and modal opening', async () => {
      const user = userEvent.setup();
      const mockOnPhotoClick = jest.fn();
      
      renderWithProviders(
        <PhotoGallery photos={mockPhotos} onPhotoClick={mockOnPhotoClick} />
      );

      // Click on first photo
      const firstPhoto = screen.getByAltText('image1.jpg');
      await user.click(firstPhoto);

      // Verify click handler called
      expect(mockOnPhotoClick).toHaveBeenCalledWith(mockPhotos[0]);
    });

    it('should support keyboard navigation in gallery', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(
        <PhotoGallery photos={mockPhotos} onPhotoClick={jest.fn()} />
      );

      const firstPhoto = screen.getByAltText('image1.jpg');
      
      // Focus first photo
      firstPhoto.focus();
      
      // Navigate with arrow keys
      await user.keyboard('{ArrowRight}');
      
      // Verify focus moved to second photo
      expect(screen.getByAltText('image2.jpg')).toHaveFocus();
    });
  });

  describe('Image Modal Functionality', () => {
    const mockPhoto = {
      id: 'photo-1',
      photo_url: 'https://example.com/image1.jpg',
      photo_name: 'image1.jpg',
      created_at: '2024-01-01T00:00:00Z'
    };

    it('should open modal with full-size image', async () => {
      const user = userEvent.setup();
      const mockOnClose = jest.fn();
      
      renderWithProviders(
        <ImageModal 
          photo={mockPhoto} 
          isOpen={true} 
          onClose={mockOnClose}
        />
      );

      // Verify modal is open
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      
      // Verify full-size image
      const fullImage = screen.getByAltText('image1.jpg');
      expect(fullImage).toHaveAttribute('src', mockPhoto.photo_url);
    });

    it('should close modal on escape key', async () => {
      const user = userEvent.setup();
      const mockOnClose = jest.fn();
      
      renderWithProviders(
        <ImageModal 
          photo={mockPhoto} 
          isOpen={true} 
          onClose={mockOnClose}
        />
      );

      // Press escape key
      await user.keyboard('{Escape}');
      
      // Verify close handler called
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should support zoom functionality', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(
        <ImageModal 
          photo={mockPhoto} 
          isOpen={true} 
          onClose={jest.fn()}
        />
      );

      // Find zoom controls
      const zoomInButton = screen.getByRole('button', { name: /zoom in/i });
      const zoomOutButton = screen.getByRole('button', { name: /zoom out/i });
      
      // Test zoom in
      await user.click(zoomInButton);
      
      const image = screen.getByAltText('image1.jpg');
      expect(image).toHaveStyle('transform: scale(1.5)');
      
      // Test zoom out
      await user.click(zoomOutButton);
      expect(image).toHaveStyle('transform: scale(1)');
    });
  });

  describe('Responsive Image Handling', () => {
    it('should adapt gallery layout for mobile', async () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      const mockPhotos = [
        { id: '1', photo_url: 'url1.jpg', photo_name: 'img1.jpg', created_at: '2024-01-01' },
        { id: '2', photo_url: 'url2.jpg', photo_name: 'img2.jpg', created_at: '2024-01-02' }
      ];

      renderWithProviders(
        <PhotoGallery photos={mockPhotos} onPhotoClick={jest.fn()} />
      );

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('grid-cols-2'); // Mobile: 2 columns
    });

    it('should use desktop layout for larger screens', async () => {
      // Mock desktop viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      const mockPhotos = [
        { id: '1', photo_url: 'url1.jpg', photo_name: 'img1.jpg', created_at: '2024-01-01' },
        { id: '2', photo_url: 'url2.jpg', photo_name: 'img2.jpg', created_at: '2024-01-02' }
      ];

      renderWithProviders(
        <PhotoGallery photos={mockPhotos} onPhotoClick={jest.fn()} />
      );

      const gallery = screen.getByTestId('photo-gallery');
      expect(gallery).toHaveClass('grid-cols-4'); // Desktop: 4 columns
    });
  });

  describe('Image Optimization and Performance', () => {
    it('should lazy load images in gallery', async () => {
      const mockPhotos = Array.from({ length: 20 }, (_, i) => ({
        id: `photo-${i}`,
        photo_url: `https://example.com/image${i}.jpg`,
        photo_name: `image${i}.jpg`,
        created_at: '2024-01-01T00:00:00Z'
      }));

      renderWithProviders(
        <PhotoGallery photos={mockPhotos} onPhotoClick={jest.fn()} />
      );

      // Verify only visible images are loaded initially
      const images = screen.getAllByRole('img');
      const visibleImages = images.filter(img => 
        img.getAttribute('loading') !== 'lazy'
      );
      
      expect(visibleImages.length).toBeLessThan(mockPhotos.length);
    });

    it('should compress images before upload', async () => {
      const user = userEvent.setup();
      
      renderWithProviders(
        <MaintenancePhotoManager maintenanceId={mockMaintenanceId} />
      );

      // Create large mock file
      const largeFile = new File(['x'.repeat(5000000)], 'large-image.jpg', {
        type: 'image/jpeg'
      });

      const fileInput = screen.getByLabelText(/upload photo/i);
      await user.upload(fileInput, largeFile);

      // Verify compression indicator
      await waitFor(() => {
        expect(screen.getByText(/compressing image/i)).toBeInTheDocument();
      });
    });
  });
});