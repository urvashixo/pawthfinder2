/**
 * Leaderboard Component Tests
 * Tests for leaderboard rendering, data handling, and user interactions
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import Leaderboard from '../../../src/client/components/Leaderboard';
import { apiClient } from '../../../src/client/utils/apiClient';

// Mock API client
jest.mock('../../../src/client/utils/apiClient');

// Mock child components
jest.mock('../../../src/client/components/LoadingSpinner', () => {
  return function MockLoadingSpinner({ size }) {
    return <div data-testid="loading-spinner" data-size={size}>Loading...</div>;
  };
});

jest.mock('../../../src/client/components/UserFeedback', () => {
  return function MockUserFeedback({ type, message, action, dismissible }) {
    return (
      <div data-testid="user-feedback" data-type={type} data-dismissible={dismissible}>
        {message}
        {action && (
          <button onClick={action.onClick}>{action.label}</button>
        )}
      </div>
    );
  };
});

describe('Leaderboard Component', () => {
  const mockLeaderboardData = [
    {
      userId: 'user1',
      score: 2500,
      completedAt: Date.now() - 1000 * 60 * 30, // 30 minutes ago
      perfectGame: true,
      hintsUsed: 0,
      totalAttempts: 10
    },
    {
      userId: 'user2',
      score: 2200,
      completedAt: Date.now() - 1000 * 60 * 60 * 2, // 2 hours ago
      perfectGame: false,
      hintsUsed: 0,
      totalAttempts: 12
    },
    {
      userId: 'user3',
      score: 1800,
      completedAt: Date.now() - 1000 * 60 * 60 * 24, // 1 day ago
      perfectGame: false,
      hintsUsed: 3,
      totalAttempts: 15
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('Initial Loading', () => {
    it('should show loading spinner on initial load', () => {
      apiClient.get.mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<Leaderboard />);

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
      expect(screen.getByText('Loading leaderboard...')).toBeInTheDocument();
    });

    it('should fetch leaderboard data on mount', async () => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: null }
      });

      render(<Leaderboard />);

      await waitFor(() => {
        expect(apiClient.get).toHaveBeenCalledWith('/api/leaderboard', {
          limit: 10,
          userId: null
        });
      });
    });
  });

  describe('Data Display', () => {
    beforeEach(() => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: null }
      });
    });

    it('should render leaderboard entries correctly', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('1st')).toBeInTheDocument();
        expect(screen.getByText('2nd')).toBeInTheDocument();
        expect(screen.getByText('3rd')).toBeInTheDocument();
      });

      expect(screen.getByText('2,500')).toBeInTheDocument();
      expect(screen.getByText('2,200')).toBeInTheDocument();
      expect(screen.getByText('1,800')).toBeInTheDocument();
    });

    it('should display medals for top 3 players', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('🥇')).toBeInTheDocument();
        expect(screen.getByText('🥈')).toBeInTheDocument();
        expect(screen.getByText('🥉')).toBeInTheDocument();
      });
    });

    it('should show achievement badges correctly', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('Perfect')).toBeInTheDocument();
        expect(screen.getByText('No Hints')).toBeInTheDocument();
        expect(screen.getByText('Efficient')).toBeInTheDocument();
      });
    });

    it('should format completion times correctly', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('30m ago')).toBeInTheDocument();
        expect(screen.getByText('2h ago')).toBeInTheDocument();
        expect(screen.getByText('1d ago')).toBeInTheDocument();
      });
    });

    it('should show empty state when no data', async () => {
      apiClient.get.mockResolvedValue({
        data: { entries: [], currentPlayerRank: null }
      });

      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('No scores yet. Be the first to complete a game!')).toBeInTheDocument();
      });
    });
  });

  describe('Current Player Highlighting', () => {
    it('should highlight current player in leaderboard', async () => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: 2 }
      });

      render(<Leaderboard currentUserId="user2" />);

      await waitFor(() => {
        const playerEntry = screen.getByText('You').closest('.leaderboard-entry');
        expect(playerEntry).toHaveClass('current-player');
      });
    });

    it('should show current player rank when outside top entries', async () => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: 15 }
      });

      render(<Leaderboard currentUserId="user4" maxEntries={10} />);

      await waitFor(() => {
        expect(screen.getByText('Your rank: 15th')).toBeInTheDocument();
      });
    });

    it('should not show rank indicator when current player is in top entries', async () => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: 2 }
      });

      render(<Leaderboard currentUserId="user2" maxEntries={10} />);

      await waitFor(() => {
        expect(screen.queryByText(/Your rank:/)).not.toBeInTheDocument();
      });
    });
  });

  describe('Refresh Functionality', () => {
    beforeEach(() => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: null }
      });
    });

    it('should refresh data when refresh button is clicked', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByTitle('Refresh leaderboard')).toBeInTheDocument();
      });

      const refreshButton = screen.getByTitle('Refresh leaderboard');
      fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(apiClient.get).toHaveBeenCalledTimes(2);
      });
    });

    it('should show refreshing state during manual refresh', async () => {
      let resolvePromise;
      apiClient.get.mockImplementation(() => {
        return new Promise((resolve) => {
          resolvePromise = resolve;
        });
      });

      render(<Leaderboard />);

      // Wait for initial load to complete
      act(() => {
        resolvePromise({ data: { entries: mockLeaderboardData, currentPlayerRank: null } });
      });

      await waitFor(() => {
        expect(screen.getByTitle('Refresh leaderboard')).toBeInTheDocument();
      });

      // Start refresh
      const refreshButton = screen.getByTitle('Refresh leaderboard');
      fireEvent.click(refreshButton);

      expect(refreshButton).toHaveClass('refreshing');
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    it('should auto-refresh at specified intervals', async () => {
      render(<Leaderboard refreshInterval={5000} />);

      await waitFor(() => {
        expect(apiClient.get).toHaveBeenCalledTimes(1);
      });

      // Fast-forward time
      act(() => {
        jest.advanceTimersByTime(5000);
      });

      await waitFor(() => {
        expect(apiClient.get).toHaveBeenCalledTimes(2);
      });
    });

    it('should not auto-refresh when interval is 0', async () => {
      render(<Leaderboard refreshInterval={0} />);

      await waitFor(() => {
        expect(apiClient.get).toHaveBeenCalledTimes(1);
      });

      act(() => {
        jest.advanceTimersByTime(10000);
      });

      expect(apiClient.get).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('should show error state when API fails', async () => {
      const errorMessage = 'Failed to load leaderboard';
      apiClient.get.mockRejectedValue(new Error(errorMessage));

      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByTestId('user-feedback')).toBeInTheDocument();
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    it('should call onError callback when provided', async () => {
      const onError = jest.fn();
      const error = new Error('API Error');
      apiClient.get.mockRejectedValue(error);

      render(<Leaderboard onError={onError} />);

      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(error);
      });
    });

    it('should show warning for refresh errors when data exists', async () => {
      // First call succeeds
      apiClient.get.mockResolvedValueOnce({
        data: { entries: mockLeaderboardData, currentPlayerRank: null }
      });

      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('1st')).toBeInTheDocument();
      });

      // Second call fails
      apiClient.get.mockRejectedValueOnce(new Error('Refresh failed'));

      const refreshButton = screen.getByTitle('Refresh leaderboard');
      fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(screen.getByText(/Update failed: Refresh failed/)).toBeInTheDocument();
      });

      // Data should still be visible
      expect(screen.getByText('1st')).toBeInTheDocument();
    });

    it('should retry on error button click', async () => {
      apiClient.get.mockRejectedValueOnce(new Error('Network error'));
      apiClient.get.mockResolvedValueOnce({
        data: { entries: mockLeaderboardData, currentPlayerRank: null }
      });

      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Retry'));

      await waitFor(() => {
        expect(screen.getByText('1st')).toBeInTheDocument();
      });
    });
  });

  describe('Responsive Behavior', () => {
    beforeEach(() => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: null }
      });
    });

    it('should limit entries based on maxEntries prop', async () => {
      render(<Leaderboard maxEntries={2} />);

      await waitFor(() => {
        expect(apiClient.get).toHaveBeenCalledWith('/api/leaderboard', {
          limit: 2,
          userId: null
        });
      });
    });

    it('should show correct entry count in footer', async () => {
      render(<Leaderboard maxEntries={10} />);

      await waitFor(() => {
        expect(screen.getByText('Showing top 3 players')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      apiClient.get.mockResolvedValue({
        data: { entries: mockLeaderboardData, currentPlayerRank: null }
      });
    });

    it('should have proper heading structure', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Leaderboard' })).toBeInTheDocument();
      });
    });

    it('should have accessible button labels', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByTitle('Refresh leaderboard')).toBeInTheDocument();
      });
    });

    it('should provide badge tooltips', async () => {
      render(<Leaderboard />);

      await waitFor(() => {
        const perfectBadge = screen.getByText('Perfect');
        expect(perfectBadge).toHaveAttribute('title', 'Perfect game - no hints or mistakes');
      });
    });
  });

  describe('Time Formatting', () => {
    beforeEach(() => {
      const now = new Date('2023-01-01T12:00:00Z').getTime();
      jest.spyOn(Date, 'now').mockReturnValue(now);
    });

    afterEach(() => {
      Date.now.mockRestore();
    });

    it('should format recent times correctly', async () => {
      const recentData = [
        {
          userId: 'user1',
          score: 1000,
          completedAt: Date.now() - 30000, // 30 seconds ago
          perfectGame: false,
          hintsUsed: 0,
          totalAttempts: 10
        }
      ];

      apiClient.get.mockResolvedValue({
        data: { entries: recentData, currentPlayerRank: null }
      });

      render(<Leaderboard />);

      await waitFor(() => {
        // The time appears in the completion-time span
        expect(screen.getByText('1/1/2023')).toBeInTheDocument();
      });
    });

    it('should format old dates correctly', async () => {
      const oldData = [
        {
          userId: 'user1',
          score: 1000,
          completedAt: Date.now() - 1000 * 60 * 60 * 24 * 10, // 10 days ago
          perfectGame: false,
          hintsUsed: 0,
          totalAttempts: 10
        }
      ];

      apiClient.get.mockResolvedValue({
        data: { entries: oldData, currentPlayerRank: null }
      });

      render(<Leaderboard />);

      await waitFor(() => {
        // The date format will be locale-specific, so check for the expected date
        expect(screen.getByText('22/12/2022')).toBeInTheDocument();
      });
    });
  });

  describe('Score Formatting', () => {
    it('should format large scores with commas', async () => {
      const highScoreData = [
        {
          userId: 'user1',
          score: 12345,
          completedAt: Date.now(),
          perfectGame: false,
          hintsUsed: 0,
          totalAttempts: 10
        }
      ];

      apiClient.get.mockResolvedValue({
        data: { entries: highScoreData, currentPlayerRank: null }
      });

      render(<Leaderboard />);

      await waitFor(() => {
        expect(screen.getByText('12,345')).toBeInTheDocument();
      });
    });
  });
});