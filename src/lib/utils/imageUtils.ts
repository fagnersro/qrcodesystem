/**
 * Image utility functions for handling file operations, validation, and optimization
 */

export interface ImageFile {
  file: File;
  preview: string;
  id: string;
}

export interface ImageUploadOptions {
  maxFiles?: number;
  maxSize?: number; // in bytes
  allowedTypes?: string[];
  compress?: boolean;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

export const DEFAULT_IMAGE_OPTIONS: Required<ImageUploadOptions> = {
  maxFiles: 10,
  maxSize: 5 * 1024 * 1024, // 5MB
  allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  compress: true,
  maxWidth: 1920,
  maxHeight: 1080,
  quality: 0.8,
};

/**
 * Create preview URLs for image files
 */
export function createImagePreviews(files: File[]): ImageFile[] {
  return files.map((file) => ({
    file,
    preview: URL.createObjectURL(file),
    id: `${file.name}-${file.size}-${file.lastModified}`,
  }));
}

/**
 * Clean up preview URLs to prevent memory leaks
 */
export function cleanupImagePreviews(imageFiles: ImageFile[]): void {
  imageFiles.forEach((imageFile) => {
    URL.revokeObjectURL(imageFile.preview);
  });
}

/**
 * Validate image files against options
 */
export function validateImageFiles(
  files: File[],
  options: ImageUploadOptions = {}
): { valid: File[]; invalid: { file: File; error: string }[] } {
  const opts = { ...DEFAULT_IMAGE_OPTIONS, ...options };
  const valid: File[] = [];
  const invalid: { file: File; error: string }[] = [];

  // Check total number of files
  if (files.length > opts.maxFiles) {
    files.slice(opts.maxFiles).forEach((file) => {
      invalid.push({
        file,
        error: `Máximo de ${opts.maxFiles} arquivos permitidos`,
      });
    });
    files = files.slice(0, opts.maxFiles);
  }

  files.forEach((file) => {
    // Check file size
    if (file.size > opts.maxSize) {
      invalid.push({
        file,
        error: `Arquivo muito grande. Máximo: ${formatFileSize(opts.maxSize)}`,
      });
      return;
    }

    // Check file type
    if (!opts.allowedTypes.includes(file.type)) {
      invalid.push({
        file,
        error: `Tipo não suportado. Permitidos: ${opts.allowedTypes.join(', ')}`,
      });
      return;
    }

    valid.push(file);
  });

  return { valid, invalid };
}

/**
 * Format file size in human readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Compress image file using canvas
 */
export async function compressImage(
  file: File,
  options: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
  } = {}
): Promise<File> {
  const { maxWidth = 1920, maxHeight = 1080, quality = 0.8 } = options;

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      try {
        // Calculate new dimensions maintaining aspect ratio
        let { width, height } = img;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }

        // Set canvas dimensions
        canvas.width = width;
        canvas.height = height;

        // Draw image with new dimensions
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Convert to blob with compression
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              reject(new Error('Falha na compressão da imagem'));
            }
          },
          file.type,
          quality
        );
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => reject(new Error('Falha ao carregar imagem'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Batch compress multiple images
 */
export async function compressImages(
  files: File[],
  options: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
  } = {}
): Promise<File[]> {
  const compressionPromises = files.map((file) => compressImage(file, options));
  return Promise.all(compressionPromises);
}

/**
 * Get image dimensions
 */
export async function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    
    img.onerror = () => reject(new Error('Falha ao carregar imagem'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Create thumbnail from image file
 */
export async function createThumbnail(
  file: File,
  size: number = 150
): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      try {
        // Set canvas to square thumbnail size
        canvas.width = size;
        canvas.height = size;

        // Calculate crop dimensions to maintain aspect ratio
        const { width, height } = img;
        const minDimension = Math.min(width, height);
        const cropX = (width - minDimension) / 2;
        const cropY = (height - minDimension) / 2;

        // Draw cropped and scaled image
        ctx?.drawImage(
          img,
          cropX, cropY, minDimension, minDimension,
          0, 0, size, size
        );

        // Convert to data URL
        const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.7);
        resolve(thumbnailUrl);
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => reject(new Error('Falha ao criar thumbnail'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Check if file is an image
 */
export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

/**
 * Generate unique filename with timestamp
 */
export function generateUniqueFileName(originalName: string): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const extension = originalName.split('.').pop();
  const nameWithoutExtension = originalName.replace(/\.[^/.]+$/, '');
  const sanitizedName = nameWithoutExtension.replace(/[^a-zA-Z0-9]/g, '_');
  
  return `${sanitizedName}_${timestamp}_${randomSuffix}.${extension}`;
}

/**
 * Convert file to base64 string
 */
export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha na conversão para base64'));
      }
    };
    
    reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}

/**
 * Download image from URL as file
 */
export async function downloadImageAsFile(url: string, filename: string): Promise<File> {
  const response = await fetch(url);
  const blob = await response.blob();
  return new File([blob], filename, { type: blob.type });
}