'use client';

import { useEffect, useRef } from 'react';

interface PerformanceMetrics {
  renderTime: number;
  componentName: string;
}

export function usePerformanceMonitor(componentName: string) {
  const renderStartTime = useRef<number>(Date.now());
  const mountTime = useRef<number | null>(null);

  useEffect(() => {
    // Record mount time
    mountTime.current = Date.now();
    const renderTime = mountTime.current - renderStartTime.current;

    // Log performance metrics in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${componentName} rendered in ${renderTime}ms`);
    }

    // Report to analytics in production (if needed)
    if (process.env.NODE_ENV === 'production' && renderTime > 1000) {
      // Only report slow renders
      console.warn(`[Performance] Slow render detected: ${componentName} took ${renderTime}ms`);
    }
  }, [componentName]);

  // Reset render start time on each render
  renderStartTime.current = Date.now();

  return {
    renderTime: mountTime.current ? mountTime.current - renderStartTime.current : 0,
  };
}

export function useIntersectionObserver(
  elementRef: React.RefObject<Element>,
  options: IntersectionObserverInit = {}
) {
  const isIntersecting = useRef(false);
  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    observer.current = new IntersectionObserver(([entry]) => {
      isIntersecting.current = entry.isIntersecting;
    }, {
      threshold: 0.1,
      rootMargin: '50px',
      ...options,
    });

    observer.current.observe(element);

    return () => {
      if (observer.current) {
        observer.current.disconnect();
      }
    };
  }, [elementRef, options]);

  return isIntersecting.current;
}

// Hook for lazy loading images
export function useLazyImage(src: string, placeholder?: string) {
  const imgRef = useRef<HTMLImageElement>(null);
  const isVisible = useIntersectionObserver(imgRef);
  const shouldLoad = isVisible || !placeholder;

  return {
    imgRef,
    src: shouldLoad ? src : placeholder || '',
    isLoading: !shouldLoad,
  };
}

// Hook for measuring component performance
export function useRenderTime(componentName: string) {
  const startTime = useRef<number>(performance.now());
  const endTime = useRef<number>(0);

  useEffect(() => {
    endTime.current = performance.now();
    const renderTime = endTime.current - startTime.current;

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Render Time] ${componentName}: ${renderTime.toFixed(2)}ms`);
    }
  });

  // Reset start time for next render
  startTime.current = performance.now();

  return endTime.current - startTime.current;
}