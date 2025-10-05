import { supabaseUntyped as supabase } from './client';
import { ApiResponse } from './types';

/**
 * Service for Supabase Storage operations
 * Handles file uploads, downloads, and management for maintenance photos
 */
export class StorageService {
  private static readonly BUCKET_NAME = 'maintenance-photos';
  private static readonly MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  private static readonly ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  /**
   * Upload a file to Supabase Storage
   */
  static async uploadFile(
    file: File,
    path: string,
    options: {
      cacheControl?: string;
      contentType?: string;
      upsert?: boolean;
    } = {}
  ): Promise<ApiResponse<{ path: string; publicUrl: string }>> {
    try {
      // Validate file size
      if (file.size > this.MAX_FILE_SIZE) {
        return {
          data: null,
          error: `Arquivo muito grande. Tamanho máximo: ${this.MAX_FILE_SIZE / (1024 * 1024)}MB`,
          success: false,
        };
      }

      // Validate file type
      if (!this.ALLOWED_TYPES.includes(file.type)) {
        return {
          data: null,
          error: `Tipo de arquivo não suportado. Tipos permitidos: ${this.ALLOWED_TYPES.join(', ')}`,
          success: false,
        };
      }

      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(path, file, {
          cacheControl: options.cacheControl || '3600',
          contentType: options.contentType || file.type,
          upsert: options.upsert || false,
        });

      if (error) {
        return {
          data: null,
          error: `Erro ao fazer upload: ${error.message}`,
          success: false,
        };
      }

      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(data.path);

      return {
        data: {
          path: data.path,
          publicUrl: publicUrlData.publicUrl,
        },
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Erro inesperado no upload: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        success: false,
      };
    }
  }

  /**
   * Upload multiple files
   */
  static async uploadFiles(
    files: File[],
    pathPrefix: string
  ): Promise<ApiResponse<{ path: string; publicUrl: string; fileName: string }[]>> {
    try {
      const uploadPromises = files.map(async (file, index) => {
        const timestamp = Date.now();
        const fileExtension = file.name.split('.').pop();
        const fileName = `${timestamp}_${index}.${fileExtension}`;
        const path = `${pathPrefix}/${fileName}`;

        const result = await this.uploadFile(file, path);
        
        if (!result.success || !result.data) {
          throw new Error(result.error || 'Erro no upload');
        }

        return {
          ...result.data,
          fileName: file.name,
        };
      });

      const results = await Promise.all(uploadPromises);

      return {
        data: results,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Erro no upload de múltiplos arquivos: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        success: false,
      };
    }
  }

  /**
   * Delete a file from storage
   */
  static async deleteFile(path: string): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([path]);

      if (error) {
        return {
          data: null,
          error: `Erro ao deletar arquivo: ${error.message}`,
          success: false,
        };
      }

      return {
        data: true,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Erro inesperado ao deletar arquivo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        success: false,
      };
    }
  }

  /**
   * Delete multiple files from storage
   */
  static async deleteFiles(paths: string[]): Promise<ApiResponse<boolean>> {
    try {
      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove(paths);

      if (error) {
        return {
          data: null,
          error: `Erro ao deletar arquivos: ${error.message}`,
          success: false,
        };
      }

      return {
        data: true,
        error: null,
        success: true,
      };
    } catch (error) {
      return {
        data: null,
        error: `Erro inesperado ao deletar arquivos: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        success: false,
      };
    }
  }

  /**
   * Get public URL for a file
   */
  static getPublicUrl(path: string): string {
    const { data } = supabase.storage
      .from(this.BUCKET_NAME)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  /**
   * Generate a unique file path for maintenance photos
   */
  static generateMaintenancePhotoPath(maintenanceId: string, fileName: string): string {
    const timestamp = Date.now();
    const fileExtension = fileName.split('.').pop();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    
    return `maintenances/${maintenanceId}/${timestamp}_${sanitizedFileName}`;
  }

  /**
   * Compress image file (basic client-side compression)
   */
  static async compressImage(
    file: File,
    maxWidth: number = 1920,
    maxHeight: number = 1080,
    quality: number = 0.8
  ): Promise<File> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions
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

        // Draw and compress
        ctx?.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file); // Return original if compression fails
            }
          },
          file.type,
          quality
        );
      };

      img.onerror = () => resolve(file); // Return original if loading fails
      img.src = URL.createObjectURL(file);
    });
  }

  /**
   * Validate file before upload
   */
  static validateFile(file: File): { valid: boolean; error?: string } {
    if (file.size > this.MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `Arquivo muito grande. Tamanho máximo: ${this.MAX_FILE_SIZE / (1024 * 1024)}MB`,
      };
    }

    if (!this.ALLOWED_TYPES.includes(file.type)) {
      return {
        valid: false,
        error: `Tipo de arquivo não suportado. Tipos permitidos: ${this.ALLOWED_TYPES.join(', ')}`,
      };
    }

    return { valid: true };
  }
}

// Export convenience functions
export const {
  uploadFile,
  uploadFiles,
  deleteFile,
  deleteFiles,
  getPublicUrl,
  generateMaintenancePhotoPath,
  compressImage,
  validateFile,
} = StorageService;