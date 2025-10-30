import { LeaderboardEntry } from '../../shared/types';

/**
 * Mock leaderboard data for testing and development
 */

export const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  {
    userId: 'champion-player',
    score: 950,
    completedAt: Date.now() - 86400000, // 1 day ago
    perfectGame: true,
    hintsUsed: 0,
    totalAttempts: 10
  },
  {
    userId: 'speed-runner',
    score: 890,
    completedAt: Date.now() - 172800000, // 2 days ago
    perfectGame: true,
    hintsUsed: 2,
    totalAttempts: 12
  },
  {
    userId: 'word-master',
    score: 850,
    completedAt: Date.now() - 259200000, // 3 days ago
    perfectGame: false,
    hintsUsed: 1,
    totalAttempts: 15
  },
  {
    userId: 'demo-user-2',
    score: 820,
    completedAt: Date.now() - 3300000, // 55 minutes ago
    perfectGame: true,
    hintsUsed: 5,
    totalAttempts: 18
  },
  {
    userId: 'puzzle-solver',
    score: 780,
    completedAt: Date.now() - 345600000, // 4 days ago
    perfectGame: false,
    hintsUsed: 3,
    totalAttempts: 20
  },
  {
    userId: 'brain-teaser',
    score: 720,
    completedAt: Date.now() - 432000000, // 5 days ago
    perfectGame: false,
    hintsUsed: 8,
    totalAttempts: 25
  },
  {
    userId: 'word-wizard',
    score: 680,
    completedAt: Date.now() - 518400000, // 6 days ago
    perfectGame: false,
    hintsUsed: 12,
    totalAttempts: 30
  },
  {
    userId: 'casual-gamer',
    score: 620,
    completedAt: Date.now() - 604800000, // 7 days ago
    perfectGame: false,
    hintsUsed: 15,
    totalAttempts: 35
  },
  {
    userId: 'newbie-player',
    score: 580,
    completedAt: Date.now() - 691200000, // 8 days ago
    perfectGame: false,
    hintsUsed: 18,
    totalAttempts: 40
  },
  {
    userId: 'learning-fast',
    score: 520,
    completedAt: Date.now() - 777600000, // 9 days ago
    perfectGame: false,
    hintsUsed: 22,
    totalAttempts: 45
  }
];

/**
 * Get top scores from leaderboard
 */
export function getTopScores(limit: number = 10): LeaderboardEntry[] {
  return MOCK_LEADERBOARD
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Get player rank by user ID
 */
export function getPlayerRank(userId: string): number | null {
  const sortedEntries = MOCK_LEADERBOARD.sort((a, b) => b.score - a.score);
  const playerIndex = sortedEntries.findIndex(entry => entry.userId === userId);
  return playerIndex >= 0 ? playerIndex + 1 : null;
}

/**
 * Add or update a score in the leaderboard
 */
export function addScore(entry: LeaderboardEntry): boolean {
  // Remove existing entry for this user if it exists
  const existingIndex = MOCK_LEADERBOARD.findIndex(e => e.userId === entry.userId);
  if (existingIndex >= 0) {
    MOCK_LEADERBOARD.splice(existingIndex, 1);
  }
  
  // Add new entry
  MOCK_LEADERBOARD.push(entry);
  
  // Keep only top 100 scores
  MOCK_LEADERBOARD.sort((a, b) => b.score - a.score);
  if (MOCK_LEADERBOARD.length > 100) {
    MOCK_LEADERBOARD.splice(100);
  }
  
  return true;
}

/**
 * Get leaderboard entry for a specific user
 */
export function getUserScore(userId: string): LeaderboardEntry | null {
  return MOCK_LEADERBOARD.find(entry => entry.userId === userId) || null;
}

/**
 * Get leaderboard statistics
 */
export function getLeaderboardStats() {
  const totalPlayers = MOCK_LEADERBOARD.length;
  const perfectGames = MOCK_LEADERBOARD.filter(entry => entry.perfectGame).length;
  const averageScore = totalPlayers > 0 
    ? Math.round(MOCK_LEADERBOARD.reduce((sum, entry) => sum + entry.score, 0) / totalPlayers)
    : 0;
  
  return {
    totalPlayers,
    perfectGames,
    averageScore,
    perfectGameRate: totalPlayers > 0 ? Math.round((perfectGames / totalPlayers) * 100) : 0
  };
}