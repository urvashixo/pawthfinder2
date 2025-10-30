/**
 * Basic integration tests for game flow
 * Tests Requirements: 1.3, 2.5, 4.6, 6.3, 6.4
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/client/App';
import { apiClient } from '../../../src/client/utils/apiClient';

// Mock the API client
jest.mock('../../../src/client/utils/apiClient');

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

describe('Basic Game Flow Integration Tests', () => {
  const mockLadder = {
    id: 'test-ladder-1',
    startWord: 'CAT',
    endWord: 'DOG',
    words: ['BAT', 'BAD', 'BED', 'BEG', 'BIG', 'DIG', 'DOT', 'COT', 'COG', 'LOG'],
    hints: [
      { firstLetter: 'B', length: 3, definition: 'Flying mammal' },
      { firstLetter: 'B', length: 3, definition: 'Not good' },
      { firstLetter: 'B', length: 3, definition: 'Place to sleep' },
      { firstLetter: 'B', length: 3, definition: 'To ask for money' },
      { firstLetter: 'B', length: 3, definition: 'Large in size' },
      { firstLetter: 'D', length: 3, definition: 'To excavate' },
      { firstLetter: 'D', length: 3, definition: 'Small spot' },
      { firstLetter: 'C', length: 3, definition: 'Small bed' },
      { firstLetter: 'C', length: 3, definition: 'Wheel part' },
      { firstLetter: 'L', length: 3, definition: 'Piece of wood' }
    ],
    difficulty: 'medium',
    createdAt: Date.now()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue('test-user-123');
    
    // Default API responses
    apiClient.get.mockImplementation((endpoint) => {
      if (endpoint === '/api/ladder') {
        return Promise.resolve({ data: { ladder: mockLadder } });
      }
      if (endpoint === '/api/session') {
        return Promise.resolve({ data: { session: null } });
      }
      return Promise.reject(new Error('Unknown endpoint'));
    });

    apiClient.post.mockImplementation((endpoint) => {
      if (endpoint === '/api/session') {
        return Promise.resolve({ data: { success: true } });
      }
      if (endpoint === '/api/guess') {
        return Promise.resolve({ 
          data: { correct: true, similarity: 1.0, score: 100, attempts: 1 } 
        });
      }
      if (endpoint === '/api/hint') {
        return Promise.resolve({ 
          data: { level: 1, type: 'first_letter', text: 'B', pointsDeducted: 20 } 
        });
      }
      if (endpoint === '/api/leaderboard') {
        return Promise.resolve({ data: { success: true } });
      }
      return Promise.reject(new Error('Unknown endpoint'));
    });
  });

  test('should initialize game successfully', async () => {
    render(<App />);

    // Should show loading initially
    expect(screen.getByText('Loading Pawthfinder...')).toBeInTheDocument();

    // Wait for game to load
    await waitFor(() => {
      expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
    });

    // Should display ladder words
    expect(screen.getByText('CAT')).toBeInTheDocument();
    expect(screen.getByText('DOG')).toBeInTheDocument();

    // Should show initial score
    expect(screen.getByText('Score:')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();

    // Should show progress
    expect(screen.getByText('0 / 10 words')).toBeInTheDocument();

    // Verify API calls
    expect(apiClient.get).toHaveBeenCalledWith('/api/ladder');
    expect(apiClient.post).toHaveBeenCalledWith('/api/session', expect.any(Object));
  });

  test('should handle navigation between game and leaderboard', async () => {
    apiClient.get.mockImplementation((endpoint, params) => {
      if (endpoint === '/api/ladder') {
        return Promise.resolve({ data: { ladder: mockLadder } });
      }
      if (endpoint === '/api/session') {
        return Promise.resolve({ data: { session: null } });
      }
      if (endpoint === '/api/leaderboard') {
        return Promise.resolve({ 
          data: { 
            entries: [
              { userId: 'user1', score: 1500, completedAt: Date.now(), perfectGame: true, hintsUsed: 0, totalAttempts: 10 }
            ] 
          } 
        });
      }
      return Promise.reject(new Error('Unknown endpoint'));
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
    });

    // Should show game by default
    expect(screen.getByText('CAT')).toBeInTheDocument();

    // Click leaderboard button
    const leaderboardButton = screen.getByText('Leaderboard');
    await userEvent.click(leaderboardButton);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Leaderboard' })).toBeInTheDocument();
    });

    // Click back to game
    const gameButton = screen.getByText('Game');
    await userEvent.click(gameButton);

    // Should show game again
    expect(screen.getByText('CAT')).toBeInTheDocument();
  });

  test('should handle API errors gracefully', async () => {
    apiClient.get.mockRejectedValue(new Error('Network error'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Failed to initialize game. Please try again.')).toBeInTheDocument();
    });

    // Should show retry button
    const retryButton = screen.getByText('Retry');
    expect(retryButton).toBeInTheDocument();
  });

  test('should restore existing session', async () => {
    const existingSession = {
      userId: 'test-user-123',
      ladderId: 'test-ladder-1',
      guesses: [
        { index: 0, word: 'BAT', correct: true, attempts: 1, hintsUsed: 0 }
      ],
      totalScore: 100,
      startedAt: Date.now() - 3600000
    };

    apiClient.get.mockImplementation((endpoint) => {
      if (endpoint === '/api/ladder') {
        return Promise.resolve({ data: { ladder: mockLadder } });
      }
      if (endpoint === '/api/session') {
        return Promise.resolve({ data: { session: existingSession } });
      }
      return Promise.reject(new Error('Unknown endpoint'));
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
    });

    // Should show restored score
    expect(screen.getByText('100')).toBeInTheDocument();

    // Should show progress
    expect(screen.getByText('1 / 10 words')).toBeInTheDocument();

    // Should display the correct guess
    expect(screen.getByText('BAT')).toBeInTheDocument();
  });
});