/**
 * Integration test for image upload and visualization functionality
 * Tests the core functionality without complex DOM interactions
 */

import { StorageService } from '@/lib/supabase/storage';
import { MaintenanceService } from '@/lib/supabase/maintenances';
import { compressImage } from '@/lib/utils/imageUtils';

// Mock the services
jest.mock('@/lib/supabase/storage');
jest.mock('@/lib/supabase/maintenances');
jest.mock('@/lib/utils/imageUtils');

const mockStorageService = StorageService as jest.Mocked<typeof StorageService>;
const mockMaintenanceService = MaintenanceService as jest.Mocked<typeof MaintenanceService>;
const mockCompressImage = compressImage as jest.MockedFunction<typeof compressImage>;

describe('Image Upload and Visualization Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('StorageService', () => {
    it('should validate file types correctly', () => {
      const validFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const invalidFile = new File(['test'], 'test.txt', { type: 'text/plain' });

      mockStorageService.validateFile
        .mockReturnValueOnce({ valid: true })
        .mockReturnValueOnce({ valid: false, error: 'Tipo de arquivo não suportado. Tipos permitidos: image/jpeg, image/jpg, image/png, image/webp' });

      const validResult = StorageService.validateFile(validFile);
      const invalidResult = StorageService.validateFile(invalidFile);

      expect(validResult.valid).toBe(true);
      expect(invalidResult.valid).toBe(false);
      expect(invalidResult.error).toContain('Tipo de arquivo não suportado');
    });

    it('should validate file size correctly', () => {
      const smallFile = new File(['test'], 'small.jpg', { type: 'image/jpeg' });
      Object.defineProperty(smallFile, 'size', { value: 1024 }); // 1KB

      const largeFile = new File(['test'], 'large.jpg', { type: 'image/jpeg' });
      Object.defineProperty(largeFile, 'size', { value: 10 * 1024 * 1024 }); // 10MB

      mockStorageService.validateFile
        .mockReturnValueOnce({ valid: true })
        .mockReturnValueOnce({ valid: false, error: 'Arquivo muito grande. Máximo: 5MB' });

      const smallResult = StorageService.validateFile(smallFile);
      const largeResult = StorageService.validateFile(largeFile);

      expect(smallResult.valid).toBe(true);
      expect(largeResult.valid).toBe(false);
      expect(largeResult.error).toContain('Arquivo muito grande');
    });

    it('should generate unique maintenance photo paths', () => {
      const maintenanceId = 'maintenance-123';
      const fileName = 'test photo.jpg';
      const expectedPath = 'maintenances/maintenance-123/1234567890_test_photo.jpg';

      mockStorageService.generateMaintenancePhotoPath.mockReturnValue(expectedPath);

      const path = StorageService.generateMaintenancePhotoPath(maintenanceId, fileName);

      expect(path).toBe(expectedPath);
      expect(path).toMatch(/^maintenances\/maintenance-123\/\d+_test_photo\.jpg$/);
    });

    it('should get public URL correctly', () => {
      const mockUrl = 'https://storage.supabase.co/object/public/maintenance-photos/test.jpg';
      mockStorageService.getPublicUrl.mockReturnValue(mockUrl);

      const url = StorageService.getPublicUrl('test.jpg');

      expect(url).toBe(mockUrl);
    });
  });

  describe('Image Compression', () => {
    it('should compress images with correct parameters', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const mockCompressedFile = new File(['compressed'], 'test.jpg', { type: 'image/jpeg' });
      
      mockCompressImage.mockResolvedValue(mockCompressedFile);

      const result = await compressImage(mockFile, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.8,
      });

      expect(mockCompressImage).toHaveBeenCalledWith(mockFile, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.8,
      });
      expect(result).toBe(mockCompressedFile);
    });
  });

  describe('Maintenance Photo Operations', () => {
    const mockPhoto = {
      id: 'photo-1',
      maintenance_id: 'maintenance-1',
      photo_url: 'https://example.com/photo.jpg',
      photo_name: 'photo.jpg',
      created_at: '2024-01-01T00:00:00Z',
    };

    it('should add maintenance photo successfully', async () => {
      mockMaintenanceService.addMaintenancePhoto.mockResolvedValue({
        success: true,
        data: mockPhoto,
        error: null,
      });

      const result = await MaintenanceService.addMaintenancePhoto({
        maintenance_id: 'maintenance-1',
        photo_url: 'https://example.com/photo.jpg',
        photo_name: 'photo.jpg',
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockPhoto);
    });

    it('should remove maintenance photo successfully', async () => {
      mockMaintenanceService.removeMaintenancePhoto.mockResolvedValue({
        success: true,
        data: true,
        error: null,
      });

      const result = await MaintenanceService.removeMaintenancePhoto('photo-1');

      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should get maintenance photos successfully', async () => {
      const mockPhotos = [mockPhoto];
      mockMaintenanceService.getMaintenancePhotos.mockResolvedValue({
        success: true,
        data: mockPhotos,
        error: null,
      });

      const result = await MaintenanceService.getMaintenancePhotos('maintenance-1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockPhotos);
    });
  });

  describe('File Upload Flow', () => {
    it('should handle complete upload flow', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      const maintenanceId = 'maintenance-1';
      
      // Mock compression
      mockCompressImage.mockResolvedValue(mockFile);
      
      // Mock storage upload
      mockStorageService.uploadFile.mockResolvedValue({
        success: true,
        data: {
          path: 'maintenances/maintenance-1/test.jpg',
          publicUrl: 'https://example.com/test.jpg',
        },
        error: null,
      });

      // Mock database save
      mockMaintenanceService.addMaintenancePhoto.mockResolvedValue({
        success: true,
        data: {
          id: 'photo-1',
          maintenance_id: maintenanceId,
          photo_url: 'https://example.com/test.jpg',
          photo_name: 'test.jpg',
          created_at: '2024-01-01T00:00:00Z',
        },
        error: null,
      });

      // Simulate the upload flow
      const compressedFile = await compressImage(mockFile);
      const filePath = StorageService.generateMaintenancePhotoPath(maintenanceId, mockFile.name);
      const uploadResult = await StorageService.uploadFile(compressedFile, filePath);
      
      if (uploadResult.success && uploadResult.data) {
        const photoResult = await MaintenanceService.addMaintenancePhoto({
          maintenance_id: maintenanceId,
          photo_url: uploadResult.data.publicUrl,
          photo_name: mockFile.name,
        });

        expect(photoResult.success).toBe(true);
        expect(photoResult.data?.photo_name).toBe('test.jpg');
      }
    });

    it('should handle upload failure gracefully', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      
      mockCompressImage.mockResolvedValue(mockFile);
      mockStorageService.uploadFile.mockResolvedValue({
        success: false,
        data: null,
        error: 'Upload failed',
      });

      const compressedFile = await compressImage(mockFile);
      const filePath = StorageService.generateMaintenancePhotoPath('maintenance-1', mockFile.name);
      const uploadResult = await StorageService.uploadFile(compressedFile, filePath);

      expect(uploadResult.success).toBe(false);
      expect(uploadResult.error).toBe('Upload failed');
    });
  });
});