/**
 * API Client utilities for server communication
 * Handles HTTP requests with error handling, retries, caching, and loading states
 */

import { apiCache, CACHE_TTL } from './cache.js';
import { performanceMonitor } from './performance.js';

class ApiClient {
  constructor(baseURL = '') {
    this.baseURL = baseURL;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
    this.isOnline = navigator.onLine;
    this.cache = apiCache;
    this.setupOfflineHandling();
  }

  /**
   * Set up offline/online event listeners
   */
  setupOfflineHandling() {
    window.addEventListener('online', () => {
      this.isOnline = true;
      console.log('Connection restored');
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      console.log('Connection lost');
    });
  }

  /**
   * Make HTTP request with error handling, retries, and performance tracking
   */
  async request(endpoint, options = {}) {
    const startTime = performance.now();
    const method = options.method || 'GET';
    
    // Check if offline
    if (!this.isOnline) {
      throw new ApiError(
        0,
        'You appear to be offline. Please check your internet connection.',
        'OFFLINE_ERROR',
        { offline: true }
      );
    }

    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: { ...this.defaultHeaders, ...options.headers },
      timeout: options.timeout || 10000, // 10 second default timeout
      ...options,
    };

    try {
      // Add timeout to fetch request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), config.timeout);
      
      const response = await fetch(url, {
        ...config,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new ApiError(
          response.status,
          errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`,
          errorData.error?.code,
          errorData.error?.details
        );
      }

      const data = await response.json();
      const duration = performance.now() - startTime;
      
      // Track API performance
      performanceMonitor.trackApiCall(endpoint, method, duration, response.status, false);
      
      return { data, status: response.status };
    } catch (error) {
      const duration = performance.now() - startTime;
      
      if (error instanceof ApiError) {
        // Track failed API calls
        performanceMonitor.trackApiCall(endpoint, method, duration, error.status, false);
        throw error;
      }
      
      // Handle specific error types
      if (error.name === 'AbortError') {
        performanceMonitor.trackApiCall(endpoint, method, duration, 0, false);
        throw new ApiError(
          0,
          'Request timed out. Please try again.',
          'TIMEOUT_ERROR',
          { timeout: true }
        );
      }
      
      // Network or other errors
      performanceMonitor.trackApiCall(endpoint, method, duration, 0, false);
      throw new ApiError(
        0,
        'Network error or server unavailable',
        'NETWORK_ERROR',
        { originalError: error.message }
      );
    }
  }

  /**
   * GET request with caching support
   */
  async get(endpoint, params = {}, options = {}) {
    const { useCache = true, cacheTTL = CACHE_TTL.MEDIUM } = options;
    
    // Check cache first for GET requests
    if (useCache) {
      const cachedData = this.cache.get(endpoint, params);
      if (cachedData) {
        // Track cached API call
        performanceMonitor.trackApiCall(endpoint, 'GET', 0, 200, true);
        return { data: cachedData, status: 200, fromCache: true };
      }
    }

    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    
    const response = await this.request(url, { method: 'GET' });
    
    // Cache successful GET responses
    if (useCache && response.status === 200) {
      this.cache.set(endpoint, params, response.data, cacheTTL);
    }
    
    return response;
  }

  /**
   * POST request with cache invalidation
   */
  async post(endpoint, data = {}, options = {}) {
    const { invalidateCache = true } = options;
    
    const response = await this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    // Invalidate related cache entries after successful POST
    if (invalidateCache && response.status >= 200 && response.status < 300) {
      this.invalidateRelatedCache(endpoint);
    }
    
    return response;
  }

  /**
   * PUT request
   */
  async put(endpoint, data = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * DELETE request
   */
  async delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  /**
   * Request with retry logic
   */
  async requestWithRetry(endpoint, options = {}, maxRetries = 3, delay = 1000) {
    let lastError;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.request(endpoint, options);
      } catch (error) {
        lastError = error;
        
        // Don't retry on client errors (4xx) or offline errors
        if ((error.status >= 400 && error.status < 500) || error.code === 'OFFLINE_ERROR') {
          throw error;
        }
        
        // Don't retry on last attempt
        if (attempt === maxRetries) {
          break;
        }
        
        console.log(`Request failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay * Math.pow(2, attempt)}ms...`);
        
        // Exponential backoff with jitter
        const backoffDelay = delay * Math.pow(2, attempt) + Math.random() * 1000;
        await new Promise(resolve => setTimeout(resolve, backoffDelay));
      }
    }
    
    throw lastError;
  }

  /**
   * GET request with automatic retry and caching
   */
  async getWithRetry(endpoint, params = {}, maxRetries = 3, options = {}) {
    const { useCache = true, cacheTTL = CACHE_TTL.MEDIUM } = options;
    
    // Check cache first
    if (useCache) {
      const cachedData = this.cache.get(endpoint, params);
      if (cachedData) {
        // Track cached API call
        performanceMonitor.trackApiCall(endpoint, 'GET', 0, 200, true);
        return { data: cachedData, status: 200, fromCache: true };
      }
    }

    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    
    const response = await this.requestWithRetry(url, { method: 'GET' }, maxRetries);
    
    // Cache successful responses
    if (useCache && response.status === 200) {
      this.cache.set(endpoint, params, response.data, cacheTTL);
    }
    
    return response;
  }

  /**
   * POST request with automatic retry and cache invalidation
   */
  async postWithRetry(endpoint, data = {}, maxRetries = 2, options = {}) {
    const { invalidateCache = true } = options;
    
    const response = await this.requestWithRetry(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    }, maxRetries);
    
    // Invalidate related cache entries after successful POST
    if (invalidateCache && response.status >= 200 && response.status < 300) {
      this.invalidateRelatedCache(endpoint);
    }
    
    return response;
  }

  /**
   * Invalidate cache entries related to an endpoint
   */
  invalidateRelatedCache(endpoint) {
    // Define cache invalidation patterns based on endpoint
    const invalidationMap = {
      '/api/guess': ['/api/session', '/api/leaderboard'],
      '/api/hint': ['/api/session'],
      '/api/session': ['/api/leaderboard'],
      '/api/leaderboard': []
    };

    const patterns = invalidationMap[endpoint] || [];
    patterns.forEach(pattern => {
      this.cache.invalidatePattern(pattern);
    });
  }

  /**
   * Clear all cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return this.cache.getStats();
  }
}

/**
 * Custom API Error class
 */
class ApiError extends Error {
  constructor(status, message, code = null, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /**
   * Check if error is a network error
   */
  isNetworkError() {
    return this.status === 0 || this.code === 'NETWORK_ERROR';
  }

  /**
   * Check if error is a client error (4xx)
   */
  isClientError() {
    return this.status >= 400 && this.status < 500;
  }

  /**
   * Check if error is a server error (5xx)
   */
  isServerError() {
    return this.status >= 500;
  }

  /**
   * Check if error is due to being offline
   */
  isOfflineError() {
    return this.code === 'OFFLINE_ERROR';
  }

  /**
   * Check if error is due to timeout
   */
  isTimeoutError() {
    return this.code === 'TIMEOUT_ERROR';
  }

  /**
   * Check if error is retryable
   */
  isRetryable() {
    return (this.isNetworkError() && !this.isOfflineError()) || this.isServerError() || this.isTimeoutError();
  }

  /**
   * Get user-friendly error message
   */
  getUserMessage() {
    if (this.isOfflineError()) {
      return 'You appear to be offline. Please check your internet connection and try again.';
    }
    
    if (this.isTimeoutError()) {
      return 'The request took too long to complete. Please try again.';
    }
    
    if (this.isNetworkError()) {
      return 'Unable to connect to the server. Please check your internet connection.';
    }
    
    if (this.isServerError()) {
      return 'The server is experiencing issues. Please try again in a moment.';
    }
    
    if (this.status === 429) {
      return 'Too many requests. Please wait a moment before trying again.';
    }
    
    return this.message || 'An unexpected error occurred. Please try again.';
  }
}

// Create and export default instance
export const apiClient = new ApiClient();
export { ApiClient, ApiError };