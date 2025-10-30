/**
 * Integration tests for complete game flow and state management
 * Tests Requirements: 1.3, 2.5, 4.6, 6.3, 6.4
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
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

describe('Game Flow Integration Tests', () => {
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

  const mockSession = {
    userId: 'test-user-123',
    ladderId: 'test-ladder-1',
    guesses: [],
    totalScore: 0,
    startedAt: Date.now()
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

  describe('Game Initialization', () => {
    test('should initialize game with ladder and new session', async () => {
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
      expect(apiClient.get).toHaveBeenCalledWith('/api/session', expect.any(Object));
      expect(apiClient.post).toHaveBeenCalledWith('/api/session', expect.any(Object));
    });

    test('should restore existing session', async () => {
      const existingSession = {
        ...mockSession,
        guesses: [
          { index: 0, word: 'BAT', correct: true, attempts: 1, hintsUsed: 0 }
        ],
        totalScore: 100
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

  describe('Guess Submission', () => {
    test('should handle correct guess submission', async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      });

      // Find first input field and submit a guess
      const inputs = screen.getAllByRole('textbox');
      const firstInput = inputs[0];

      await userEvent.type(firstInput, 'BAT');
      await userEvent.click(screen.getAllByText('→')[0]);

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/api/guess', {
          userId: 'test-user-123',
          ladderId: 'test-ladder-1',
          index: 0,
          word: 'BAT'
        });
      });

      // Should update score
      await waitFor(() => {
        expect(screen.getByText('100')).toBeInTheDocument();
      });

      // Should update progress
      expect(screen.getByText('1 / 10 words')).toBeInTheDocument();
    });

    test('should handle incorrect guess submission', async () => {
      apiClient.post.mockImplementation((endpoint, data) => {
        if (endpoint === '/api/guess') {
          return Promise.resolve({ 
            data: { correct: false, similarity: 0.5, score: 0, attempts: 1 } 
          });
        }
        return Promise.resolve({ data: { success: true } });
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      });

      const inputs = screen.getAllByRole('textbox');
      const firstInput = inputs[0];

      await userEvent.type(firstInput, 'WRONG');
      await userEvent.click(screen.getAllByText('→')[0]);

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/api/guess', {
          userId: 'test-user-123',
          ladderId: 'test-ladder-1',
          index: 0,
          word: 'WRONG'
        });
      });

      // Score should remain 0 (or be negative due to penalty)
      await waitFor(() => {
        expect(screen.getByText('0')).toBeInTheDocument();
      });
    });
  });

  describe('Hint System', () => {
    test('should handle hint requests', async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      });

      // Find and click first hint button
      const hintButtons = screen.getAllByText('💡');
      await userEvent.click(hintButtons[0]);

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/api/hint', {
          userId: 'test-user-123',
          ladderId: 'test-ladder-1',
          index: 0,
          hintLevel: 1
        });
      });

      // Should show hint indicator
      await waitFor(() => {
        expect(screen.getByText('💡1')).toBeInTheDocument();
      });
    });
  });

  describe('Game Completion', () => {
    test('should handle game completion and show completion message', async () => {
      // Mock all guesses as correct
      let guessCount = 0;
      apiClient.post.mockImplementation((endpoint, data) => {
        if (endpoint === '/api/guess') {
          guessCount++;
          return Promise.resolve({ 
            data: { correct: true, similarity: 1.0, score: 100, attempts: 1 } 
          });
        }
        if (endpoint === '/api/leaderboard') {
          return Promise.resolve({ data: { success: true } });
        }
        return Promise.resolve({ data: { success: true } });
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      });

      // Submit correct guesses for all 10 words
      const correctWords = ['BAT', 'BAD', 'BED', 'BEG', 'BIG', 'DIG', 'DOT', 'COT', 'COG', 'LOG'];
      
      for (let i = 0; i < correctWords.length; i++) {
        const inputs = screen.getAllByRole('textbox');
        if (inputs[i]) {
          await userEvent.type(inputs[i], correctWords[i]);
          const submitButtons = screen.getAllByText('→');
          if (submitButtons[i]) {
            await userEvent.click(submitButtons[i]);
            await waitFor(() => {
              expect(apiClient.post).toHaveBeenCalledWith('/api/guess', expect.objectContaining({
                index: i,
                word: correctWords[i]
              }));
            });
          }
        }
      }

      // Should show completion message
      await waitFor(() => {
        expect(screen.getByText('🎉 Congratulations!')).toBeInTheDocument();
        expect(screen.getByText('You completed the word ladder!')).toBeInTheDocument();
      });

      // Should show final score
      expect(screen.getByText(/Final Score:/)).toBeInTheDocument();

      // Should show New Game button
      expect(screen.getByText('New Game')).toBeInTheDocument();
      expect(screen.getByText('Play Again')).toBeInTheDocument();

      // Should submit to leaderboard
      expect(apiClient.post).toHaveBeenCalledWith('/api/leaderboard', expect.objectContaining({
        userId: 'test-user-123',
        score: expect.any(Number),
        completedAt: expect.any(Number)
      }));
    });

    test('should handle new game creation', async () => {
      // Set up completed game state
      const completedSession = {
        ...mockSession,
        guesses: Array.from({ length: 10 }, (_, i) => ({
          index: i,
          word: mockLadder.words[i],
          correct: true,
          attempts: 1,
          hintsUsed: 0
        })),
        totalScore: 1500,
        completedAt: Date.now()
      };

      apiClient.get.mockImplementation((endpoint) => {
        if (endpoint === '/api/ladder') {
          return Promise.resolve({ data: { ladder: mockLadder } });
        }
        if (endpoint === '/api/session') {
          return Promise.resolve({ data: { session: completedSession } });
        }
        return Promise.reject(new Error('Unknown endpoint'));
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🎉 Congratulations!')).toBeInTheDocument();
      });

      // Click New Game button
      const newGameButton = screen.getByText('New Game');
      await userEvent.click(newGameButton);

      await waitFor(() => {
        // Should create new session
        expect(apiClient.post).toHaveBeenCalledWith('/api/session', expect.objectContaining({
          session: expect.objectContaining({
            guesses: [],
            totalScore: 0
          })
        }));
      });

      // Should reset game state
      expect(screen.getByText('0 / 10 words')).toBeInTheDocument();
      expect(screen.queryByText('🎉 Congratulations!')).not.toBeInTheDocument();
    });
  });

  describe('Session Persistence', () => {
    test('should save session after each guess', async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      });

      const inputs = screen.getAllByRole('textbox');
      const firstInput = inputs[0];

      await userEvent.type(firstInput, 'BAT');
      await userEvent.click(screen.getAllByText('→')[0]);

      await waitFor(() => {
        // Should save session after guess
        expect(apiClient.post).toHaveBeenCalledWith('/api/session', expect.objectContaining({
          session: expect.objectContaining({
            guesses: expect.arrayContaining([
              expect.objectContaining({
                index: 0,
                word: 'BAT',
                correct: true
              })
            ])
          })
        }));
      });
    });

    test('should save session after hint usage', async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      });

      const hintButtons = screen.getAllByText('💡');
      await userEvent.click(hintButtons[0]);

      await waitFor(() => {
        // Should save session after hint
        expect(apiClient.post).toHaveBeenCalledWith('/api/session', expect.objectContaining({
          session: expect.objectContaining({
            guesses: expect.arrayContaining([
              expect.objectContaining({
                index: 0,
                hintsUsed: 1
              })
            ])
          })
        }));
      });
    });
  });

  describe('Error Handling', () => {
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

    test('should handle guess submission errors', async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      });

      // Mock guess API to fail
      apiClient.post.mockImplementation((endpoint) => {
        if (endpoint === '/api/guess') {
          return Promise.reject(new Error('Guess submission failed'));
        }
        return Promise.resolve({ data: { success: true } });
      });

      const inputs = screen.getAllByRole('textbox');
      const firstInput = inputs[0];

      await userEvent.type(firstInput, 'BAT');
      await userEvent.click(screen.getAllByText('→')[0]);

      await waitFor(() => {
        expect(screen.getByText('Failed to submit guess. Please try again.')).toBeInTheDocument();
      });
    });
  });

  describe('Navigation', () => {
    test('should switch between game and leaderboard views', async () => {
      apiClient.get.mockImplementation((endpoint) => {
        if (endpoint === '/api/ladder') {
          return Promise.resolve({ data: { ladder: mockLadder } });
        }
        if (endpoint === '/api/session') {
          return Promise.resolve({ data: { session: mockSession } });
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
        expect(apiClient.get).toHaveBeenCalledWith('/api/leaderboard');
      });

      // Click back to game
      const gameButton = screen.getByText('Game');
      await userEvent.click(gameButton);

      // Should show game again
      expect(screen.getByText('CAT')).toBeInTheDocument();
    });
  });
});