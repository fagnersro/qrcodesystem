import { withRetry, RetryError } from '../retry';

describe('withRetry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should succeed on first attempt', async () => {
    const mockFn = jest.fn().mockResolvedValue('success');
    
    const result = await withRetry(mockFn);
    
    expect(result).toBe('success');
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should retry on network errors', async () => {
    const networkError = new Error('Network error');
    (networkError as any).name = 'NetworkError';
    
    const mockFn = jest.fn()
      .mockRejectedValueOnce(networkError)
      .mockRejectedValueOnce(networkError)
      .mockResolvedValue('success');
    
    const result = await withRetry(mockFn, { maxAttempts: 3, delay: 10 });
    
    expect(result).toBe('success');
    expect(mockFn).toHaveBeenCalledTimes(3);
  });

  it('should retry on 5xx server errors', async () => {
    const serverError = new Error('Server error');
    (serverError as any).status = 500;
    
    const mockFn = jest.fn()
      .mockRejectedValueOnce(serverError)
      .mockResolvedValue('success');
    
    const result = await withRetry(mockFn, { maxAttempts: 2, delay: 10 });
    
    expect(result).toBe('success');
    expect(mockFn).toHaveBeenCalledTimes(2);
  });

  it('should not retry on 4xx client errors', async () => {
    const clientError = new Error('Not found');
    (clientError as any).status = 404;
    
    const mockFn = jest.fn().mockRejectedValue(clientError);
    
    await expect(withRetry(mockFn, { maxAttempts: 3, delay: 10 })).rejects.toThrow('Not found');
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should throw RetryError after max attempts', async () => {
    const networkError = new Error('Network error');
    (networkError as any).name = 'NetworkError';
    
    const mockFn = jest.fn().mockRejectedValue(networkError);
    
    await expect(withRetry(mockFn, { maxAttempts: 3, delay: 10 })).rejects.toThrow(RetryError);
    expect(mockFn).toHaveBeenCalledTimes(3);
  });

  it('should use exponential backoff by default', async () => {
    const networkError = new Error('Network error');
    (networkError as any).name = 'NetworkError';
    
    const mockFn = jest.fn().mockRejectedValue(networkError);
    const startTime = Date.now();
    
    try {
      await withRetry(mockFn, { maxAttempts: 3, delay: 100 });
    } catch (error) {
      // Should have waited approximately 100ms + 200ms = 300ms total
      const elapsed = Date.now() - startTime;
      expect(elapsed).toBeGreaterThan(250); // Allow some tolerance
    }
  });

  it('should use linear backoff when specified', async () => {
    const networkError = new Error('Network error');
    (networkError as any).name = 'NetworkError';
    
    const mockFn = jest.fn().mockRejectedValue(networkError);
    
    try {
      await withRetry(mockFn, { 
        maxAttempts: 3, 
        delay: 50, 
        backoff: 'linear' 
      });
    } catch (error) {
      expect(mockFn).toHaveBeenCalledTimes(3);
    }
  });

  it('should respect custom retry condition', async () => {
    const customError = new Error('Custom error');
    (customError as any).code = 'CUSTOM_ERROR';
    
    const mockFn = jest.fn().mockRejectedValue(customError);
    
    // Custom condition that retries on CUSTOM_ERROR
    const retryCondition = (error: any) => error.code === 'CUSTOM_ERROR';
    
    await expect(withRetry(mockFn, { 
      maxAttempts: 2, 
      delay: 10,
      retryCondition 
    })).rejects.toThrow(RetryError);
    
    expect(mockFn).toHaveBeenCalledTimes(2);
  });
});