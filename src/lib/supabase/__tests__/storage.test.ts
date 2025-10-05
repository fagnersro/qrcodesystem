import { StorageService } from '../storage';
import { mockSupabaseClient } from '../__mocks__/client';

// Mock the client
jest.mock('../client', () => require('../__mocks__/client'));

// Mock File and Blob for Node.js environment
global.File = class MockFile {
  name: string;
  size: number;
  type: string;
  lastModified: number;

  constructor(chunks: any[], filename: string, options: any = {}) {
    this.name = filename;
    this.size = options.size || 1024;
    this.type = options.type || 'image/jpeg';
    this.lastModified = options.lastModified || Date.now();
  }
} as any;

global.Blob = class MockBlob {
  size: number;
  type: string;

  constructor(chunks: any[], options: any = {}) {
    this.size = options.size || 1024;
    this.type = options.type || 'image/jpeg';
  }
} as any;

// Mock canvas and image for compression tests
const mockCanvas = {
  width: 0,
  height: 0,
  getContext: jest.fn(() => ({
    drawImage: jest.fn(),
  })),
  toBlob: jest.fn(),
};

const mockImage = {
  width: 1920,
  height: 1080,
  onload: null as any,
  onerror: null as any,
  src: '',
};

global.document = {
  createElement: jest.fn((tag) => {
    if (tag === 'canvas') return mockCanvas;
    return {};
  }),
} as any;

global.Image = jest.fn(() => mockImage) as any;
global.URL = {
  createObjectURL: jest.fn(() => 'mock-url'),
  revokeObjectURL: jest.fn(),
} as any;

describe('StorageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset mock implementations
    mockSupabaseClient.storage = {
      from: jest.fn(() => ({
        upload: jest.fn(),
        remove: jest.fn(),
        getPublicUrl: jest.fn(),
      })),
    };
  });

  describe('uploadFile', () => {
    it('should upload file successfully', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });
      const mockPath = 'test/path.jpg';

      mockSupabaseClient.storage.from().upload.mockResolvedValue({
        data: { path: mockPath },
        error: null,
      });

      mockSupabaseClient.storage.from().getPublicUrl.mockReturnValue({
        data: { publicUrl: 'https://example.com/test.jpg' },
      });

      const result = await StorageService.uploadFile(mockFile, mockPath);

      expect(mockSupabaseClient.storage.from).toHaveBeenCalledWith('maintenance-photos');
      expect(mockSupabaseClient.storage.from().upload).toHaveBeenCalledWith(
        mockPath,
        mockFile,
        {
          cacheControl: '3600',
          contentType: 'image/jpeg',
          upsert: false,
        }
      );
      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        path: mockPath,
        publicUrl: 'https://example.com/test.jpg',
      });
    });

    it('should reject files that are too large', async () => {
      const mockFile = new File(['test'], 'test.jpg', { 
        type: 'image/jpeg', 
        size: 6 * 1024 * 1024 // 6MB
      });

      const result = await StorageService.uploadFile(mockFile, 'test/path.jpg');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Arquivo muito grande');
      expect(mockSupabaseClient.storage.from().upload).not.toHaveBeenCalled();
    });

    it('should reject unsupported file types', async () => {
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf', size: 1024 });

      const result = await StorageService.uploadFile(mockFile, 'test/path.pdf');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Tipo de arquivo não suportado');
      expect(mockSupabaseClient.storage.from().upload).not.toHaveBeenCalled();
    });

    it('should handle upload errors', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      mockSupabaseClient.storage.from().upload.mockResolvedValue({
        data: null,
        error: { message: 'Upload failed' },
      });

      const result = await StorageService.uploadFile(mockFile, 'test/path.jpg');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Erro ao fazer upload: Upload failed');
    });

    it('should handle unexpected errors', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      mockSupabaseClient.storage.from().upload.mockRejectedValue(new Error('Network error'));

      const result = await StorageService.uploadFile(mockFile, 'test/path.jpg');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Erro inesperado no upload: Network error');
    });

    it('should use custom options', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });
      const mockPath = 'test/path.jpg';
      const options = {
        cacheControl: '7200',
        contentType: 'image/png',
        upsert: true,
      };

      mockSupabaseClient.storage.from().upload.mockResolvedValue({
        data: { path: mockPath },
        error: null,
      });

      mockSupabaseClient.storage.from().getPublicUrl.mockReturnValue({
        data: { publicUrl: 'https://example.com/test.jpg' },
      });

      await StorageService.uploadFile(mockFile, mockPath, options);

      expect(mockSupabaseClient.storage.from().upload).toHaveBeenCalledWith(
        mockPath,
        mockFile,
        options
      );
    });
  });

  describe('uploadFiles', () => {
    it('should upload multiple files successfully', async () => {
      const mockFiles = [
        new File(['test1'], 'test1.jpg', { type: 'image/jpeg', size: 1024 }),
        new File(['test2'], 'test2.jpg', { type: 'image/jpeg', size: 1024 }),
      ];

      mockSupabaseClient.storage.from().upload
        .mockResolvedValueOnce({
          data: { path: 'prefix/timestamp_0.jpg' },
          error: null,
        })
        .mockResolvedValueOnce({
          data: { path: 'prefix/timestamp_1.jpg' },
          error: null,
        });

      mockSupabaseClient.storage.from().getPublicUrl
        .mockReturnValueOnce({
          data: { publicUrl: 'https://example.com/test1.jpg' },
        })
        .mockReturnValueOnce({
          data: { publicUrl: 'https://example.com/test2.jpg' },
        });

      const result = await StorageService.uploadFiles(mockFiles, 'prefix');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data?.[0]).toMatchObject({
        fileName: 'test1.jpg',
        publicUrl: 'https://example.com/test1.jpg',
      });
      expect(result.data?.[1]).toMatchObject({
        fileName: 'test2.jpg',
        publicUrl: 'https://example.com/test2.jpg',
      });
    });

    it('should handle errors in multiple file upload', async () => {
      const mockFiles = [
        new File(['test1'], 'test1.jpg', { type: 'image/jpeg', size: 1024 }),
        new File(['test2'], 'test2.jpg', { type: 'image/jpeg', size: 1024 }),
      ];

      mockSupabaseClient.storage.from().upload
        .mockResolvedValueOnce({
          data: { path: 'prefix/timestamp_0.jpg' },
          error: null,
        })
        .mockResolvedValueOnce({
          data: null,
          error: { message: 'Upload failed' },
        });

      mockSupabaseClient.storage.from().getPublicUrl.mockReturnValue({
        data: { publicUrl: 'https://example.com/test1.jpg' },
      });

      const result = await StorageService.uploadFiles(mockFiles, 'prefix');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Erro no upload de múltiplos arquivos');
    });
  });

  describe('deleteFile', () => {
    it('should delete file successfully', async () => {
      mockSupabaseClient.storage.from().remove.mockResolvedValue({
        error: null,
      });

      const result = await StorageService.deleteFile('test/path.jpg');

      expect(mockSupabaseClient.storage.from).toHaveBeenCalledWith('maintenance-photos');
      expect(mockSupabaseClient.storage.from().remove).toHaveBeenCalledWith(['test/path.jpg']);
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle delete errors', async () => {
      mockSupabaseClient.storage.from().remove.mockResolvedValue({
        error: { message: 'Delete failed' },
      });

      const result = await StorageService.deleteFile('test/path.jpg');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Erro ao deletar arquivo: Delete failed');
    });

    it('should handle unexpected delete errors', async () => {
      mockSupabaseClient.storage.from().remove.mockRejectedValue(new Error('Network error'));

      const result = await StorageService.deleteFile('test/path.jpg');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Erro inesperado ao deletar arquivo: Network error');
    });
  });

  describe('deleteFiles', () => {
    it('should delete multiple files successfully', async () => {
      const paths = ['test/path1.jpg', 'test/path2.jpg'];

      mockSupabaseClient.storage.from().remove.mockResolvedValue({
        error: null,
      });

      const result = await StorageService.deleteFiles(paths);

      expect(mockSupabaseClient.storage.from().remove).toHaveBeenCalledWith(paths);
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle multiple delete errors', async () => {
      const paths = ['test/path1.jpg', 'test/path2.jpg'];

      mockSupabaseClient.storage.from().remove.mockResolvedValue({
        error: { message: 'Delete failed' },
      });

      const result = await StorageService.deleteFiles(paths);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Erro ao deletar arquivos: Delete failed');
    });
  });

  describe('getPublicUrl', () => {
    it('should return public URL', () => {
      mockSupabaseClient.storage.from().getPublicUrl.mockReturnValue({
        data: { publicUrl: 'https://example.com/test.jpg' },
      });

      const url = StorageService.getPublicUrl('test/path.jpg');

      expect(mockSupabaseClient.storage.from).toHaveBeenCalledWith('maintenance-photos');
      expect(mockSupabaseClient.storage.from().getPublicUrl).toHaveBeenCalledWith('test/path.jpg');
      expect(url).toBe('https://example.com/test.jpg');
    });
  });

  describe('generateMaintenancePhotoPath', () => {
    it('should generate unique path for maintenance photos', () => {
      const maintenanceId = 'maintenance-123';
      const fileName = 'photo.jpg';

      const path = StorageService.generateMaintenancePhotoPath(maintenanceId, fileName);

      expect(path).toMatch(/^maintenances\/maintenance-123\/\d+_photo\.jpg$/);
    });

    it('should sanitize file names', () => {
      const maintenanceId = 'maintenance-123';
      const fileName = 'photo with spaces & symbols!.jpg';

      const path = StorageService.generateMaintenancePhotoPath(maintenanceId, fileName);

      expect(path).toMatch(/^maintenances\/maintenance-123\/\d+_photo_with_spaces___symbols_\.jpg$/);
    });
  });

  describe('compressImage', () => {
    beforeEach(() => {
      mockCanvas.toBlob.mockImplementation((callback) => {
        const mockBlob = new Blob(['compressed'], { type: 'image/jpeg' });
        callback(mockBlob);
      });
    });

    it('should compress image successfully', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await StorageService.compressImage(mockFile);

      expect(result).toBeInstanceOf(File);
      expect(result.name).toBe('test.jpg');
    });

    it('should handle image load errors', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image error
      setTimeout(() => {
        if (mockImage.onerror) mockImage.onerror();
      }, 0);

      const result = await StorageService.compressImage(mockFile);

      expect(result).toBe(mockFile); // Should return original file
    });

    it('should handle compression failure', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      mockCanvas.toBlob.mockImplementation((callback) => {
        callback(null); // Simulate compression failure
      });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await StorageService.compressImage(mockFile);

      expect(result).toBe(mockFile); // Should return original file
    });

    it('should resize large images', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });
      
      // Set large image dimensions
      mockImage.width = 3840;
      mockImage.height = 2160;

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      await StorageService.compressImage(mockFile, 1920, 1080, 0.8);

      expect(mockCanvas.width).toBe(1920);
      expect(mockCanvas.height).toBe(1080);
    });
  });

  describe('validateFile', () => {
    it('should validate correct files', () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      const result = StorageService.validateFile(mockFile);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject files that are too large', () => {
      const mockFile = new File(['test'], 'test.jpg', { 
        type: 'image/jpeg', 
        size: 6 * 1024 * 1024 // 6MB
      });

      const result = StorageService.validateFile(mockFile);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Arquivo muito grande');
    });

    it('should reject unsupported file types', () => {
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf', size: 1024 });

      const result = StorageService.validateFile(mockFile);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Tipo de arquivo não suportado');
    });

    it('should accept all supported image types', () => {
      const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

      supportedTypes.forEach(type => {
        const mockFile = new File(['test'], `test.${type.split('/')[1]}`, { type, size: 1024 });
        const result = StorageService.validateFile(mockFile);
        
        expect(result.valid).toBe(true);
      });
    });
  });
});