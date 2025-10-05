'use client';

import { SWRConfig } from 'swr';
import { ReactNode } from 'react';

interface SWRProviderProps {
  children: ReactNode;
}

export function SWRProvider({ children }: SWRProviderProps) {
  return (
    <SWRConfig
      value={{
        revalidateOnFocus: false,
        revalidateOnReconnect: true,
        refreshInterval: 30000, // 30 seconds
        dedupingInterval: 5000, // 5 seconds
        errorRetryCount: 3,
        errorRetryInterval: 1000,
        onError: (error) => {
          console.error('SWR Error:', error);
        },
        onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
          // Never retry on 404
          if (error.status === 404) return;

          // Never retry on 403 (forbidden)
          if (error.status === 403) return;

          // Only retry up to 3 times
          if (retryCount >= 3) return;

          // Retry after 1 second with exponential backoff
          setTimeout(() => revalidate({ retryCount }), 1000 * Math.pow(2, retryCount));
        },
      }}
    >
      {children}
    </SWRConfig>
  );
}