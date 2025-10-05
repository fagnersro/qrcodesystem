import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import { MaintenancePhotoUpload } from '../MaintenancePhotoUpload';

// Mock the storage service
jest.mock('@/lib/supabase/storage', () => ({
  StorageService: {
    validateFile: jest.fn(),
    compressImage: jest.fn(),
    uploadFile: jest.fn(),
    uploadFiles: jest.fn(),
    generateMaintenancePhotoPath: jest.fn(),
  },
}));

// Mock the maintenance service
jest.mock('@/lib/supabase/maintenances', () => ({
  MaintenanceService: {
    addMaintenancePhoto: jest.fn(),
  },
}));

import { StorageService } from '@/lib/supabase/storage';
import { MaintenanceService } from '@/lib/supabase/maintenances';

const mockStorageService = StorageService as jest.Mocked<typeof StorageService>;
const mockMaintenanceService = MaintenanceService as jest.Mocked<typeof MaintenanceService>;

// Mock File for testing
const createMockFile = (name: string, size: number = 1024, type: string = 'image/jpeg') => {
  const file = new File(['test'], name, { type, size });
  Object.defineProperty(file, 'size', { value: size });
  Object.defineProperty(file, 'type', { value: type });
  return file;
};

describe('MaintenancePhotoUpload', () => {
  const mockOnUploadComplete = jest.fn();
  const mockOnUploadError = jest.fn();
  const maintenanceId = 'maintenance-123';

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementations
    mockStorageService.validateFile.mockReturnValue({ valid: true });
    mockStorageService.compressImage.mockImplementation(async (file) => file);
    mockStorageService.generateMaintenancePhotoPath.mockReturnValue('path/to/photo.jpg');
    mockStorageService.uploadFile.mockResolvedValue({
      success: true,
      data: { path: 'path/to/photo.jpg', publicUrl: 'https://example.com/photo.jpg' },
      error: null,
    });
    mockMaintenanceService.addMaintenancePhoto.mockResolvedValue({
      success: true,
      data: {
        id: 'photo-123',
        maintenance_id: maintenanceId,
        photo_url: 'https://example.com/photo.jpg',
        photo_name: 'test.jpg',
        created_at: '2024-01-01T10:00:00Z',
      },
      error: null,
    });
  });

  describe('Rendering', () => {
    it('should render upload component', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      expect(screen.getByTestId('photo-upload')).toBeInTheDocument();
      expect(screen.getByText('Adicionar Fotos')).toBeInTheDocument();
    });

    it('should render drag and drop area', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      expect(screen.getByTestId('drop-zone')).toBeInTheDocument();
      expect(screen.getByText(/Arraste fotos aqui ou clique para selecionar/)).toBeInTheDocument();
    });

    it('should render file input', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const fileInput = screen.getByTestId('file-input');
      expect(fileInput).toBeInTheDocument();
      expect(fileInput).toHaveAttribute('type', 'file');
      expect(fileInput).toHaveAttribute('accept', 'image/*');
      expect(fileInput).toHaveAttribute('multiple');
    });

    it('should show upload guidelines', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      expect(screen.getByText(/Formatos suportados: JPG, PNG, WebP/)).toBeInTheDocument();
      expect(screen.getByText(/Tamanho máximo: 5MB por arquivo/)).toBeInTheDocument();
    });
  });

  describe('File Selection', () => {
    it('should handle file selection via input', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      expect(fileInput.files).toHaveLength(1);
      expect(fileInput.files?.[0]).toBe(file);
    });

    it('should handle multiple file selection', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const files = [
        createMockFile('test1.jpg'),
        createMockFile('test2.jpg'),
        createMockFile('test3.jpg'),
      ];
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, files);

      expect(fileInput.files).toHaveLength(3);
    });

    it('should show selected files preview', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByTestId('file-preview')).toBeInTheDocument();
        expect(screen.getByText('test.jpg')).toBeInTheDocument();
      });
    });
  });

  describe('Drag and Drop', () => {
    it('should handle drag enter', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const dropZone = screen.getByTestId('drop-zone');
      
      fireEvent.dragEnter(dropZone, {
        dataTransfer: {
          items: [{ kind: 'file', type: 'image/jpeg' }],
        },
      });

      expect(dropZone).toHaveClass('border-blue-500', 'bg-blue-50');
    });

    it('should handle drag leave', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const dropZone = screen.getByTestId('drop-zone');
      
      fireEvent.dragEnter(dropZone);
      fireEvent.dragLeave(dropZone);

      expect(dropZone).not.toHaveClass('border-blue-500', 'bg-blue-50');
    });

    it('should handle file drop', async () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const dropZone = screen.getByTestId('drop-zone');
      const file = createMockFile('dropped.jpg');
      
      fireEvent.drop(dropZone, {
        dataTransfer: {
          files: [file],
        },
      });

      await waitFor(() => {
        expect(screen.getByText('dropped.jpg')).toBeInTheDocument();
      });
    });

    it('should prevent default drag behaviors', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const dropZone = screen.getByTestId('drop-zone');
      
      const dragOverEvent = new Event('dragover', { bubbles: true });
      const preventDefaultSpy = jest.spyOn(dragOverEvent, 'preventDefault');
      
      fireEvent(dropZone, dragOverEvent);
      
      expect(preventDefaultSpy).toHaveBeenCalled();
    });
  });

  describe('File Validation', () => {
    it('should validate file types', async () => {
      mockStorageService.validateFile.mockReturnValue({
        valid: false,
        error: 'Tipo de arquivo não suportado',
      });

      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.pdf', 1024, 'application/pdf');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText('Tipo de arquivo não suportado')).toBeInTheDocument();
      });

      expect(mockOnUploadError).toHaveBeenCalledWith('Tipo de arquivo não suportado');
    });

    it('should validate file sizes', async () => {
      mockStorageService.validateFile.mockReturnValue({
        valid: false,
        error: 'Arquivo muito grande',
      });

      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('large.jpg', 10 * 1024 * 1024); // 10MB
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText('Arquivo muito grande')).toBeInTheDocument();
      });
    });

    it('should show validation errors for each invalid file', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      mockStorageService.validateFile
        .mockReturnValueOnce({ valid: true })
        .mockReturnValueOnce({ valid: false, error: 'Arquivo inválido' });

      const files = [
        createMockFile('valid.jpg'),
        createMockFile('invalid.txt', 1024, 'text/plain'),
      ];
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, files);

      await waitFor(() => {
        expect(screen.getByText('valid.jpg')).toBeInTheDocument();
        expect(screen.getByText('Arquivo inválido')).toBeInTheDocument();
      });
    });
  });

  describe('Upload Process', () => {
    it('should upload files successfully', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      const uploadButton = screen.getByText('Fazer Upload');
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(mockStorageService.uploadFile).toHaveBeenCalled();
        expect(mockMaintenanceService.addMaintenancePhoto).toHaveBeenCalled();
        expect(mockOnUploadComplete).toHaveBeenCalled();
      });
    });

    it('should show upload progress', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      const uploadButton = screen.getByText('Fazer Upload');
      fireEvent.click(uploadButton);

      expect(screen.getByText('Fazendo upload...')).toBeInTheDocument();
      expect(screen.getByTestId('upload-progress')).toBeInTheDocument();
    });

    it('should compress images before upload', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
          compressImages={true}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      const uploadButton = screen.getByText('Fazer Upload');
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(mockStorageService.compressImage).toHaveBeenCalledWith(file);
      });
    });

    it('should handle upload errors', async () => {
      mockStorageService.uploadFile.mockResolvedValue({
        success: false,
        data: null,
        error: 'Upload failed',
      });

      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      const uploadButton = screen.getByText('Fazer Upload');
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(screen.getByText('Upload failed')).toBeInTheDocument();
        expect(mockOnUploadError).toHaveBeenCalledWith('Upload failed');
      });
    });

    it('should handle database errors', async () => {
      mockMaintenanceService.addMaintenancePhoto.mockResolvedValue({
        success: false,
        data: null,
        error: 'Database error',
      });

      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      const uploadButton = screen.getByText('Fazer Upload');
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(screen.getByText('Database error')).toBeInTheDocument();
        expect(mockOnUploadError).toHaveBeenCalledWith('Database error');
      });
    });
  });

  describe('File Management', () => {
    it('should allow removing selected files', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText('test.jpg')).toBeInTheDocument();
      });

      const removeButton = screen.getByTestId('remove-file');
      fireEvent.click(removeButton);

      expect(screen.queryByText('test.jpg')).not.toBeInTheDocument();
    });

    it('should clear all files', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const files = [
        createMockFile('test1.jpg'),
        createMockFile('test2.jpg'),
      ];
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, files);

      await waitFor(() => {
        expect(screen.getByText('test1.jpg')).toBeInTheDocument();
        expect(screen.getByText('test2.jpg')).toBeInTheDocument();
      });

      const clearButton = screen.getByText('Limpar Tudo');
      fireEvent.click(clearButton);

      expect(screen.queryByText('test1.jpg')).not.toBeInTheDocument();
      expect(screen.queryByText('test2.jpg')).not.toBeInTheDocument();
    });

    it('should show file count', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const files = [
        createMockFile('test1.jpg'),
        createMockFile('test2.jpg'),
        createMockFile('test3.jpg'),
      ];
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, files);

      await waitFor(() => {
        expect(screen.getByText('3 arquivos selecionados')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const dropZone = screen.getByTestId('drop-zone');
      expect(dropZone).toHaveAttribute('role', 'button');
      expect(dropZone).toHaveAttribute('aria-label', 'Área para upload de fotos');

      const fileInput = screen.getByTestId('file-input');
      expect(fileInput).toHaveAttribute('aria-label', 'Selecionar arquivos de imagem');
    });

    it('should be keyboard accessible', () => {
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const dropZone = screen.getByTestId('drop-zone');
      expect(dropZone).toHaveAttribute('tabindex', '0');

      fireEvent.keyDown(dropZone, { key: 'Enter', code: 'Enter' });
      fireEvent.keyDown(dropZone, { key: ' ', code: 'Space' });
    });

    it('should announce upload status to screen readers', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      const uploadButton = screen.getByText('Fazer Upload');
      fireEvent.click(uploadButton);

      const statusElement = screen.getByTestId('upload-status');
      expect(statusElement).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty file selection', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const fileInput = screen.getByTestId('file-input');
      await user.upload(fileInput, []);

      const uploadButton = screen.queryByText('Fazer Upload');
      expect(uploadButton).not.toBeInTheDocument();
    });

    it('should handle network errors', async () => {
      mockStorageService.uploadFile.mockRejectedValue(new Error('Network error'));

      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const file = createMockFile('test.jpg');
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, file);

      const uploadButton = screen.getByText('Fazer Upload');
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(mockOnUploadError).toHaveBeenCalledWith(expect.stringContaining('Network error'));
      });
    });

    it('should handle maximum file limit', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
          maxFiles={2}
        />
      );

      const files = [
        createMockFile('test1.jpg'),
        createMockFile('test2.jpg'),
        createMockFile('test3.jpg'),
      ];
      const fileInput = screen.getByTestId('file-input');

      await user.upload(fileInput, files);

      await waitFor(() => {
        expect(screen.getByText(/Máximo de 2 arquivos permitidos/)).toBeInTheDocument();
      });
    });
  });

  describe('Performance', () => {
    it('should handle large file uploads efficiently', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const largeFile = createMockFile('large.jpg', 4 * 1024 * 1024); // 4MB
      const fileInput = screen.getByTestId('file-input');

      const startTime = performance.now();
      await user.upload(fileInput, largeFile);
      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(1000); // Should handle quickly
    });

    it('should debounce rapid file selections', async () => {
      const user = userEvent.setup();
      
      render(
        <MaintenancePhotoUpload
          maintenanceId={maintenanceId}
          onUploadComplete={mockOnUploadComplete}
          onUploadError={mockOnUploadError}
        />
      );

      const fileInput = screen.getByTestId('file-input');

      // Rapid file selections
      await user.upload(fileInput, createMockFile('test1.jpg'));
      await user.upload(fileInput, createMockFile('test2.jpg'));
      await user.upload(fileInput, createMockFile('test3.jpg'));

      // Should handle gracefully without errors
      expect(screen.getByTestId('file-preview')).toBeInTheDocument();
    });
  });
});