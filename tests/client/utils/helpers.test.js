import {
  debounce,
  throttle,
  formatErrorMessage,
  isDevelopment,
  generateId,
  isValidWord,
  capitalize,
  formatScore,
  timeAgo
} from '../../../src/client/utils/helpers';

describe('Helper Functions', () => {
  describe('debounce', () => {
    jest.useFakeTimers();

    test('delays function execution', () => {
      const mockFn = jest.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn();
      expect(mockFn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    test('cancels previous calls', () => {
      const mockFn = jest.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn();
      debouncedFn();
      debouncedFn();

      jest.advanceTimersByTime(100);
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    jest.useRealTimers();
  });

  describe('throttle', () => {
    jest.useFakeTimers();

    test('limits function calls', () => {
      const mockFn = jest.fn();
      const throttledFn = throttle(mockFn, 100);

      throttledFn();
      throttledFn();
      throttledFn();

      expect(mockFn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(100);
      throttledFn();
      expect(mockFn).toHaveBeenCalledTimes(2);
    });

    jest.useRealTimers();
  });

  describe('formatErrorMessage', () => {
    test('returns string errors as-is', () => {
      expect(formatErrorMessage('Simple error')).toBe('Simple error');
    });

    test('extracts message from error objects', () => {
      const error = { message: 'Error message' };
      expect(formatErrorMessage(error)).toBe('Error message');
    });

    test('extracts nested error messages', () => {
      const error = { error: { message: 'Nested error' } };
      expect(formatErrorMessage(error)).toBe('Nested error');
    });

    test('returns default message for unknown error formats', () => {
      expect(formatErrorMessage({})).toBe('An unexpected error occurred');
      expect(formatErrorMessage(null)).toBe('An unexpected error occurred');
    });
  });

  describe('isDevelopment', () => {
    const originalEnv = process.env.NODE_ENV;

    afterEach(() => {
      process.env.NODE_ENV = originalEnv;
    });

    test('returns true in development', () => {
      process.env.NODE_ENV = 'development';
      expect(isDevelopment()).toBe(true);
    });

    test('returns false in production', () => {
      process.env.NODE_ENV = 'production';
      expect(isDevelopment()).toBe(false);
    });
  });

  describe('generateId', () => {
    test('generates unique IDs', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    test('uses custom prefix', () => {
      const id = generateId('test');
      expect(id).toMatch(/^test-/);
    });
  });

  describe('isValidWord', () => {
    test('validates correct words', () => {
      expect(isValidWord('cat')).toBe(true);
      expect(isValidWord('hello')).toBe(true);
      expect(isValidWord('WORD')).toBe(true);
    });

    test('rejects invalid inputs', () => {
      expect(isValidWord('')).toBe(false);
      expect(isValidWord('a')).toBe(false); // too short
      expect(isValidWord('cat123')).toBe(false); // contains numbers
      expect(isValidWord('cat-dog')).toBe(false); // contains hyphen
      expect(isValidWord('verylongwordthatexceedslimit')).toBe(false); // too long
      expect(isValidWord(null)).toBe(false);
      expect(isValidWord(undefined)).toBe(false);
    });

    test('handles whitespace', () => {
      expect(isValidWord(' cat ')).toBe(true);
      expect(isValidWord('   ')).toBe(false);
    });
  });

  describe('capitalize', () => {
    test('capitalizes first letter', () => {
      expect(capitalize('hello')).toBe('Hello');
      expect(capitalize('HELLO')).toBe('Hello');
      expect(capitalize('hELLO')).toBe('Hello');
    });

    test('handles edge cases', () => {
      expect(capitalize('')).toBe('');
      expect(capitalize('a')).toBe('A');
      expect(capitalize(null)).toBe('');
      expect(capitalize(undefined)).toBe('');
    });
  });

  describe('formatScore', () => {
    test('formats numbers with locale string', () => {
      expect(formatScore(1000)).toBe('1,000');
      expect(formatScore(1234567)).toBe('1,234,567');
      expect(formatScore(0)).toBe('0');
    });

    test('handles invalid inputs', () => {
      expect(formatScore(null)).toBe('0');
      expect(formatScore(undefined)).toBe('0');
      expect(formatScore('not a number')).toBe('0');
    });
  });

  describe('timeAgo', () => {
    const now = new Date('2023-01-01T12:00:00Z');
    
    beforeAll(() => {
      jest.useFakeTimers();
      jest.setSystemTime(now);
    });

    afterAll(() => {
      jest.useRealTimers();
    });

    test('returns "Just now" for recent timestamps', () => {
      const recent = new Date('2023-01-01T11:59:30Z');
      expect(timeAgo(recent)).toBe('Just now');
    });

    test('returns minutes ago', () => {
      const fiveMinutesAgo = new Date('2023-01-01T11:55:00Z');
      expect(timeAgo(fiveMinutesAgo)).toBe('5 minutes ago');
      
      const oneMinuteAgo = new Date('2023-01-01T11:59:00Z');
      expect(timeAgo(oneMinuteAgo)).toBe('1 minute ago');
    });

    test('returns hours ago', () => {
      const twoHoursAgo = new Date('2023-01-01T10:00:00Z');
      expect(timeAgo(twoHoursAgo)).toBe('2 hours ago');
      
      const oneHourAgo = new Date('2023-01-01T11:00:00Z');
      expect(timeAgo(oneHourAgo)).toBe('1 hour ago');
    });

    test('returns days ago', () => {
      const twoDaysAgo = new Date('2022-12-30T12:00:00Z');
      expect(timeAgo(twoDaysAgo)).toBe('2 days ago');
      
      const oneDayAgo = new Date('2022-12-31T12:00:00Z');
      expect(timeAgo(oneDayAgo)).toBe('1 day ago');
    });

    test('returns formatted date for older timestamps', () => {
      const weekAgo = new Date('2022-12-25T12:00:00Z');
      expect(timeAgo(weekAgo)).toBe('12/25/2022');
    });

    test('handles invalid timestamps', () => {
      expect(timeAgo(null)).toBe('Unknown');
      expect(timeAgo(undefined)).toBe('Unknown');
    });
  });
});