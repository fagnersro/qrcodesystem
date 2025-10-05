import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ImageUpload, ImageUploadButton } from '../image-upload';

// Mock the imageUtils module
jest.mock('@/lib/utils/imageUtils', () => ({
  createImagePreviews: jest.fn((files) => 
    files.map((file: File, index: number) => ({
      id: `preview-${index}`,
      file,
      preview: `blob:mock-url-${index}`,
    }))
  ),
  cleanupImagePreviews: jest.fn(),
  validateImageFiles: jest.fn((files) => ({
    valid: files.filter((f: File) => f.type.startsWith('image/')),
    invalid: files.filter((f: File) => !f.type.startsWith('image/')).map((f: File) => ({
      file: f,
      error: 'Tipo de arquivo não suportado',
    })),
  })),
  formatFileSize: jest.fn((size) => `${Math.round(size / 1024)}KB`),
  DEFAULT_IMAGE_OPTIONS: {
    maxSize: 5 * 1024 * 1024, // 5MB
    maxFiles: 10,
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
}));

// Mock URL.revokeObjectURL
global.URL.revokeObjectURL = jest.fn();

describe('ImageUpload', () => {
  const mockOnFilesSelected = jest.fn();
  const mockOnFilesRemoved = jest.fn();

  const createMockFile = (name: string, type: string, size: number = 1024) => {
    return new File(['mock content'], name, { type, size });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render upload area with instructions', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      expect(screen.getByText('Clique para selecionar')).toBeInTheDocument();
      expect(screen.getByText(/ou arraste imagens aqui/)).toBeInTheDocument();
      expect(screen.getByText(/Até 10 arquivos/)).toBeInTheDocument();
    });

    it('should render with custom className', () => {
      const { container } = render(
        <ImageUpload onFilesSelected={mockOnFilesSelected} className="custom-class" />
      );

      expect(container.firstChild).toHaveClass('custom-class');
    });

    it('should show single file mode when multiple is false', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} multiple={false} />);

      expect(screen.getByText(/1 arquivo/)).toBeInTheDocument();
    });

    it('should be disabled when disabled prop is true', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} disabled />);

      const uploadArea = document.querySelector('input[type="file"]')?.parentElement;
      expect(uploadArea).toHaveClass('opacity-50', 'cursor-not-allowed');
    });
  });

  describe('File Selection', () => {
    it('should handle file input change', async () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFiles = [
        createMockFile('test1.jpg', 'image/jpeg'),
        createMockFile('test2.png', 'image/png'),
      ];

      Object.defineProperty(fileInput, 'files', {
        value: mockFiles,
        writable: false,
      });

      fireEvent.change(fileInput);

      await waitFor(() => {
        expect(mockOnFilesSelected).toHaveBeenCalledWith(mockFiles);
      });
    });

    it('should open file dialog when upload area is clicked', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const clickSpy = jest.spyOn(fileInput, 'click');

      const uploadArea = fileInput.parentElement;
      fireEvent.click(uploadArea!);

      expect(clickSpy).toHaveBeenCalled();
    });

    it('should not open file dialog when disabled', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} disabled />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const clickSpy = jest.spyOn(fileInput, 'click');

      const uploadArea = fileInput.parentElement;
      fireEvent.click(uploadArea!);

      expect(clickSpy).not.toHaveBeenCalled();
    });
  });

  describe('Drag and Drop', () => {
    it('should handle drag over', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      const uploadArea = document.querySelector('input[type="file"]')?.parentElement;
      
      fireEvent.dragOver(uploadArea!, {
        dataTransfer: { files: [] },
      });

      expect(uploadArea).toHaveClass('border-blue-400', 'bg-blue-50');
    });

    it('should handle drag leave', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      const uploadArea = document.querySelector('input[type="file"]')?.parentElement;
      
      fireEvent.dragOver(uploadArea!, {
        dataTransfer: { files: [] },
      });
      
      fireEvent.dragLeave(uploadArea!, {
        dataTransfer: { files: [] },
      });

      expect(uploadArea).not.toHaveClass('border-blue-400', 'bg-blue-50');
    });

    it('should handle file drop', async () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      const uploadArea = document.querySelector('input[type="file"]')?.parentElement;
      const mockFiles = [createMockFile('dropped.jpg', 'image/jpeg')];

      fireEvent.drop(uploadArea!, {
        dataTransfer: { files: mockFiles },
      });

      await waitFor(() => {
        expect(mockOnFilesSelected).toHaveBeenCalledWith(mockFiles);
      });
    });

    it('should not handle drop when disabled', () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} disabled />);

      const uploadArea = document.querySelector('input[type="file"]')?.parentElement;
      const mockFiles = [createMockFile('dropped.jpg', 'image/jpeg')];

      fireEvent.drop(uploadArea!, {
        dataTransfer: { files: mockFiles },
      });

      expect(mockOnFilesSelected).not.toHaveBeenCalled();
    });
  });

  describe('File Previews', () => {
    it('should show previews when files are selected', async () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFiles = [createMockFile('test.jpg', 'image/jpeg')];

      Object.defineProperty(fileInput, 'files', {
        value: mockFiles,
        writable: false,
      });

      fireEvent.change(fileInput);

      await waitFor(() => {
        expect(screen.getByText('Imagens selecionadas (1)')).toBeInTheDocument();
        expect(screen.getByAltText('test.jpg')).toBeInTheDocument();
      });
    });

    it('should hide previews when showPreviews is false', async () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} showPreviews={false} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFiles = [createMockFile('test.jpg', 'image/jpeg')];

      Object.defineProperty(fileInput, 'files', {
        value: mockFiles,
        writable: false,
      });

      fireEvent.change(fileInput);

      await waitFor(() => {
        expect(mockOnFilesSelected).toHaveBeenCalled();
      });

      expect(screen.queryByText('Imagens selecionadas')).not.toBeInTheDocument();
    });

    it('should remove individual images', async () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} onFilesRemoved={mockOnFilesRemoved} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFiles = [createMockFile('test.jpg', 'image/jpeg')];

      Object.defineProperty(fileInput, 'files', {
        value: mockFiles,
        writable: false,
      });

      fireEvent.change(fileInput);

      await waitFor(() => {
        expect(screen.getByText('×')).toBeInTheDocument();
      });

      const removeButton = screen.getByText('×');
      fireEvent.click(removeButton);

      expect(mockOnFilesRemoved).toHaveBeenCalled();
      expect(global.URL.revokeObjectURL).toHaveBeenCalled();
    });

    it('should clear all images', async () => {
      render(<ImageUpload onFilesSelected={mockOnFilesSelected} onFilesRemoved={mockOnFilesRemoved} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFiles = [createMockFile('test.jpg', 'image/jpeg')];

      Object.defineProperty(fileInput, 'files', {
        value: mockFiles,
        writable: false,
      });

      fireEvent.change(fileInput);

      await waitFor(() => {
        expect(screen.getByText('Remover todas')).toBeInTheDocument();
      });

      const clearButton = screen.getByText('Remover todas');
      fireEvent.click(clearButton);

      expect(mockOnFilesRemoved).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should display validation errors', async () => {
      const { validateImageFiles } = require('@/lib/utils/imageUtils');
      validateImageFiles.mockReturnValue({
        valid: [],
        invalid: [
          { file: createMockFile('invalid.txt', 'text/plain'), error: 'Tipo de arquivo não suportado' },
        ],
      });

      render(<ImageUpload onFilesSelected={mockOnFilesSelected} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFiles = [createMockFile('invalid.txt', 'text/plain')];

      Object.defineProperty(fileInput, 'files', {
        value: mockFiles,
        writable: false,
      });

      fireEvent.change(fileInput);

      await waitFor(() => {
        expect(screen.getByText(/invalid.txt: Tipo de arquivo não suportado/)).toBeInTheDocument();
      });
    });
  });
});

describe('ImageUploadButton', () => {
  const mockOnFilesSelected = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render button with default text', () => {
      render(<ImageUploadButton onFilesSelected={mockOnFilesSelected} />);

      expect(screen.getByText('Adicionar Fotos')).toBeInTheDocument();
    });

    it('should render button with custom children', () => {
      render(
        <ImageUploadButton onFilesSelected={mockOnFilesSelected}>
          Custom Text
        </ImageUploadButton>
      );

      expect(screen.getByText('Custom Text')).toBeInTheDocument();
    });

    it('should apply variant styles', () => {
      const { rerender } = render(
        <ImageUploadButton onFilesSelected={mockOnFilesSelected} variant="primary" />
      );

      let button = screen.getByRole('button');
      expect(button).toHaveClass('bg-blue-600', 'text-white');

      rerender(<ImageUploadButton onFilesSelected={mockOnFilesSelected} variant="secondary" />);
      button = screen.getByRole('button');
      expect(button).toHaveClass('bg-gray-600', 'text-white');

      rerender(<ImageUploadButton onFilesSelected={mockOnFilesSelected} variant="outline" />);
      button = screen.getByRole('button');
      expect(button).toHaveClass('border', 'border-gray-300', 'text-gray-700');
    });

    it('should be disabled when disabled prop is true', () => {
      render(<ImageUploadButton onFilesSelected={mockOnFilesSelected} disabled />);

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveClass('disabled:opacity-50', 'disabled:cursor-not-allowed');
    });
  });

  describe('File Selection', () => {
    it('should open file dialog when clicked', () => {
      render(<ImageUploadButton onFilesSelected={mockOnFilesSelected} />);

      const button = screen.getByRole('button');
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const clickSpy = jest.spyOn(fileInput, 'click');

      fireEvent.click(button);

      expect(clickSpy).toHaveBeenCalled();
    });

    it('should handle file selection', () => {
      render(<ImageUploadButton onFilesSelected={mockOnFilesSelected} />);

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const mockFiles = [new File(['content'], 'test.jpg', { type: 'image/jpeg' })];

      Object.defineProperty(fileInput, 'files', {
        value: mockFiles,
        writable: false,
      });

      // Should not throw when handling file change
      expect(() => {
        fireEvent.change(fileInput);
      }).not.toThrow();
    });

    it('should not open file dialog when disabled', () => {
      render(<ImageUploadButton onFilesSelected={mockOnFilesSelected} disabled />);

      const button = screen.getByRole('button');
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const clickSpy = jest.spyOn(fileInput, 'click');

      fireEvent.click(button);

      expect(clickSpy).not.toHaveBeenCalled();
    });
  });
});