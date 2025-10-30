import { ApiClient, ApiError } from '../../../src/client/utils/apiClient';

// Mock fetch
global.fetch = jest.fn();

// Mock navigator.onLine
Object.defineProperty(navigator, 'onLine', {
  writable: true,
  value: true,
});

describe('ApiClient', () => {
  let apiClient;

  beforeEach(() => {
    apiClient = new ApiClient('http://localhost:3000');
    fetch.mockClear();
    navigator.onLine = true;
  });

  describe('request method', () => {
    it('makes successful GET request', async () => {
      const mockResponse = { data: { message: 'success' } };
      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await apiClient.request('/test');

      expect(fetch).toHaveBeenCalledWith('http://localhost:3000/test', expect.objectContaining({
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000
      }));
      expect(result).toEqual({ data: mockResponse, status: 200 });
    });

    it('throws ApiError for HTTP error responses', async () => {
      const errorResponse = {
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found'
        }
      };

      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: () => Promise.resolve(errorResponse)
      });

      try {
        await apiClient.request('/test');
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(404);
        expect(error.code).toBe('NOT_FOUND');
        expect(error.message).toBe('Resource not found');
      }
    });

    it('throws offline error when navigator.onLine is false', async () => {
      navigator.onLine = false;
      // Create a new API client instance to pick up the offline state
      const offlineClient = new ApiClient('http://localhost:3000');

      try {
        await offlineClient.request('/test');
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect(error.code).toBe('OFFLINE_ERROR');
        expect(error.isOfflineError()).toBe(true);
      }
    });

    it('handles network errors', async () => {
      navigator.onLine = true; // Ensure we're online
      const onlineClient = new ApiClient('http://localhost:3000');
      fetch.mockRejectedValueOnce(new Error('Network error'));

      try {
        await onlineClient.request('/test');
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect(error.code).toBe('NETWORK_ERROR');
        expect(error.isNetworkError()).toBe(true);
      }
    });

    it('handles timeout errors', async () => {
      // Mock AbortController
      const mockAbort = jest.fn();
      global.AbortController = jest.fn(() => ({
        signal: {},
        abort: mockAbort
      }));

      fetch.mockImplementationOnce(() => 
        Promise.reject({ name: 'AbortError' })
      );

      try {
        await apiClient.request('/test', { timeout: 100 });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect(error.code).toBe('TIMEOUT_ERROR');
        expect(error.isTimeoutError()).toBe(true);
      }
    });
  });

  describe('requestWithRetry method', () => {
    it('retries on server errors', async () => {
      fetch
        .mockRejectedValueOnce(new Error('Server error'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ data: 'success' })
        });

      const result = await apiClient.requestWithRetry('/test', {}, 2, 10);
      
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(result.data).toEqual({ data: 'success' });
    });

    it('does not retry on client errors', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: () => Promise.resolve({ error: { message: 'Bad request' } })
      });

      await expect(apiClient.requestWithRetry('/test', {}, 2)).rejects.toThrow(ApiError);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('does not retry on offline errors', async () => {
      navigator.onLine = false;
      // Create a new API client instance to pick up the offline state
      const offlineClient = new ApiClient('http://localhost:3000');

      try {
        await offlineClient.requestWithRetry('/test', {}, 2);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect(error.code).toBe('OFFLINE_ERROR');
      }
      
      expect(fetch).not.toHaveBeenCalled();
    });

    it('gives up after max retries', async () => {
      navigator.onLine = true; // Ensure we're online
      const onlineClient = new ApiClient('http://localhost:3000');
      fetch.mockRejectedValue(new Error('Server error'));

      try {
        await onlineClient.requestWithRetry('/test', {}, 2, 10);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect(error.code).toBe('NETWORK_ERROR');
      }
      
      expect(fetch).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });
  });

  describe('convenience methods', () => {
    it('getWithRetry works correctly', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ data: 'success' })
      });

      const result = await apiClient.getWithRetry('/test', { param: 'value' });
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:3000/test?param=value', expect.any(Object));
      expect(result.data).toEqual({ data: 'success' });
    });

    it('postWithRetry works correctly', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ data: 'success' })
      });

      const postData = { key: 'value' };
      const result = await apiClient.postWithRetry('/test', postData);
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:3000/test', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(postData)
      }));
      expect(result.data).toEqual({ data: 'success' });
    });
  });
});

describe('ApiError', () => {
  it('identifies network errors correctly', () => {
    const networkError = new ApiError(0, 'Network error', 'NETWORK_ERROR');
    expect(networkError.isNetworkError()).toBe(true);
    expect(networkError.isClientError()).toBe(false);
    expect(networkError.isServerError()).toBe(false);
  });

  it('identifies client errors correctly', () => {
    const clientError = new ApiError(400, 'Bad request', 'VALIDATION_ERROR');
    expect(clientError.isClientError()).toBe(true);
    expect(clientError.isNetworkError()).toBe(false);
    expect(clientError.isServerError()).toBe(false);
  });

  it('identifies server errors correctly', () => {
    const serverError = new ApiError(500, 'Internal server error', 'SERVER_ERROR');
    expect(serverError.isServerError()).toBe(true);
    expect(serverError.isNetworkError()).toBe(false);
    expect(serverError.isClientError()).toBe(false);
  });

  it('identifies offline errors correctly', () => {
    const offlineError = new ApiError(0, 'Offline', 'OFFLINE_ERROR');
    expect(offlineError.isOfflineError()).toBe(true);
    expect(offlineError.isRetryable()).toBe(false);
  });

  it('identifies timeout errors correctly', () => {
    const timeoutError = new ApiError(0, 'Timeout', 'TIMEOUT_ERROR');
    expect(timeoutError.isTimeoutError()).toBe(true);
    expect(timeoutError.isRetryable()).toBe(true);
  });

  it('determines retryable errors correctly', () => {
    expect(new ApiError(0, 'Network error', 'NETWORK_ERROR').isRetryable()).toBe(true);
    expect(new ApiError(500, 'Server error', 'SERVER_ERROR').isRetryable()).toBe(true);
    expect(new ApiError(0, 'Timeout', 'TIMEOUT_ERROR').isRetryable()).toBe(true);
    expect(new ApiError(400, 'Bad request', 'VALIDATION_ERROR').isRetryable()).toBe(false);
    expect(new ApiError(0, 'Offline', 'OFFLINE_ERROR').isRetryable()).toBe(false);
  });

  it('provides user-friendly messages', () => {
    expect(new ApiError(0, 'Test', 'OFFLINE_ERROR').getUserMessage())
      .toBe('You appear to be offline. Please check your internet connection and try again.');
    
    expect(new ApiError(0, 'Test', 'TIMEOUT_ERROR').getUserMessage())
      .toBe('The request took too long to complete. Please try again.');
    
    expect(new ApiError(0, 'Test', 'NETWORK_ERROR').getUserMessage())
      .toBe('Unable to connect to the server. Please check your internet connection.');
    
    expect(new ApiError(500, 'Test', 'SERVER_ERROR').getUserMessage())
      .toBe('The server is experiencing issues. Please try again in a moment.');
    
    expect(new ApiError(429, 'Test', 'RATE_LIMIT').getUserMessage())
      .toBe('Too many requests. Please wait a moment before trying again.');
    
    expect(new ApiError(400, 'Custom message', 'VALIDATION_ERROR').getUserMessage())
      .toBe('Custom message');
  });
});