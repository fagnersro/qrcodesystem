import {
  compressImage,
  validateImageFile,
  generateImageThumbnail,
  getImageDimensions,
  convertImageFormat,
  optimizeImageForUpload,
} from '../imageUtils';

// Mock canvas and image for testing
const mockCanvas = {
  width: 0,
  height: 0,
  getContext: jest.fn(() => ({
    drawImage: jest.fn(),
    getImageData: jest.fn(),
  })),
  toBlob: jest.fn(),
  toDataURL: jest.fn(),
};

const mockImage = {
  width: 1920,
  height: 1080,
  onload: null as any,
  onerror: null as any,
  src: '',
  naturalWidth: 1920,
  naturalHeight: 1080,
};

// Mock File and Blob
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

// Mock DOM elements
global.document = {
  createElement: jest.fn((tag) => {
    if (tag === 'canvas') return mockCanvas;
    if (tag === 'img') return mockImage;
    return {};
  }),
} as any;

global.Image = jest.fn(() => mockImage) as any;
global.URL = {
  createObjectURL: jest.fn(() => 'mock-url'),
  revokeObjectURL: jest.fn(),
} as any;

describe('Image Utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset mock implementations
    mockCanvas.toBlob.mockImplementation((callback) => {
      const mockBlob = new Blob(['compressed'], { type: 'image/jpeg' });
      callback(mockBlob);
    });
    
    mockCanvas.toDataURL.mockReturnValue('data:image/jpeg;base64,mock-data');
  });

  describe('compressImage', () => {
    it('should compress image successfully', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await compressImage(mockFile, 0.8, 1920, 1080);

      expect(result).toBeInstanceOf(File);
      expect(result.name).toBe('test.jpg');
      expect(result.type).toBe('image/jpeg');
    });

    it('should handle image load errors', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image error
      setTimeout(() => {
        if (mockImage.onerror) mockImage.onerror();
      }, 0);

      const result = await compressImage(mockFile);

      expect(result).toBe(mockFile); // Should return original file on error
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

      const result = await compressImage(mockFile);

      expect(result).toBe(mockFile); // Should return original file on compression failure
    });

    it('should resize large images', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });
      
      // Set large image dimensions
      mockImage.width = 3840;
      mockImage.height = 2160;
      mockImage.naturalWidth = 3840;
      mockImage.naturalHeight = 2160;

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      await compressImage(mockFile, 0.8, 1920, 1080);

      expect(mockCanvas.width).toBe(1920);
      expect(mockCanvas.height).toBe(1080);
    });

    it('should maintain aspect ratio when resizing', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });
      
      // Set image with different aspect ratio
      mockImage.width = 2000;
      mockImage.height = 1000; // 2:1 aspect ratio
      mockImage.naturalWidth = 2000;
      mockImage.naturalHeight = 1000;

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      await compressImage(mockFile, 0.8, 1920, 1080);

      // Should maintain 2:1 aspect ratio
      expect(mockCanvas.width).toBe(1920);
      expect(mockCanvas.height).toBe(960); // 1920 / 2
    });
  });

  describe('validateImageFile', () => {
    it('should validate correct image files', () => {
      const validFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      const result = validateImageFile(validFile);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject files that are too large', () => {
      const largeFile = new File(['test'], 'test.jpg', { 
        type: 'image/jpeg', 
        size: 6 * 1024 * 1024 // 6MB
      });

      const result = validateImageFile(largeFile, 5 * 1024 * 1024); // 5MB limit

      expect(result.valid).toBe(false);
      expect(result.error).toContain('muito grande');
    });

    it('should reject unsupported file types', () => {
      const invalidFile = new File(['test'], 'test.pdf', { type: 'application/pdf', size: 1024 });

      const result = validateImageFile(invalidFile);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('tipo de arquivo');
    });

    it('should accept all supported image types', () => {
      const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

      supportedTypes.forEach(type => {
        const file = new File(['test'], `test.${type.split('/')[1]}`, { type, size: 1024 });
        const result = validateImageFile(file);
        
        expect(result.valid).toBe(true);
      });
    });

    it('should use custom size limit', () => {
      const file = new File(['test'], 'test.jpg', { 
        type: 'image/jpeg', 
        size: 2 * 1024 * 1024 // 2MB
      });

      const result = validateImageFile(file, 1 * 1024 * 1024); // 1MB limit

      expect(result.valid).toBe(false);
      expect(result.error).toContain('muito grande');
    });
  });

  describe('generateImageThumbnail', () => {
    it('should generate thumbnail successfully', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await generateImageThumbnail(mockFile, 150, 150);

      expect(result).toBe('data:image/jpeg;base64,mock-data');
      expect(mockCanvas.width).toBe(150);
      expect(mockCanvas.height).toBe(150);
    });

    it('should handle thumbnail generation errors', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image error
      setTimeout(() => {
        if (mockImage.onerror) mockImage.onerror();
      }, 0);

      await expect(generateImageThumbnail(mockFile)).rejects.toThrow('Failed to generate thumbnail');
    });

    it('should maintain aspect ratio for thumbnails', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });
      
      // Set rectangular image
      mockImage.width = 200;
      mockImage.height = 100;
      mockImage.naturalWidth = 200;
      mockImage.naturalHeight = 100;

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      await generateImageThumbnail(mockFile, 150, 150);

      // Should fit within 150x150 while maintaining aspect ratio
      expect(mockCanvas.width).toBe(150);
      expect(mockCanvas.height).toBe(75); // 150 * (100/200)
    });
  });

  describe('getImageDimensions', () => {
    it('should return image dimensions', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await getImageDimensions(mockFile);

      expect(result).toEqual({
        width: 1920,
        height: 1080,
      });
    });

    it('should handle dimension reading errors', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image error
      setTimeout(() => {
        if (mockImage.onerror) mockImage.onerror();
      }, 0);

      await expect(getImageDimensions(mockFile)).rejects.toThrow('Failed to load image');
    });
  });

  describe('convertImageFormat', () => {
    it('should convert image format successfully', async () => {
      const mockFile = new File(['test'], 'test.png', { type: 'image/png', size: 1024 });

      mockCanvas.toBlob.mockImplementation((callback, type) => {
        const mockBlob = new Blob(['converted'], { type: type || 'image/jpeg' });
        callback(mockBlob);
      });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await convertImageFormat(mockFile, 'image/jpeg', 0.9);

      expect(result).toBeInstanceOf(File);
      expect(result.type).toBe('image/jpeg');
      expect(result.name).toBe('test.jpg'); // Should change extension
    });

    it('should handle format conversion errors', async () => {
      const mockFile = new File(['test'], 'test.png', { type: 'image/png', size: 1024 });

      mockCanvas.toBlob.mockImplementation((callback) => {
        callback(null); // Simulate conversion failure
      });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      await expect(convertImageFormat(mockFile, 'image/jpeg')).rejects.toThrow('Failed to convert image format');
    });

    it('should update file extension correctly', async () => {
      const testCases = [
        { from: 'test.png', to: 'image/jpeg', expected: 'test.jpg' },
        { from: 'test.jpg', to: 'image/png', expected: 'test.png' },
        { from: 'test.gif', to: 'image/webp', expected: 'test.webp' },
      ];

      for (const testCase of testCases) {
        const mockFile = new File(['test'], testCase.from, { type: 'image/png', size: 1024 });

        mockCanvas.toBlob.mockImplementation((callback, type) => {
          const mockBlob = new Blob(['converted'], { type: type || testCase.to });
          callback(mockBlob);
        });

        // Simulate image load
        setTimeout(() => {
          if (mockImage.onload) mockImage.onload();
        }, 0);

        const result = await convertImageFormat(mockFile, testCase.to);
        expect(result.name).toBe(testCase.expected);
      }
    });
  });

  describe('optimizeImageForUpload', () => {
    it('should optimize image for upload', async () => {
      const mockFile = new File(['test'], 'test.jpg', { 
        type: 'image/jpeg', 
        size: 3 * 1024 * 1024 // 3MB
      });

      // Set large image dimensions
      mockImage.width = 4000;
      mockImage.height = 3000;
      mockImage.naturalWidth = 4000;
      mockImage.naturalHeight = 3000;

      mockCanvas.toBlob.mockImplementation((callback) => {
        const mockBlob = new Blob(['optimized'], { 
          type: 'image/jpeg',
          size: 1 * 1024 * 1024 // 1MB after optimization
        } as any);
        callback(mockBlob);
      });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await optimizeImageForUpload(mockFile);

      expect(result).toBeInstanceOf(File);
      expect(result.type).toBe('image/jpeg');
      expect(mockCanvas.width).toBeLessThanOrEqual(1920); // Should be resized
      expect(mockCanvas.height).toBeLessThanOrEqual(1080);
    });

    it('should not optimize small images unnecessarily', async () => {
      const mockFile = new File(['test'], 'test.jpg', { 
        type: 'image/jpeg', 
        size: 500 * 1024 // 500KB
      });

      // Set small image dimensions
      mockImage.width = 800;
      mockImage.height = 600;
      mockImage.naturalWidth = 800;
      mockImage.naturalHeight = 600;

      const result = await optimizeImageForUpload(mockFile);

      // Should return original file if already optimized
      expect(result).toBe(mockFile);
    });

    it('should handle optimization errors gracefully', async () => {
      const mockFile = new File(['test'], 'test.jpg', { 
        type: 'image/jpeg', 
        size: 3 * 1024 * 1024
      });

      // Simulate image error
      setTimeout(() => {
        if (mockImage.onerror) mockImage.onerror();
      }, 0);

      const result = await optimizeImageForUpload(mockFile);

      expect(result).toBe(mockFile); // Should return original on error
    });
  });

  describe('Edge Cases', () => {
    it('should handle files with no extension', async () => {
      const mockFile = new File(['test'], 'image', { type: 'image/jpeg', size: 1024 });

      const result = validateImageFile(mockFile);

      expect(result.valid).toBe(true); // Should validate based on MIME type
    });

    it('should handle very small images', async () => {
      const mockFile = new File(['test'], 'tiny.jpg', { type: 'image/jpeg', size: 100 });

      mockImage.width = 10;
      mockImage.height = 10;
      mockImage.naturalWidth = 10;
      mockImage.naturalHeight = 10;

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const result = await getImageDimensions(mockFile);

      expect(result).toEqual({ width: 10, height: 10 });
    });

    it('should handle corrupted image files', async () => {
      const mockFile = new File(['corrupted'], 'corrupted.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image load failure
      setTimeout(() => {
        if (mockImage.onerror) mockImage.onerror();
      }, 0);

      await expect(getImageDimensions(mockFile)).rejects.toThrow();
    });

    it('should handle zero-size files', () => {
      const zeroSizeFile = new File([''], 'empty.jpg', { type: 'image/jpeg', size: 0 });

      const result = validateImageFile(zeroSizeFile);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('vazio');
    });
  });

  describe('Performance', () => {
    it('should handle multiple concurrent operations', async () => {
      const files = Array.from({ length: 5 }, (_, i) => 
        new File(['test'], `test${i}.jpg`, { type: 'image/jpeg', size: 1024 })
      );

      // Simulate image loads for all files
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      const promises = files.map(file => compressImage(file));
      const results = await Promise.all(promises);

      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result).toBeInstanceOf(File);
      });
    });

    it('should clean up resources properly', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg', size: 1024 });

      // Simulate image load
      setTimeout(() => {
        if (mockImage.onload) mockImage.onload();
      }, 0);

      await compressImage(mockFile);

      // URL should be revoked after use
      expect(global.URL.revokeObjectURL).toHaveBeenCalled();
    });
  });
});