/**
 * Performance optimization utilities for the QR Store Scanner
 */

// Intersection Observer for lazy loading
export function createIntersectionObserver(
  callback: IntersectionObserverCallback,
  options: IntersectionObserverInit = {}
): IntersectionObserver {
  const defaultOptions: IntersectionObserverInit = {
    root: null,
    rootMargin: '50px',
    threshold: 0.1,
    ...options,
  };

  return new IntersectionObserver(callback, defaultOptions);
}

// Debounce function for performance-critical operations
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number,
  immediate = false
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      if (!immediate) func(...args);
    };

    const callNow = immediate && !timeout;

    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(later, wait);

    if (callNow) func(...args);
  };
}

// Throttle function for scroll events
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// Preload critical resources
export function preloadResource(href: string, as: string, type?: string): void {
  if (typeof window === 'undefined') return;

  const link = document.createElement('link');
  link.rel = 'preload';
  link.href = href;
  link.as = as;
  if (type) link.type = type;

  document.head.appendChild(link);
}

// Prefetch next page resources
export function prefetchPage(href: string): void {
  if (typeof window === 'undefined') return;

  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;

  document.head.appendChild(link);
}

// Memory usage monitoring (development only)
export function logMemoryUsage(label: string): void {
  if (process.env.NODE_ENV !== 'development') return;

  if ('memory' in performance) {
    const memory = (performance as unknown as { memory: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
    console.log(`[${label}] Memory Usage:`, {
      used: `${Math.round(memory.usedJSHeapSize / 1048576)} MB`,
      total: `${Math.round(memory.totalJSHeapSize / 1048576)} MB`,
      limit: `${Math.round(memory.jsHeapSizeLimit / 1048576)} MB`,
    });
  }
}

// Performance timing utilities
export class PerformanceTimer {
  private startTime: number;
  private label: string;

  constructor(label: string) {
    this.label = label;
    this.startTime = performance.now();
  }

  end(): number {
    const endTime = performance.now();
    const duration = endTime - this.startTime;

    if (process.env.NODE_ENV === 'development') {
      console.log(`[${this.label}] Duration: ${duration.toFixed(2)}ms`);
    }

    return duration;
  }
}

// Image optimization utilities
export function getOptimizedImageUrl(
  url: string,
  width: number,
  height?: number,
  quality = 80
): string {
  if (!url) return '';

  // For Supabase storage URLs, add transformation parameters
  if (url.includes('supabase.co/storage')) {
    const params = new URLSearchParams();
    params.set('width', width.toString());
    if (height) params.set('height', height.toString());
    params.set('quality', quality.toString());
    params.set('format', 'webp');

    return `${url}?${params.toString()}`;
  }

  return url;
}

// Viewport utilities
export function isInViewport(element: Element): boolean {
  const rect = element.getBoundingClientRect();
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  );
}

// Device detection for performance optimization
export function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';

  const width = window.innerWidth;

  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

// Connection quality detection
export function getConnectionQuality(): 'slow' | 'fast' | 'unknown' {
  if (typeof navigator === 'undefined' || !('connection' in navigator)) {
    return 'unknown';
  }

  const connection = (navigator as unknown as { connection: { effectiveType: string; downlink: number } }).connection;

  if (connection.effectiveType === '4g' && connection.downlink > 10) {
    return 'fast';
  }

  if (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g') {
    return 'slow';
  }

  return connection.effectiveType === '3g' ? 'slow' : 'fast';
}

// Reduce motion preference detection
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Battery API for performance adaptation
export function getBatteryLevel(): Promise<number> {
  if (typeof navigator === 'undefined' || !('getBattery' in navigator)) {
    return Promise.resolve(1);
  }

  const navigatorWithBattery = navigator as unknown as { getBattery: () => Promise<{ level: number }> };
  return navigatorWithBattery.getBattery().then((battery) => battery.level);
}

// Adaptive loading based on device capabilities
export async function shouldUseHighQuality(): Promise<boolean> {
  const deviceType = getDeviceType();
  const connectionQuality = getConnectionQuality();
  const batteryLevel = await getBatteryLevel();

  // Use high quality on desktop with fast connection and good battery
  if (deviceType === 'desktop' && connectionQuality === 'fast') {
    return true;
  }

  // Use high quality on mobile/tablet only with fast connection and good battery
  if (connectionQuality === 'fast' && batteryLevel > 0.5) {
    return true;
  }

  return false;
}

// Bundle size monitoring
export function logBundleSize(): void {
  if (process.env.NODE_ENV !== 'development') return;

  // This will be populated by webpack bundle analyzer
  const bundleInfo = (window as unknown as { __BUNDLE_INFO__?: unknown }).__BUNDLE_INFO__;

  if (bundleInfo) {
    console.log('Bundle Analysis:', bundleInfo);
  }
}

// Critical resource hints
export function addResourceHints(): void {
  if (typeof document === 'undefined') return;

  // Preconnect to Supabase
  const preconnectSupabase = document.createElement('link');
  preconnectSupabase.rel = 'preconnect';
  preconnectSupabase.href = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  document.head.appendChild(preconnectSupabase);

  // DNS prefetch for common domains
  const dnsPrefetch = document.createElement('link');
  dnsPrefetch.rel = 'dns-prefetch';
  dnsPrefetch.href = '//fonts.googleapis.com';
  document.head.appendChild(dnsPrefetch);
}

// Basic Core Web Vitals monitoring without external dependencies
function monitorCoreWebVitals(): void {
  if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return;

  try {
    // Monitor First Contentful Paint (FCP)
    const paintObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          console.log(`🎨 FCP: ${entry.startTime.toFixed(2)}ms`);
        }
        if (entry.name === 'first-paint') {
          console.log(`🖼️ FP: ${entry.startTime.toFixed(2)}ms`);
        }
      }
    });
    paintObserver.observe({ entryTypes: ['paint'] });

    // Monitor Largest Contentful Paint (LCP)
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      console.log(`📏 LCP: ${lastEntry.startTime.toFixed(2)}ms`);
    });
    lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

    // Monitor First Input Delay (FID)
    const fidObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const fidEntry = entry as unknown as { processingStart: number; startTime: number };
        const fid = fidEntry.processingStart - entry.startTime;
        console.log(`⚡ FID: ${fid.toFixed(2)}ms`);
      }
    });
    fidObserver.observe({ entryTypes: ['first-input'] });

    // Monitor Cumulative Layout Shift (CLS)
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const clsEntry = entry as unknown as { hadRecentInput: boolean; value: number };
        if (!clsEntry.hadRecentInput) {
          clsValue += clsEntry.value;
        }
      }
      console.log(`📐 CLS: ${clsValue.toFixed(4)}`);
    });
    clsObserver.observe({ entryTypes: ['layout-shift'] });

    // Monitor navigation timing
    window.addEventListener('load', () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navigation) {
        console.log(`🚀 TTFB: ${navigation.responseStart.toFixed(2)}ms`);
        console.log(`📄 DOM Content Loaded: ${navigation.domContentLoadedEventEnd.toFixed(2)}ms`);
        console.log(`✅ Load Complete: ${navigation.loadEventEnd.toFixed(2)}ms`);
      }
    });

  } catch {
    console.log('Core Web Vitals monitoring not fully supported');
  }
}

// Performance budget checker
export function checkPerformanceBudget(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('load', () => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (!navigation) return;

    const metrics = {
      fcp: 0, // Will be updated by paint observer
      lcp: 0, // Will be updated by LCP observer
      ttfb: navigation.responseStart,
      domContentLoaded: navigation.domContentLoadedEventEnd,
      loadComplete: navigation.loadEventEnd,
    };

    // Performance budget thresholds (in ms)
    const budget = {
      fcp: 1500,
      lcp: 2500,
      ttfb: 600,
      domContentLoaded: 3000,
      loadComplete: 5000,
    };

    // Check budget violations
    const violations: string[] = [];

    if (metrics.ttfb > budget.ttfb) {
      violations.push(`TTFB: ${metrics.ttfb.toFixed(2)}ms (budget: ${budget.ttfb}ms)`);
    }

    if (metrics.domContentLoaded > budget.domContentLoaded) {
      violations.push(`DOM Content Loaded: ${metrics.domContentLoaded.toFixed(2)}ms (budget: ${budget.domContentLoaded}ms)`);
    }

    if (metrics.loadComplete > budget.loadComplete) {
      violations.push(`Load Complete: ${metrics.loadComplete.toFixed(2)}ms (budget: ${budget.loadComplete}ms)`);
    }

    if (violations.length > 0) {
      console.warn('⚠️ Performance Budget Violations:', violations);
    } else {
      console.log('✅ Performance budget met!');
    }
  });
}

// Initialize performance optimizations
export function initializePerformanceOptimizations(): void {
  if (typeof window === 'undefined') return;

  // Add resource hints
  addResourceHints();

  // Log initial bundle size
  logBundleSize();

  // Set up performance monitoring
  if (process.env.NODE_ENV === 'development') {
    console.log('🔧 Initializing performance monitoring...');

    // Try to use web-vitals package first, fallback to basic monitoring
    // import('web-vitals')
    //   .then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
    //     console.log('📊 Using web-vitals package for detailed metrics');
    //     getCLS((metric) => console.log('📐 CLS:', metric));
    //     getFID((metric) => console.log('⚡ FID:', metric));
    //     getFCP((metric) => console.log('🎨 FCP:', metric));
    //     getLCP((metric) => console.log('📏 LCP:', metric));
    //     getTTFB((metric) => console.log('🚀 TTFB:', metric));
    //   })
    //   .catch(() => {
    //     console.log('📊 Using basic Core Web Vitals monitoring');
    //     monitorCoreWebVitals();
    //   });

    // Always run performance budget checker
    checkPerformanceBudget();

    // Monitor long tasks
    if ('PerformanceObserver' in window) {
      try {
        const longTaskObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.duration > 50) {
              console.warn(`⏱️ Long task detected: ${entry.duration.toFixed(2)}ms`);
            }
          }
        });
        longTaskObserver.observe({ entryTypes: ['longtask'] });
      } catch (error) {
        // Long task monitoring not supported
      }
    }
  }
}