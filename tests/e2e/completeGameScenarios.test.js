/**
 * End-to-End Tests for Complete Game Scenarios
 * Tests complete user journeys through the Pawthfinder game
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/client/App';
import { mockApiClient } from '../fixtures/mockApiClient';
import { testLadders, testSessions } from '../fixtures/testData';

// Mock the API client
jest.mock('../../src/client/utils/apiClient', () => mockApiClient);

describe('Complete Game Scenarios - End to End', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    jest.clearAllMocks();
    // Reset API client state
    mockApiClient.reset();
  });

  describe('Perfect Game Scenario', () => {
    test('should complete a perfect game with maximum score', async () => {
      // Setup perfect game scenario
      const perfectLadder = testLadders.easy;
      mockApiClient.setLadder(perfectLadder);
      mockApiClient.setSession(testSessions.new);

      render(<App />);

      // Wait for game to load
      await waitFor(() => {
        expect(screen.getByText(perfectLadder.startWord)).toBeInTheDocument();
        expect(screen.getByText(perfectLadder.endWord)).toBeInTheDocument();
      });

      // Complete all words correctly on first try
      for (let i = 0; i < perfectLadder.words.length; i++) {
        const input = screen.getByTestId(`guess-input-${i}`);
        await user.type(input, perfectLadder.words[i]);
        await user.click(screen.getByTestId(`submit-guess-${i}`));

        // Wait for correct guess feedback
        await waitFor(() => {
          expect(screen.getByTestId(`word-slot-${i}`)).toHaveTextContent(perfectLadder.words[i]);
        });
      }

      // Verify perfect game completion
      await waitFor(() => {
        const scoreDisplay = screen.getByTestId('total-score');
        // Perfect score: 10 words * 100 points + 500 completion + 1000 perfect = 2500
        expect(scoreDisplay).toHaveTextContent('2500');
        expect(screen.getByText(/perfect game/i)).toBeInTheDocument();
      });

      // Verify leaderboard submission
      expect(mockApiClient.submitScore).toHaveBeenCalledWith({
        score: 2500,
        perfectGame: true,
        hintsUsed: 0,
        totalAttempts: 10
      });
    });
  });

  describe('Challenging Game Scenario', () => {
    test('should handle a game with hints and multiple attempts', async () => {
      const challengingLadder = testLadders.hard;
      mockApiClient.setLadder(challengingLadder);
      mockApiClient.setSession(testSessions.new);

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(challengingLadder.startWord)).toBeInTheDocument();
      });

      // First word: Use hint and get it right on second try
      let input = screen.getByTestId('guess-input-0');
      
      // Wrong guess first
      await user.type(input, 'wrongword');
      await user.click(screen.getByTestId('submit-guess-0'));
      
      await waitFor(() => {
        expect(screen.getByText(/not quite right/i)).toBeInTheDocument();
      });

      // Use a hint
      await user.click(screen.getByTestId('hint-button-0'));
      
      await waitFor(() => {
        expect(screen.getByTestId('hint-display-0')).toBeInTheDocument();
      });

      // Clear input and try correct word
      await user.clear(input);
      await user.type(input, challengingLadder.words[0]);
      await user.click(screen.getByTestId('submit-guess-0'));

      await waitFor(() => {
        expect(screen.getByTestId('word-slot-0')).toHaveTextContent(challengingLadder.words[0]);
      });

      // Second word: Get it right on third try (no hints)
      input = screen.getByTestId('guess-input-1');
      
      // Two wrong guesses
      await user.type(input, 'wrong1');
      await user.click(screen.getByTestId('submit-guess-1'));
      await waitFor(() => expect(screen.getByText(/not quite right/i)).toBeInTheDocument());

      await user.clear(input);
      await user.type(input, 'wrong2');
      await user.click(screen.getByTestId('submit-guess-1'));
      await waitFor(() => expect(screen.getByText(/not quite right/i)).toBeInTheDocument());

      // Correct on third try
      await user.clear(input);
      await user.type(input, challengingLadder.words[1]);
      await user.click(screen.getByTestId('submit-guess-1'));

      await waitFor(() => {
        expect(screen.getByTestId('word-slot-1')).toHaveTextContent(challengingLadder.words[1]);
      });

      // Complete remaining words normally (first try each)
      for (let i = 2; i < challengingLadder.words.length; i++) {
        input = screen.getByTestId(`guess-input-${i}`);
        await user.type(input, challengingLadder.words[i]);
        await user.click(screen.getByTestId(`submit-guess-${i}`));

        await waitFor(() => {
          expect(screen.getByTestId(`word-slot-${i}`)).toHaveTextContent(challengingLadder.words[i]);
        });
      }

      // Verify final score calculation
      await waitFor(() => {
        const scoreDisplay = screen.getByTestId('total-score');
        // Score: (80-20-20) + 60 + (8*100) + 500 = 1340
        expect(scoreDisplay).toHaveTextContent('1340');
      });
    });
  });

  describe('Session Persistence Scenario', () => {
    test('should restore game state when returning to incomplete game', async () => {
      const partialSession = {
        ...testSessions.partial,
        guesses: [
          { index: 0, word: 'test', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 1, word: 'word', correct: true, attempts: 2, hintsUsed: 1 }
        ],
        totalScore: 160
      };

      mockApiClient.setLadder(testLadders.medium);
      mockApiClient.setSession(partialSession);

      render(<App />);

      // Verify restored state
      await waitFor(() => {
        expect(screen.getByTestId('word-slot-0')).toHaveTextContent('test');
        expect(screen.getByTestId('word-slot-1')).toHaveTextContent('word');
        expect(screen.getByTestId('total-score')).toHaveTextContent('160');
      });

      // Continue game from where left off
      const input = screen.getByTestId('guess-input-2');
      await user.type(input, testLadders.medium.words[2]);
      await user.click(screen.getByTestId('submit-guess-2'));

      await waitFor(() => {
        expect(screen.getByTestId('word-slot-2')).toHaveTextContent(testLadders.medium.words[2]);
        expect(screen.getByTestId('total-score')).toHaveTextContent('260'); // 160 + 100
      });
    });
  });

  describe('Error Recovery Scenario', () => {
    test('should handle network errors gracefully and allow retry', async () => {
      mockApiClient.setLadder(testLadders.easy);
      mockApiClient.setSession(testSessions.new);
      
      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(testLadders.easy.startWord)).toBeInTheDocument();
      });

      // Simulate network error on guess submission
      mockApiClient.setNetworkError(true);

      const input = screen.getByTestId('guess-input-0');
      await user.type(input, testLadders.easy.words[0]);
      await user.click(screen.getByTestId('submit-guess-0'));

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
        expect(screen.getByText(/retry/i)).toBeInTheDocument();
      });

      // Restore network and retry
      mockApiClient.setNetworkError(false);
      await user.click(screen.getByText(/retry/i));

      // Should succeed on retry
      await waitFor(() => {
        expect(screen.getByTestId('word-slot-0')).toHaveTextContent(testLadders.easy.words[0]);
      });
    });
  });

  describe('Leaderboard Integration Scenario', () => {
    test('should display leaderboard and highlight current player', async () => {
      const leaderboardData = [
        { userId: 'player1', score: 2500, rank: 1, completedAt: Date.now() - 3600000 },
        { userId: 'currentPlayer', score: 2200, rank: 2, completedAt: Date.now() - 1800000 },
        { userId: 'player3', score: 1800, rank: 3, completedAt: Date.now() - 900000 }
      ];

      mockApiClient.setLeaderboard(leaderboardData);
      mockApiClient.setCurrentPlayer('currentPlayer');

      render(<App />);

      // Navigate to leaderboard
      await user.click(screen.getByText(/leaderboard/i));

      // Verify leaderboard display
      await waitFor(() => {
        expect(screen.getByText('2500')).toBeInTheDocument();
        expect(screen.getByText('2200')).toBeInTheDocument();
        expect(screen.getByText('1800')).toBeInTheDocument();
      });

      // Verify current player highlighting
      const currentPlayerRow = screen.getByTestId('leaderboard-row-currentPlayer');
      expect(currentPlayerRow).toHaveClass('current-player');
    });
  });
});