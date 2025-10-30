/**
 * Leaderboard Component
 * Displays top scores and player rankings with real-time updates
 */

import React, { useState, useEffect, useCallback, memo, useMemo } from 'react';
import { apiClient } from '../utils/apiClient';
import LoadingSpinner from './LoadingSpinner';
import UserFeedback from './UserFeedback';
import './Leaderboard.css';

const Leaderboard = memo(({ 
  currentUserId = null, 
  refreshInterval = 30000, // 30 seconds
  maxEntries = 10,
  showCurrentPlayer = true,
  onError = null 
}) => {
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [currentPlayerRank, setCurrentPlayerRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  /**
   * Fetch leaderboard data from API
   */
  const fetchLeaderboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const response = await apiClient.get('/api/leaderboard', {
        limit: maxEntries,
        userId: currentUserId
      });

      const { entries, currentPlayerRank: playerRank } = response.data;
      
      setLeaderboardData(entries || []);
      setCurrentPlayerRank(playerRank || null);
      setLastUpdated(new Date());
      
    } catch (err) {
      const errorMessage = err.message || 'Failed to load leaderboard';
      setError(errorMessage);
      
      if (onError) {
        onError(err);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [maxEntries, currentUserId, onError]);

  /**
   * Manual refresh handler
   */
  const handleRefresh = useCallback(() => {
    fetchLeaderboard(true);
  }, [fetchLeaderboard]);

  /**
   * Initial load and auto-refresh setup
   */
  useEffect(() => {
    fetchLeaderboard();

    // Set up auto-refresh interval
    if (refreshInterval > 0) {
      const interval = setInterval(() => {
        fetchLeaderboard(true);
      }, refreshInterval);

      return () => clearInterval(interval);
    }
  }, [fetchLeaderboard, refreshInterval]);

  // Memoize utility functions to prevent recreation
  const formatScore = useCallback((score) => {
    return score.toLocaleString();
  }, []);

  const formatCompletionTime = useCallback((timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  }, []);

  const getRankDisplay = useCallback((rank) => {
    const suffix = ['th', 'st', 'nd', 'rd'][rank % 10 > 3 || Math.floor(rank / 10) === 1 ? 0 : rank % 10];
    return `${rank}${suffix}`;
  }, []);

  const isCurrentPlayer = useCallback((entry) => {
    return currentUserId && entry.userId === currentUserId;
  }, [currentUserId]);

  if (loading && !refreshing) {
    return (
      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <h3>Leaderboard</h3>
        </div>
        <div className="leaderboard-loading">
          <LoadingSpinner size="medium" />
          <p>Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  if (error && !leaderboardData.length) {
    return (
      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <h3>Leaderboard</h3>
          <button 
            className="refresh-button"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Retry'}
          </button>
        </div>
        <UserFeedback 
          type="error" 
          message={error}
          action={{
            label: 'Try Again',
            onClick: handleRefresh
          }}
        />
      </div>
    );
  }

  return (
    <div className="leaderboard-container">
      <div className="leaderboard-header">
        <div className="leaderboard-title">
          <h3>Leaderboard</h3>
          {lastUpdated && (
            <span className="last-updated">
              Updated {formatCompletionTime(lastUpdated)}
            </span>
          )}
        </div>
        <button 
          className={`refresh-button ${refreshing ? 'refreshing' : ''}`}
          onClick={handleRefresh}
          disabled={refreshing}
          title="Refresh leaderboard"
        >
          {refreshing ? (
            <LoadingSpinner size="small" />
          ) : (
            <span className="refresh-icon">↻</span>
          )}
        </button>
      </div>

      {error && (
        <UserFeedback 
          type="warning" 
          message={`Update failed: ${error}`}
          dismissible
        />
      )}

      {showCurrentPlayer && currentPlayerRank && currentPlayerRank > maxEntries && (
        <div className="current-player-rank">
          <div className="rank-indicator">
            Your rank: {getRankDisplay(currentPlayerRank)}
          </div>
        </div>
      )}

      <div className="leaderboard-content">
        {leaderboardData.length === 0 ? (
          <div className="leaderboard-empty">
            <p>No scores yet. Be the first to complete a game!</p>
          </div>
        ) : (
          <div className="leaderboard-list">
            {leaderboardData.map((entry, index) => {
              const rank = index + 1;
              const isPlayer = isCurrentPlayer(entry);
              
              return (
                <div 
                  key={`${entry.userId}-${entry.completedAt}`}
                  className={`leaderboard-entry ${isPlayer ? 'current-player' : ''} ${rank <= 3 ? `rank-${rank}` : ''}`}
                >
                  <div className="entry-rank">
                    <span className="rank-number">{getRankDisplay(rank)}</span>
                    {rank <= 3 && (
                      <span className="rank-medal">
                        {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
                      </span>
                    )}
                  </div>
                  
                  <div className="entry-details">
                    <div className="entry-main">
                      <span className="player-name">
                        {isPlayer ? 'You' : `Player ${entry.userId.slice(-6)}`}
                      </span>
                      <span className="entry-score">{formatScore(entry.score)}</span>
                    </div>
                    
                    <div className="entry-meta">
                      <span className="completion-time">
                        {formatCompletionTime(entry.completedAt)}
                      </span>
                      
                      <div className="entry-badges">
                        {entry.perfectGame && (
                          <span className="badge perfect-badge" title="Perfect game - no hints or mistakes">
                            Perfect
                          </span>
                        )}
                        {entry.hintsUsed === 0 && !entry.perfectGame && (
                          <span className="badge no-hints-badge" title="No hints used">
                            No Hints
                          </span>
                        )}
                        {entry.totalAttempts <= 10 && (
                          <span className="badge efficient-badge" title="Completed with minimal attempts">
                            Efficient
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="leaderboard-footer">
        <p className="leaderboard-info">
          Showing top {Math.min(maxEntries, leaderboardData.length)} players
        </p>
      </div>
    </div>
  );
});

Leaderboard.displayName = 'Leaderboard';

export default Leaderboard;