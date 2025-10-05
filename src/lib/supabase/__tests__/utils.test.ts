import {
  checkSupabaseConnection,
  handleSupabaseError,
  formatSupabaseTimestamp,
  createSupabaseTimestamp,
} from '../utils';
import { mockSupabaseClient } from '../__mocks__/client';
import { SUPABASE_CONFIG } from '../config';

// Mock the client
jest.mock('../client', () => require('../__mocks__/client'));

describe('Supabase Utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('checkSupabaseConnection', () => {
    it('should return true when connection is successful', async () => {
      const mockLimit = jest.fn().mockResolvedValue({
        data: [{ count: 1 }],
        error: null,
      });
      
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: mockLimit,
        }),
      });

      const result = await checkSupabaseConnection();

      expect(result).toBe(true);
      expect(mockSupabaseClient.from).toHaveBeenCalledWith('stores');
    });

    it('should return false when there is an error', async () => {
      const mockLimit = jest.fn().mockResolvedValue({
        data: null,
        error: { message: 'Connection failed' },
      });
      
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: mockLimit,
        }),
      });

      const result = await checkSupabaseConnection();

      expect(result).toBe(false);
    });

    it('should return false when an exception is thrown', async () => {
      const mockLimit = jest.fn().mockRejectedValue(new Error('Network error'));
      
      mockSupabaseClient.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: mockLimit,
        }),
      });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await checkSupabaseConnection();

      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith(
        'Supabase connection check failed:',
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('handleSupabaseError', () => {
    it('should return empty string for null/undefined error', () => {
      expect(handleSupabaseError(null)).toBe('');
      expect(handleSupabaseError(undefined)).toBe('');
    });

    it('should handle PGRST116 error (not found)', () => {
      const error = { code: 'PGRST116', message: 'No rows found' };
      
      const result = handleSupabaseError(error);
      
      expect(result).toBe(SUPABASE_CONFIG.ERRORS.NOT_FOUND);
    });

    it('should handle 42501 error (unauthorized)', () => {
      const error = { code: '42501', message: 'Insufficient privileges' };
      
      const result = handleSupabaseError(error);
      
      expect(result).toBe(SUPABASE_CONFIG.ERRORS.UNAUTHORIZED);
    });

    it('should handle network errors', () => {
      const error = { message: 'network timeout occurred' };
      
      const result = handleSupabaseError(error);
      
      expect(result).toBe(SUPABASE_CONFIG.ERRORS.NETWORK_ERROR);
    });

    it('should return original message for unknown errors', () => {
      const error = { message: 'Unknown database error' };
      
      const result = handleSupabaseError(error);
      
      expect(result).toBe('Unknown database error');
    });

    it('should return default message when no message is provided', () => {
      const error = { code: 'UNKNOWN' };
      
      const result = handleSupabaseError(error);
      
      expect(result).toBe('An unexpected error occurred');
    });

    it('should handle string errors', () => {
      const error = { message: 'Simple error message' };
      const result = handleSupabaseError(error);
      
      expect(result).toBe('Simple error message');
    });
  });

  describe('formatSupabaseTimestamp', () => {
    it('should convert ISO string to Date object', () => {
      const timestamp = '2024-01-15T10:30:00.000Z';
      
      const result = formatSupabaseTimestamp(timestamp);
      
      expect(result).toBeInstanceOf(Date);
      expect(result.toISOString()).toBe(timestamp);
    });

    it('should handle different timestamp formats', () => {
      const timestamp = '2024-01-15T10:30:00Z';
      
      const result = formatSupabaseTimestamp(timestamp);
      
      expect(result).toBeInstanceOf(Date);
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0); // January is 0
      expect(result.getDate()).toBe(15);
    });

    it('should handle timestamps with timezone', () => {
      const timestamp = '2024-01-15T10:30:00+03:00';
      
      const result = formatSupabaseTimestamp(timestamp);
      
      expect(result).toBeInstanceOf(Date);
      expect(result.toISOString()).toBe('2024-01-15T07:30:00.000Z');
    });
  });

  describe('createSupabaseTimestamp', () => {
    it('should create ISO string from Date object', () => {
      const date = new Date('2024-01-15T10:30:00.000Z');
      
      const result = createSupabaseTimestamp(date);
      
      expect(result).toBe('2024-01-15T10:30:00.000Z');
    });

    it('should create ISO string from current date when no date provided', () => {
      const beforeCall = new Date().toISOString();
      const result = createSupabaseTimestamp();
      const afterCall = new Date().toISOString();
      
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      expect(result >= beforeCall).toBe(true);
      expect(result <= afterCall).toBe(true);
    });

    it('should handle different date inputs', () => {
      const date = new Date(2024, 0, 15, 10, 30, 0); // Local time
      
      const result = createSupabaseTimestamp(date);
      
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      expect(new Date(result).getUTCFullYear()).toBe(2024);
      expect(new Date(result).getUTCMonth()).toBe(0);
      expect(new Date(result).getUTCDate()).toBe(15);
    });
  });

  describe('Error Edge Cases', () => {
    it('should handle malformed error objects', () => {
      const malformedError = { 
        code: null, 
        message: undefined, 
        details: 'Some details' 
      };
      
      const result = handleSupabaseError(malformedError);
      
      expect(result).toBe('An unexpected error occurred');
    });

    it('should handle circular reference errors', () => {
      const circularError: any = { message: 'Circular error' };
      circularError.self = circularError;
      
      const result = handleSupabaseError(circularError);
      
      expect(result).toBe('Circular error');
    });

    it('should handle Error instances', () => {
      const error = new Error('Standard error instance');
      
      const result = handleSupabaseError(error);
      
      expect(result).toBe('Standard error instance');
    });
  });

  describe('Timestamp Edge Cases', () => {
    it('should handle invalid timestamp strings gracefully', () => {
      const invalidTimestamp = 'not-a-date';
      
      const result = formatSupabaseTimestamp(invalidTimestamp);
      
      expect(result).toBeInstanceOf(Date);
      expect(isNaN(result.getTime())).toBe(true);
    });

    it('should handle empty timestamp strings', () => {
      const emptyTimestamp = '';
      
      const result = formatSupabaseTimestamp(emptyTimestamp);
      
      expect(result).toBeInstanceOf(Date);
      expect(isNaN(result.getTime())).toBe(true);
    });

    it('should handle very old dates', () => {
      const oldDate = new Date('1900-01-01T00:00:00.000Z');
      
      const result = createSupabaseTimestamp(oldDate);
      
      expect(result).toBe('1900-01-01T00:00:00.000Z');
    });

    it('should handle future dates', () => {
      const futureDate = new Date('2100-12-31T23:59:59.999Z');
      
      const result = createSupabaseTimestamp(futureDate);
      
      expect(result).toBe('2100-12-31T23:59:59.999Z');
    });
  });
});