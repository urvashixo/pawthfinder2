import { Devvit } from '@devvit/public-api';
import { GameSession, LeaderboardEntry, Ladder } from '../shared/types';
import { REDIS_KEYS, GAME_CONFIG } from '../shared/constants';

/**
 * Redis connection and utility functions for Pawthfinder game
 * Handles session management, leaderboard operations, and caching
 */
export class RedisManager {
  private redis: Devvit.Context['redis'];

  constructor(context: Devvit.Context) {
    this.redis = context.redis;
  }

  // Session Management Operations

  /**
   * Get player session data from Redis
   */
  async getSession(userId: string): Promise<GameSession | null> {
    try {
      const sessionKey = `${REDIS_KEYS.SESSION_PREFIX}${userId}`;
      const sessionData = await this.redis.hGetAll(sessionKey);
      
      if (!sessionData || Object.keys(sessionData).length === 0) {
        return null;
      }

      // Parse the stored session data
      const session: GameSession = {
        userId: sessionData.userId || userId,
        ladderId: sessionData.ladderId || '',
        guesses: sessionData.guesses ? JSON.parse(sessionData.guesses) : [],
        totalScore: parseInt(sessionData.totalScore || '0', 10),
        startedAt: parseInt(sessionData.startedAt || '0', 10),
        completedAt: sessionData.completedAt ? parseInt(sessionData.completedAt, 10) : undefined
      };

      return session;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  }

  /**
   * Set/create player session data in Redis
   */
  async setSession(session: GameSession): Promise<boolean> {
    try {
      const sessionKey = `${REDIS_KEYS.SESSION_PREFIX}${session.userId}`;
      
      const sessionData = {
        userId: session.userId,
        ladderId: session.ladderId,
        guesses: JSON.stringify(session.guesses),
        totalScore: session.totalScore.toString(),
        startedAt: session.startedAt.toString(),
        ...(session.completedAt && { completedAt: session.completedAt.toString() })
      };

      await this.redis.hSet(sessionKey, sessionData);
      return true;
    } catch (error) {
      console.error('Error setting session:', error);
      return false;
    }
  }

  /**
   * Update existing session data in Redis
   */
  async updateSession(userId: string, updates: Partial<GameSession>): Promise<boolean> {
    try {
      const sessionKey = `${REDIS_KEYS.SESSION_PREFIX}${userId}`;
      
      // Get current session first
      const currentSession = await this.getSession(userId);
      if (!currentSession) {
        return false;
      }

      // Merge updates with current session
      const updatedSession: GameSession = {
        ...currentSession,
        ...updates
      };

      return await this.setSession(updatedSession);
    } catch (error) {
      console.error('Error updating session:', error);
      return false;
    }
  }

  /**
   * Delete session data from Redis
   */
  async deleteSession(userId: string): Promise<boolean> {
    try {
      const sessionKey = `${REDIS_KEYS.SESSION_PREFIX}${userId}`;
      await this.redis.del(sessionKey);
      return true;
    } catch (error) {
      console.error('Error deleting session:', error);
      return false;
    }
  }

  // Leaderboard Operations

  /**
   * Add a score to the leaderboard
   */
  async addScore(entry: LeaderboardEntry): Promise<boolean> {
    try {
      // Use userId:timestamp as member for uniqueness
      const member = `${entry.userId}:${entry.completedAt}`;
      
      // Store the score in sorted set
      await this.redis.zAdd(REDIS_KEYS.LEADERBOARD, {
        member,
        score: entry.score
      });

      // Store additional entry details in a hash
      const entryKey = `${REDIS_KEYS.LEADERBOARD}:entry:${member}`;
      const entryData = {
        userId: entry.userId,
        score: entry.score.toString(),
        completedAt: entry.completedAt.toString(),
        perfectGame: entry.perfectGame.toString(),
        hintsUsed: entry.hintsUsed.toString(),
        totalAttempts: entry.totalAttempts.toString()
      };

      await this.redis.hSet(entryKey, entryData);
      return true;
    } catch (error) {
      console.error('Error adding score to leaderboard:', error);
      return false;
    }
  }

  /**
   * Get top scores from leaderboard
   */
  async getTopScores(limit: number = 10): Promise<LeaderboardEntry[]> {
    try {
      // Get top scores in descending order
      const topScores = await this.redis.zRange(
        REDIS_KEYS.LEADERBOARD,
        0,
        limit - 1,
        { by: 'rank', reverse: true }
      );

      const entries: LeaderboardEntry[] = [];

      for (const member of topScores) {
        const entryKey = `${REDIS_KEYS.LEADERBOARD}:entry:${member.member}`;
        const entryData = await this.redis.hGetAll(entryKey);

        if (entryData && Object.keys(entryData).length > 0) {
          entries.push({
            userId: entryData.userId,
            score: parseInt(entryData.score, 10),
            completedAt: parseInt(entryData.completedAt, 10),
            perfectGame: entryData.perfectGame === 'true',
            hintsUsed: parseInt(entryData.hintsUsed, 10),
            totalAttempts: parseInt(entryData.totalAttempts, 10)
          });
        }
      }

      return entries;
    } catch (error) {
      console.error('Error getting top scores:', error);
      return [];
    }
  }

  /**
   * Get player's rank in leaderboard
   */
  async getPlayerRank(userId: string): Promise<number | null> {
    try {
      // Get all entries for this user
      const allMembers = await this.redis.zRange(REDIS_KEYS.LEADERBOARD, 0, -1, { by: 'rank' });
      
      // Find the best score for this user
      let bestScore = -1;
      let bestMember = '';

      for (const member of allMembers) {
        if (member.member.startsWith(userId + ':')) {
          if (member.score > bestScore) {
            bestScore = member.score;
            bestMember = member.member;
          }
        }
      }

      if (bestMember) {
        // Get rank using zRank and calculate reverse rank
        const rank = await this.redis.zRank(REDIS_KEYS.LEADERBOARD, bestMember);
        if (rank !== undefined) {
          // Get total count to calculate reverse rank
          const totalCount = await this.redis.zCard(REDIS_KEYS.LEADERBOARD);
          return totalCount - rank; // Convert to reverse 1-based ranking
        }
      }

      return null;
    } catch (error) {
      console.error('Error getting player rank:', error);
      return null;
    }
  }

  // Cache Operations for Ladder Data

  /**
   * Cache ladder data with TTL
   */
  async cacheLadder(ladder: Ladder): Promise<boolean> {
    try {
      const cacheKey = `${REDIS_KEYS.CACHE_LADDER_PREFIX}${ladder.id}`;
      const ttlSeconds = GAME_CONFIG.CACHE_TTL_HOURS * 3600;
      const expirationDate = new Date(Date.now() + ttlSeconds * 1000);
      
      await this.redis.set(cacheKey, JSON.stringify(ladder), { expiration: expirationDate });
      return true;
    } catch (error) {
      console.error('Error caching ladder:', error);
      return false;
    }
  }

  /**
   * Retrieve cached ladder data
   */
  async getCachedLadder(ladderId: string): Promise<Ladder | null> {
    try {
      const cacheKey = `${REDIS_KEYS.CACHE_LADDER_PREFIX}${ladderId}`;
      const cachedData = await this.redis.get(cacheKey);
      
      if (cachedData) {
        return JSON.parse(cachedData) as Ladder;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting cached ladder:', error);
      return null;
    }
  }

  /**
   * Clear cached ladder data
   */
  async clearCachedLadder(ladderId: string): Promise<boolean> {
    try {
      const cacheKey = `${REDIS_KEYS.CACHE_LADDER_PREFIX}${ladderId}`;
      await this.redis.del(cacheKey);
      return true;
    } catch (error) {
      console.error('Error clearing cached ladder:', error);
      return false;
    }
  }

  /**
   * Check Redis connection health
   */
  async healthCheck(): Promise<boolean> {
    try {
      // Use a simple get operation as health check since ping is not available
      const testKey = 'health_check_test';
      await this.redis.set(testKey, 'test');
      const result = await this.redis.get(testKey);
      await this.redis.del(testKey);
      return result === 'test';
    } catch (error) {
      console.error('Redis health check failed:', error);
      return false;
    }
  }
}

/**
 * Factory function to create RedisManager instance
 */
export function createRedisManager(context: Devvit.Context): RedisManager {
  return new RedisManager(context);
}