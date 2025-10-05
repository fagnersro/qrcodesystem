export interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  backoff?: 'linear' | 'exponential';
  retryCondition?: (error: any) => boolean;
}

export class RetryError extends Error {
  constructor(
    message: string,
    public attempts: number,
    public lastError: Error
  ) {
    super(message);
    this.name = 'RetryError';
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    delay = 1000,
    backoff = 'exponential',
    retryCondition = (error) => {
      // Retry on network errors, timeouts, and 5xx server errors
      return (
        error.name === 'NetworkError' ||
        error.name === 'TimeoutError' ||
        (error.status >= 500 && error.status < 600) ||
        error.code === 'ECONNREFUSED' ||
        error.code === 'ENOTFOUND' ||
        error.code === 'ETIMEDOUT'
      );
    },
  } = options;

  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry if condition is not met
      if (!retryCondition(error)) {
        throw error;
      }
      
      // If it's the last attempt, break to throw RetryError
      if (attempt === maxAttempts) {
        break;
      }
      
      // Calculate delay based on backoff strategy
      const currentDelay = backoff === 'exponential' 
        ? delay * Math.pow(2, attempt - 1)
        : delay * attempt;
      
      console.warn(`Attempt ${attempt} failed, retrying in ${currentDelay}ms:`, error);
      
      await new Promise(resolve => setTimeout(resolve, currentDelay));
    }
  }
  
  throw new RetryError(
    `Failed after ${maxAttempts} attempts`,
    maxAttempts,
    lastError!
  );
}

// Hook for using retry logic in React components
import { useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

export function useRetry() {
  const { toast } = useToast();
  
  const retryWithToast = useCallback(async <T>(
    fn: () => Promise<T>,
    options: RetryOptions & { 
      successMessage?: string;
      errorMessage?: string;
    } = {}
  ): Promise<T> => {
    const { successMessage, errorMessage, ...retryOptions } = options;
    
    try {
      const result = await withRetry(fn, retryOptions);
      
      if (successMessage) {
        toast({
          title: "Sucesso",
          description: successMessage,
          variant: "success",
        });
      }
      
      return result;
    } catch (error) {
      const message = errorMessage || 
        (error instanceof RetryError 
          ? `Falha após ${error.attempts} tentativas`
          : 'Ocorreu um erro inesperado'
        );
      
      toast({
        title: "Erro",
        description: message,
        variant: "destructive",
      });
      
      throw error;
    }
  }, [toast]);
  
  return { retryWithToast };
}