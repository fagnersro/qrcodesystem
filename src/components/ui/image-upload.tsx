'use client';

import { useState, useRef, useCallback } from 'react';
import { 
  ImageFile, 
  createImagePreviews, 
  cleanupImagePreviews, 
  validateImageFiles,
  formatFileSize,
  ImageUploadOptions,
  DEFAULT_IMAGE_OPTIONS
} from '@/lib/utils/imageUtils';

interface ImageUploadProps {
  onFilesSelected: (files: File[]) => void;
  onFilesRemoved?: (files: File[]) => void;
  options?: ImageUploadOptions;
  disabled?: boolean;
  className?: string;
  multiple?: boolean;
  showPreviews?: boolean;
  accept?: string;
}

export function ImageUpload({
  onFilesSelected,
  onFilesRemoved,
  options = {},
  disabled = false,
  className = '',
  multiple = true,
  showPreviews = true,
  accept = 'image/*',
}: ImageUploadProps) {
  const [selectedImages, setSelectedImages] = useState<ImageFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const opts = { ...DEFAULT_IMAGE_OPTIONS, ...options };

  const handleFileSelection = useCallback((files: File[]) => {
    const { valid, invalid } = validateImageFiles(files, opts);
    
    // Set errors for invalid files
    const newErrors = invalid.map(({ file, error }) => `${file.name}: ${error}`);
    setErrors(newErrors);

    if (valid.length > 0) {
      // Clean up previous previews
      cleanupImagePreviews(selectedImages);
      
      // Create new previews
      const newImageFiles = createImagePreviews(valid);
      setSelectedImages(newImageFiles);
      
      // Notify parent
      onFilesSelected(valid);
    }
  }, [opts, selectedImages, onFilesSelected]);

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      handleFileSelection(files);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    if (!disabled) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
    
    if (disabled) return;

    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelection(files);
    }
  };

  const handleRemoveImage = (imageId: string) => {
    const imageToRemove = selectedImages.find(img => img.id === imageId);
    if (imageToRemove) {
      // Clean up preview URL
      URL.revokeObjectURL(imageToRemove.preview);
      
      // Update state
      const updatedImages = selectedImages.filter(img => img.id !== imageId);
      setSelectedImages(updatedImages);
      
      // Notify parent
      if (onFilesRemoved) {
        onFilesRemoved([imageToRemove.file]);
      }
    }
  };

  const handleClearAll = () => {
    // Clean up all preview URLs
    cleanupImagePreviews(selectedImages);
    
    // Clear state
    setSelectedImages([]);
    setErrors([]);
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    // Notify parent
    if (onFilesRemoved && selectedImages.length > 0) {
      onFilesRemoved(selectedImages.map(img => img.file));
    }
  };

  const openFileDialog = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload Area */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center transition-colors
          ${isDragOver 
            ? 'border-blue-400 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={openFileDialog}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileInputChange}
          disabled={disabled}
          className="hidden"
        />

        <div className="space-y-2">
          <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          
          <div className="text-sm text-gray-600">
            <span className="font-medium text-blue-600">Clique para selecionar</span> ou arraste imagens aqui
          </div>
          
          <div className="text-xs text-gray-500">
            {multiple ? `Até ${opts.maxFiles} arquivos` : '1 arquivo'} • 
            Máximo {formatFileSize(opts.maxSize)} cada • 
            {opts.allowedTypes.join(', ')}
          </div>
        </div>
      </div>

      {/* Errors */}
      {errors.length > 0 && (
        <div className="space-y-1">
          {errors.map((error, index) => (
            <div key={index} className="text-sm text-red-600 bg-red-50 p-2 rounded">
              {error}
            </div>
          ))}
        </div>
      )}

      {/* Preview */}
      {showPreviews && selectedImages.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-900">
              Imagens selecionadas ({selectedImages.length})
            </h4>
            <button
              onClick={handleClearAll}
              className="text-sm text-red-600 hover:text-red-800"
              disabled={disabled}
            >
              Remover todas
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {selectedImages.map((imageFile) => (
              <div key={imageFile.id} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden border border-gray-200">
                  <img
                    src={imageFile.preview}
                    alt={imageFile.file.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveImage(imageFile.id);
                  }}
                  disabled={disabled}
                  className="
                    absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white 
                    rounded-full flex items-center justify-center text-xs
                    opacity-0 group-hover:opacity-100 transition-opacity
                    hover:bg-red-600 disabled:opacity-50
                  "
                >
                  ×
                </button>

                {/* File info */}
                <div className="mt-1 text-xs text-gray-600 truncate">
                  {imageFile.file.name}
                </div>
                <div className="text-xs text-gray-500">
                  {formatFileSize(imageFile.file.size)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface ImageUploadButtonProps {
  onFilesSelected: (files: File[]) => void;
  options?: ImageUploadOptions;
  disabled?: boolean;
  className?: string;
  multiple?: boolean;
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline';
}

export function ImageUploadButton({
  onFilesSelected,
  options = {},
  disabled = false,
  className = '',
  multiple = true,
  children,
  variant = 'primary',
}: ImageUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const opts = { ...DEFAULT_IMAGE_OPTIONS, ...options };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      const { valid } = validateImageFiles(files, opts);
      if (valid.length > 0) {
        onFilesSelected(valid);
      }
    }
  };

  const openFileDialog = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-gray-600 text-white hover:bg-gray-700',
    outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50',
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={handleFileInputChange}
        disabled={disabled}
        className="hidden"
      />
      
      <button
        onClick={openFileDialog}
        disabled={disabled}
        className={`
          inline-flex items-center px-4 py-2 text-sm font-medium rounded-md
          transition-colors disabled:opacity-50 disabled:cursor-not-allowed
          ${variants[variant]} ${className}
        `}
      >
        {children || (
          <>
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Adicionar Fotos
          </>
        )}
      </button>
    </>
  );
}