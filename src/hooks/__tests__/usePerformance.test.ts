import { renderHook, act } from '@testing-library/react';
import {
  usePerformanceMonitor,
  useIntersectionObserver,
  useLazyImage,
  useRenderTime,
} from '../usePerformance';
import React from 'react';

// Mock console methods
const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();
const mockConsoleWarn = jest.spyOn(console, 'warn').mockImplementation();

// Mock performance.now
const mockPerformanceNow = jest.spyOn(performance, 'now');

// Mock IntersectionObserver
const mockIntersectionObserver = jest.fn();
const mockObserve = jest.fn();
const mockDisconnect = jest.fn();

mockIntersectionObserver.mockImplementation((callback) => ({
  observe: mockObserve,
  disconnect: mockDisconnect,
  unobserve: jest.fn(),
}));

Object.defineProperty(window, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: mockIntersectionObserver,
});

Object.defineProperty(global, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: mockIntersectionObserver,
});

describe('usePerformance hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPerformanceNow.mockReturnValue(1000);
  });

  afterAll(() => {
    mockConsoleLog.mockRestore();
    mockConsoleWarn.mockRestore();
    mockPerformanceNow.mockRestore();
  });

  describe('usePerformanceMonitor', () => {
    it('should log render time in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      let currentTime = 1000;
      mockPerformanceNow.mockImplementation(() => currentTime);

      const { rerender } = renderHook(
        ({ componentName }) => usePerformanceMonitor(componentName),
        {
          initialProps: { componentName: 'TestComponent' },
        }
      );

      // Simulate time passing during render
      currentTime = 1050; // 50ms render time

      rerender({ componentName: 'TestComponent' });

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Performance] TestComponent rendered in 50ms'
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('should warn about slow renders in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      let currentTime = 1000;
      mockPerformanceNow.mockImplementation(() => currentTime);

      const { rerender } = renderHook(
        ({ componentName }) => usePerformanceMonitor(componentName),
        {
          initialProps: { componentName: 'SlowComponent' },
        }
      );

      // Simulate slow render (>1000ms)
      currentTime = 2500; // 1500ms render time

      rerender({ componentName: 'SlowComponent' });

      expect(mockConsoleWarn).toHaveBeenCalledWith(
        '[Performance] Slow render detected: SlowComponent took 1500ms'
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('should not log fast renders in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      let currentTime = 1000;
      mockPerformanceNow.mockImplementation(() => currentTime);

      const { rerender } = renderHook(
        ({ componentName }) => usePerformanceMonitor(componentName),
        {
          initialProps: { componentName: 'FastComponent' },
        }
      );

      // Simulate fast render (<1000ms)
      currentTime = 1050; // 50ms render time

      rerender({ componentName: 'FastComponent' });

      expect(mockConsoleWarn).not.toHaveBeenCalled();

      process.env.NODE_ENV = originalEnv;
    });

    it('should return render time', () => {
      let currentTime = 1000;
      mockPerformanceNow.mockImplementation(() => currentTime);

      const { result, rerender } = renderHook(
        ({ componentName }) => usePerformanceMonitor(componentName),
        {
          initialProps: { componentName: 'TestComponent' },
        }
      );

      // Initial render should return 0
      expect(result.current.renderTime).toBe(0);

      // Simulate time passing and rerender
      currentTime = 1100; // 100ms later
      rerender({ componentName: 'TestComponent' });

      expect(result.current.renderTime).toBe(100);
    });
  });

  describe('useIntersectionObserver', () => {
    it('should create IntersectionObserver with default options', () => {
      const mockRef = { current: document.createElement('div') };

      renderHook(() => useIntersectionObserver(mockRef));

      expect(mockIntersectionObserver).toHaveBeenCalledWith(
        expect.any(Function),
        {
          threshold: 0.1,
          rootMargin: '50px',
        }
      );

      expect(mockObserve).toHaveBeenCalledWith(mockRef.current);
    });

    it('should create IntersectionObserver with custom options', () => {
      const mockRef = { current: document.createElement('div') };
      const customOptions = {
        threshold: 0.5,
        rootMargin: '100px',
      };

      renderHook(() => useIntersectionObserver(mockRef, customOptions));

      expect(mockIntersectionObserver).toHaveBeenCalledWith(
        expect.any(Function),
        {
          threshold: 0.5,
          rootMargin: '100px',
        }
      );
    });

    it('should not observe when element is null', () => {
      const mockRef = { current: null };

      renderHook(() => useIntersectionObserver(mockRef));

      expect(mockObserve).not.toHaveBeenCalled();
    });

    it('should disconnect observer on unmount', () => {
      const mockRef = { current: document.createElement('div') };

      const { unmount } = renderHook(() => useIntersectionObserver(mockRef));

      unmount();

      expect(mockDisconnect).toHaveBeenCalled();
    });

    it('should update intersection status', () => {
      const mockRef = { current: document.createElement('div') };
      let observerCallback: (entries: IntersectionObserverEntry[]) => void;

      mockIntersectionObserver.mockImplementation((callback) => {
        observerCallback = callback;
        return {
          observe: mockObserve,
          disconnect: mockDisconnect,
          unobserve: jest.fn(),
        };
      });

      const { result } = renderHook(() => useIntersectionObserver(mockRef));

      // Initially not intersecting
      expect(result.current).toBe(false);

      // Simulate intersection
      act(() => {
        observerCallback([{ isIntersecting: true } as IntersectionObserverEntry]);
      });

      expect(result.current).toBe(true);

      // Simulate leaving intersection
      act(() => {
        observerCallback([{ isIntersecting: false } as IntersectionObserverEntry]);
      });

      expect(result.current).toBe(false);
    });
  });

  describe('useLazyImage', () => {
    it('should return src when no placeholder provided', () => {
      const mockRef = { current: document.createElement('img') };
      
      // Mock useRef to return our mock
      jest.spyOn(React, 'useRef').mockReturnValue(mockRef);

      const { result } = renderHook(() => useLazyImage('test-image.jpg'));

      expect(result.current.src).toBe('test-image.jpg');
      expect(result.current.isLoading).toBe(false);
      expect(result.current.imgRef).toBe(mockRef);
    });

    it('should return placeholder when not visible', () => {
      const mockRef = { current: document.createElement('img') };
      
      // Mock useRef to return our mock
      jest.spyOn(React, 'useRef').mockReturnValue(mockRef);

      // Mock useIntersectionObserver to return false (not visible)
      jest.spyOn(require('../usePerformance'), 'useIntersectionObserver').mockReturnValue(false);

      const { result } = renderHook(() => 
        useLazyImage('test-image.jpg', 'placeholder.jpg')
      );

      expect(result.current.src).toBe('placeholder.jpg');
      expect(result.current.isLoading).toBe(true);
    });

    it('should return actual src when visible', () => {
      const mockRef = { current: document.createElement('img') };
      
      // Mock useRef to return our mock
      jest.spyOn(React, 'useRef').mockReturnValue(mockRef);

      // Mock useIntersectionObserver to return true (visible)
      jest.spyOn(require('../usePerformance'), 'useIntersectionObserver').mockReturnValue(true);

      const { result } = renderHook(() => 
        useLazyImage('test-image.jpg', 'placeholder.jpg')
      );

      expect(result.current.src).toBe('test-image.jpg');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('useRenderTime', () => {
    it('should log render time in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      let currentTime = 1000;
      mockPerformanceNow.mockImplementation(() => {
        currentTime += 50; // Each call adds 50ms
        return currentTime;
      });

      const { rerender } = renderHook(
        ({ componentName }) => useRenderTime(componentName),
        {
          initialProps: { componentName: 'TestComponent' },
        }
      );

      rerender({ componentName: 'TestComponent' });

      expect(mockConsoleLog).toHaveBeenCalledWith(
        '[Render Time] TestComponent: 50.00ms'
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('should not log in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      let currentTime = 1000;
      mockPerformanceNow.mockImplementation(() => {
        currentTime += 50;
        return currentTime;
      });

      const { rerender } = renderHook(
        ({ componentName }) => useRenderTime(componentName),
        {
          initialProps: { componentName: 'TestComponent' },
        }
      );

      rerender({ componentName: 'TestComponent' });

      expect(mockConsoleLog).not.toHaveBeenCalled();

      process.env.NODE_ENV = originalEnv;
    });

    it('should return render time', () => {
      let currentTime = 1000;
      mockPerformanceNow.mockImplementation(() => {
        currentTime += 75; // Each call adds 75ms
        return currentTime;
      });

      const { result } = renderHook(
        ({ componentName }) => useRenderTime(componentName),
        {
          initialProps: { componentName: 'TestComponent' },
        }
      );

      expect(result.current).toBe(75);
    });

    it('should reset start time on each render', () => {
      let callCount = 0;
      mockPerformanceNow.mockImplementation(() => {
        callCount++;
        return 1000 + (callCount * 25); // Incremental time
      });

      const { result, rerender } = renderHook(
        ({ componentName }) => useRenderTime(componentName),
        {
          initialProps: { componentName: 'TestComponent' },
        }
      );

      // First render: calls at 1025 and 1050 = 25ms difference
      expect(result.current).toBe(25);

      rerender({ componentName: 'TestComponent' });

      // Second render: calls at 1075 and 1100 = 25ms difference
      expect(result.current).toBe(25);
    });
  });

  describe('Error Handling', () => {
    it('should handle IntersectionObserver not being available', () => {
      const originalIntersectionObserver = window.IntersectionObserver;
      
      // @ts-ignore
      delete window.IntersectionObserver;

      const mockRef = { current: document.createElement('div') };

      expect(() => {
        renderHook(() => useIntersectionObserver(mockRef));
      }).toThrow();

      window.IntersectionObserver = originalIntersectionObserver;
    });

    it('should handle performance.now not being available', () => {
      const originalPerformanceNow = performance.now;
      
      // @ts-ignore
      delete performance.now;

      expect(() => {
        renderHook(() => useRenderTime('TestComponent'));
      }).toThrow();

      performance.now = originalPerformanceNow;
    });
  });
});