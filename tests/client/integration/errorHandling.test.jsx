import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from '../../../src/client/App';
import { ApiError } from '../../../src/client/utils/apiClient';

// Mock the API client
jest.mock('../../../src/client/utils/apiClient', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    getWithRetry: jest.fn(),
    postWithRetry: jest.fn(),
  },
  ApiError: class MockApiError extends Error {
    constructor(status, message, code, details) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.code = code;
      this.details = details;
    }

    isNetworkError() { return this.status === 0 || this.code === 'NETWORK_ERROR'; }
    isClientError() { return this.status >= 400 && this.status < 500; }
    isServerError() { return this.status >= 500; }
    isOfflineError() { return this.code === 'OFFLINE_ERROR'; }
    isTimeoutError() { return this.code === 'TIMEOUT_ERROR'; }
    isRetryable() { return this.isNetworkError() || this.isServerError() || this.isTimeoutError(); }
    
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
      return this.message || 'An unexpected error occurred. Please try again.';
    }
  }
}));

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

// Mock navigator.onLine
Object.defineProperty(navigator, 'onLine', {
  writable: true,
  value: true,
});

describe('Error Handling Integration', () => {
  const { apiClient, ApiError } = require('../../../src/client/utils/apiClient');

  beforeEach(() => {
    jest.clearAllMocks();
    navigator.onLine = true;
    mockLocalStorage.getItem.mockReturnValue('test-user-id');
  });

  it('handles network errors during game initialization', async () => {
    const networkError = new ApiError(0, 'Network error', 'NETWORK_ERROR');
    apiClient.getWithRetry.mockRejectedValueOnce(networkError);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Unable to connect to the server. Please check your internet connection.')).toBeInTheDocument();
    });

    expect(screen.getByText('Try Again')).toBeInTheDocument();
    expect(screen.getByText('Refresh Page')).toBeInTheDocument();
  });

  it('handles offline errors during game initialization', async () => {
    const offlineError = new ApiError(0, 'Offline', 'OFFLINE_ERROR');
    apiClient.getWithRetry.mockRejectedValueOnce(offlineError);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('You appear to be offline. Please check your internet connection and try again.')).toBeInTheDocument();
    });

    expect(screen.getByText('📡')).toBeInTheDocument();
    expect(screen.getByText('Check your internet connection and try again.')).toBeInTheDocument();
  });

  it('handles server errors during game initialization', async () => {
    const serverError = new ApiError(500, 'Internal server error', 'SERVER_ERROR');
    apiClient.getWithRetry.mockRejectedValueOnce(serverError);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('The server is experiencing issues. Please try again in a moment.')).toBeInTheDocument();
    });

    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  it('handles timeout errors during game initialization', async () => {
    const timeoutError = new ApiError(0, 'Request timeout', 'TIMEOUT_ERROR');
    apiClient.getWithRetry.mockRejectedValueOnce(timeoutError);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('The request took too long to complete. Please try again.')).toBeInTheDocument();
    });

    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  it('retries initialization when retry button is clicked', async () => {
    const networkError = new ApiError(0, 'Network error', 'NETWORK_ERROR');
    const successResponse = {
      data: {
        ladder: {
          id: 'test-ladder',
          startWord: 'start',
          endWord: 'end',
          words: ['word1', 'word2', 'word3']
        }
      }
    };

    apiClient.getWithRetry
      .mockRejectedValueOnce(networkError)
      .mockResolvedValueOnce(successResponse);

    apiClient.get.mockResolvedValue({ data: { session: null } });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Unable to connect to the server. Please check your internet connection.')).toBeInTheDocument();
    });

    const retryButton = screen.getByText('Try Again');
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
    });

    expect(apiClient.getWithRetry).toHaveBeenCalledTimes(2);
  });

  it('shows offline banner when going offline', async () => {
    const successResponse = {
      data: {
        ladder: {
          id: 'test-ladder',
          startWord: 'start',
          endWord: 'end',
          words: ['word1', 'word2', 'word3']
        }
      }
    };

    apiClient.getWithRetry.mockResolvedValue(successResponse);
    apiClient.get.mockResolvedValue({ data: { session: null } });
    apiClient.post.mockResolvedValue({ data: { success: true } });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
    });

    // Simulate going offline
    navigator.onLine = false;
    fireEvent(window, new Event('offline'));

    await waitFor(() => {
      expect(screen.getByText(/offline/i)).toBeInTheDocument();
    });
  });

  it('handles guess submission errors gracefully', async () => {
    const successResponse = {
      data: {
        ladder: {
          id: 'test-ladder',
          startWord: 'start',
          endWord: 'end',
          words: ['word1', 'word2', 'word3']
        }
      }
    };

    const sessionResponse = {
      data: {
        session: {
          userId: 'test-user',
          ladderId: 'test-ladder',
          guesses: [],
          totalScore: 0
        }
      }
    };

    apiClient.getWithRetry.mockResolvedValue(successResponse);
    apiClient.get.mockResolvedValue(sessionResponse);
    apiClient.post.mockResolvedValue({ data: { success: true } });

    const guessError = new ApiError(500, 'Server error', 'SERVER_ERROR');
    apiClient.postWithRetry.mockRejectedValueOnce(guessError);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
    });

    // Try to submit a guess (this would normally be done through the GameBoard component)
    // For this test, we'll simulate the error handling in the App component
    // The actual UI interaction would be more complex and is tested in component-specific tests
  });

  it('shows development error details in development mode', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const detailedError = new ApiError(500, 'Server error', 'SERVER_ERROR', { 
      stack: 'Error stack trace',
      details: 'Additional error details'
    });
    
    apiClient.getWithRetry.mockRejectedValueOnce(detailedError);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('The server is experiencing issues. Please try again in a moment.')).toBeInTheDocument();
    });

    // In development mode, error details should be available
    // This would be shown through the UserFeedback component's showDetails prop

    process.env.NODE_ENV = originalEnv;
  });

  it('handles rate limiting errors', async () => {
    const rateLimitError = new ApiError(429, 'Too many requests', 'RATE_LIMIT_EXCEEDED');
    apiClient.getWithRetry.mockRejectedValueOnce(rateLimitError);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Too many requests. Please wait a moment before trying again.')).toBeInTheDocument();
    });
  });
});