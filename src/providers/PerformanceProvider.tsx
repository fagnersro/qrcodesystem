'use client';

import { createContext, useContext, useEffect, ReactNode } from 'react';
import { initializePerformanceOptimizations } from '@/lib/utils/performance';

interface PerformanceContextType {
  // Performance monitoring utilities
  isMonitoring: boolean;
}

const PerformanceContext = createContext<PerformanceContextType>({
  isMonitoring: false,
});

export function usePerformance() {
  return useContext(PerformanceContext);
}

interface PerformanceProviderProps {
  children: ReactNode;
}

export function PerformanceProvider({ children }: PerformanceProviderProps) {
  useEffect(() => {
    // Initialize performance optimizations on mount
    initializePerformanceOptimizations();
    
    // Set up performance monitoring
    if (process.env.NODE_ENV === 'development') {
      // Monitor long tasks
      if ('PerformanceObserver' in window) {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.duration > 50) {
              console.warn('Long task detected:', entry);
            }
          }
        });
        
        observer.observe({ entryTypes: ['longtask'] });
        
        return () => observer.disconnect();
      }
    }
  }, []);

  return (
    <PerformanceContext.Provider value={{ isMonitoring: true }}>
      {children}
    </PerformanceContext.Provider>
  );
}