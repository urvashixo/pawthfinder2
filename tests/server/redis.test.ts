import { RedisManager, createRedisManager } from '../../src/server/redis';
import { GameSession, LeaderboardEntry, Ladder, GuessEntry } from '../../src/shared/types';
import { REDIS_KEYS } from '../../src/shared/constants';

// Mock Devvit context and Redis
const mockRedis = {
  hGetAll: jest.fn(),
  hSet: jest.fn(),
  del: jest.fn(),
  zAdd: jest.fn(),
  zRange: jest.fn(),
  zRank: jest.fn(),
  zCard: jest.fn(),
  set: jest.fn(),
  get: jest.fn(),
};

const mockContext = {
  redis: mockRedis,
} as any;

describe('RedisManager', () => {
  let redisManager: RedisManager;

  beforeEach(() => {
    redisManager = new RedisManager(mockContext);
    jest.clearAllMocks();
  });

  describe('Session Management', () => {
    const mockUserId = 'user123';
    const mockSession: GameSession = {
      userId: mockUserId,
      ladderId: 'ladder456',
      guesses: [
        {
          index: 0,
          word: 'test',
          correct: true,
          attempts: 1,
          hintsUsed: 0
        }
      ],
      totalScore: 100,
      startedAt: Date.now(),
      completedAt: Date.now() + 1000
    };

    describe('getSession', () => {
      it('should return session data when it exists', async () => {
        const mockRedisData = {
          userId: mockSession.userId,
          ladderId: mockSession.ladderId,
          guesses: JSON.stringify(mockSession.guesses),
          totalScore: mockSession.totalScore.toString(),
          startedAt: mockSession.startedAt.toString(),
          completedAt: mockSession.completedAt!.toString()
        };

        mockRedis.hGetAll.mockResolvedValue(mockRedisData);

        const result = await redisManager.getSession(mockUserId);

        expect(mockRedis.hGetAll).toHaveBeenCalledWith(`${REDIS_KEYS.SESSION_PREFIX}${mockUserId}`);
        expect(result).toEqual(mockSession);
      });

      it('should return null when session does not exist', async () => {
        mockRedis.hGetAll.mockResolvedValue({});

        const result = await redisManager.getSession(mockUserId);

        expect(result).toBeNull();
      });

      it('should return null when Redis operation fails', async () => {
        mockRedis.hGetAll.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.getSession(mockUserId);

        expect(result).toBeNull();
      });

      it('should handle session without completedAt', async () => {
        const sessionWithoutCompletion = { ...mockSession };
        delete sessionWithoutCompletion.completedAt;

        const mockRedisData = {
          userId: sessionWithoutCompletion.userId,
          ladderId: sessionWithoutCompletion.ladderId,
          guesses: JSON.stringify(sessionWithoutCompletion.guesses),
          totalScore: sessionWithoutCompletion.totalScore.toString(),
          startedAt: sessionWithoutCompletion.startedAt.toString()
        };

        mockRedis.hGetAll.mockResolvedValue(mockRedisData);

        const result = await redisManager.getSession(mockUserId);

        expect(result).toEqual(sessionWithoutCompletion);
        expect(result!.completedAt).toBeUndefined();
      });
    });

    describe('setSession', () => {
      it('should store session data successfully', async () => {
        mockRedis.hSet.mockResolvedValue(1);

        const result = await redisManager.setSession(mockSession);

        expect(mockRedis.hSet).toHaveBeenCalledWith(
          `${REDIS_KEYS.SESSION_PREFIX}${mockUserId}`,
          {
            userId: mockSession.userId,
            ladderId: mockSession.ladderId,
            guesses: JSON.stringify(mockSession.guesses),
            totalScore: mockSession.totalScore.toString(),
            startedAt: mockSession.startedAt.toString(),
            completedAt: mockSession.completedAt!.toString()
          }
        );
        expect(result).toBe(true);
      });

      it('should handle session without completedAt', async () => {
        const sessionWithoutCompletion = { ...mockSession };
        delete sessionWithoutCompletion.completedAt;

        mockRedis.hSet.mockResolvedValue(1);

        const result = await redisManager.setSession(sessionWithoutCompletion);

        expect(mockRedis.hSet).toHaveBeenCalledWith(
          `${REDIS_KEYS.SESSION_PREFIX}${mockUserId}`,
          expect.not.objectContaining({ completedAt: expect.anything() })
        );
        expect(result).toBe(true);
      });

      it('should return false when Redis operation fails', async () => {
        mockRedis.hSet.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.setSession(mockSession);

        expect(result).toBe(false);
      });
    });

    describe('updateSession', () => {
      it('should update existing session successfully', async () => {
        // Mock getting current session
        const currentSessionData = {
          userId: mockSession.userId,
          ladderId: mockSession.ladderId,
          guesses: JSON.stringify(mockSession.guesses),
          totalScore: mockSession.totalScore.toString(),
          startedAt: mockSession.startedAt.toString()
        };
        mockRedis.hGetAll.mockResolvedValue(currentSessionData);
        mockRedis.hSet.mockResolvedValue(1);

        const updates = { totalScore: 200, completedAt: Date.now() };
        const result = await redisManager.updateSession(mockUserId, updates);

        expect(result).toBe(true);
        expect(mockRedis.hSet).toHaveBeenCalled();
      });

      it('should return false when session does not exist', async () => {
        mockRedis.hGetAll.mockResolvedValue({});

        const updates = { totalScore: 200 };
        const result = await redisManager.updateSession(mockUserId, updates);

        expect(result).toBe(false);
      });
    });

    describe('deleteSession', () => {
      it('should delete session successfully', async () => {
        mockRedis.del.mockResolvedValue(1);

        const result = await redisManager.deleteSession(mockUserId);

        expect(mockRedis.del).toHaveBeenCalledWith(`${REDIS_KEYS.SESSION_PREFIX}${mockUserId}`);
        expect(result).toBe(true);
      });

      it('should return false when Redis operation fails', async () => {
        mockRedis.del.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.deleteSession(mockUserId);

        expect(result).toBe(false);
      });
    });
  });

  describe('Leaderboard Operations', () => {
    const mockEntry: LeaderboardEntry = {
      userId: 'user123',
      score: 1500,
      completedAt: Date.now(),
      perfectGame: true,
      hintsUsed: 0,
      totalAttempts: 10
    };

    describe('addScore', () => {
      it('should add score to leaderboard successfully', async () => {
        mockRedis.zAdd.mockResolvedValue(1);
        mockRedis.hSet.mockResolvedValue(1);

        const result = await redisManager.addScore(mockEntry);

        const expectedMember = `${mockEntry.userId}:${mockEntry.completedAt}`;
        expect(mockRedis.zAdd).toHaveBeenCalledWith(REDIS_KEYS.LEADERBOARD, {
          member: expectedMember,
          score: mockEntry.score
        });
        expect(result).toBe(true);
      });

      it('should return false when Redis operation fails', async () => {
        mockRedis.zAdd.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.addScore(mockEntry);

        expect(result).toBe(false);
      });
    });

    describe('getTopScores', () => {
      it('should return top scores successfully', async () => {
        const mockMember = `${mockEntry.userId}:${mockEntry.completedAt}`;
        mockRedis.zRange.mockResolvedValue([
          { member: mockMember, score: mockEntry.score }
        ]);
        
        const mockEntryData = {
          userId: mockEntry.userId,
          score: mockEntry.score.toString(),
          completedAt: mockEntry.completedAt.toString(),
          perfectGame: mockEntry.perfectGame.toString(),
          hintsUsed: mockEntry.hintsUsed.toString(),
          totalAttempts: mockEntry.totalAttempts.toString()
        };
        mockRedis.hGetAll.mockResolvedValue(mockEntryData);

        const result = await redisManager.getTopScores(10);

        expect(mockRedis.zRange).toHaveBeenCalledWith(
          REDIS_KEYS.LEADERBOARD,
          0,
          9,
          { by: 'rank', reverse: true }
        );
        expect(result).toEqual([mockEntry]);
      });

      it('should return empty array when no scores exist', async () => {
        mockRedis.zRange.mockResolvedValue([]);

        const result = await redisManager.getTopScores(10);

        expect(result).toEqual([]);
      });

      it('should return empty array when Redis operation fails', async () => {
        mockRedis.zRange.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.getTopScores(10);

        expect(result).toEqual([]);
      });
    });

    describe('getPlayerRank', () => {
      it('should return player rank when found', async () => {
        const mockMember = `${mockEntry.userId}:${mockEntry.completedAt}`;
        mockRedis.zRange.mockResolvedValue([
          { member: mockMember, score: mockEntry.score }
        ]);
        mockRedis.zRank.mockResolvedValue(0); // 0-based rank
        mockRedis.zCard.mockResolvedValue(10); // Total count

        const result = await redisManager.getPlayerRank(mockEntry.userId);

        expect(result).toBe(10); // Reverse rank (total - rank)
      });

      it('should return null when player not found', async () => {
        mockRedis.zRange.mockResolvedValue([]);

        const result = await redisManager.getPlayerRank(mockEntry.userId);

        expect(result).toBeNull();
      });

      it('should return null when Redis operation fails', async () => {
        mockRedis.zRange.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.getPlayerRank(mockEntry.userId);

        expect(result).toBeNull();
      });
    });
  });

  describe('Cache Operations', () => {
    const mockLadder: Ladder = {
      id: 'ladder123',
      startWord: 'start',
      endWord: 'end',
      words: ['word1', 'word2', 'word3', 'word4', 'word5', 'word6', 'word7', 'word8', 'word9', 'word10'],
      hints: [
        { firstLetter: 'w', length: 5, definition: 'a unit of language' }
      ],
      difficulty: 'medium',
      createdAt: Date.now()
    };

    describe('cacheLadder', () => {
      it('should cache ladder successfully', async () => {
        mockRedis.set.mockResolvedValue('OK');

        const result = await redisManager.cacheLadder(mockLadder);

        expect(mockRedis.set).toHaveBeenCalledWith(
          `${REDIS_KEYS.CACHE_LADDER_PREFIX}${mockLadder.id}`,
          JSON.stringify(mockLadder),
          { expiration: expect.any(Date) }
        );
        expect(result).toBe(true);
      });

      it('should return false when Redis operation fails', async () => {
        mockRedis.set.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.cacheLadder(mockLadder);

        expect(result).toBe(false);
      });
    });

    describe('getCachedLadder', () => {
      it('should return cached ladder when it exists', async () => {
        mockRedis.get.mockResolvedValue(JSON.stringify(mockLadder));

        const result = await redisManager.getCachedLadder(mockLadder.id);

        expect(mockRedis.get).toHaveBeenCalledWith(
          `${REDIS_KEYS.CACHE_LADDER_PREFIX}${mockLadder.id}`
        );
        expect(result).toEqual(mockLadder);
      });

      it('should return null when cache miss', async () => {
        mockRedis.get.mockResolvedValue(null);

        const result = await redisManager.getCachedLadder(mockLadder.id);

        expect(result).toBeNull();
      });

      it('should return null when Redis operation fails', async () => {
        mockRedis.get.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.getCachedLadder(mockLadder.id);

        expect(result).toBeNull();
      });
    });

    describe('clearCachedLadder', () => {
      it('should clear cached ladder successfully', async () => {
        mockRedis.del.mockResolvedValue(1);

        const result = await redisManager.clearCachedLadder(mockLadder.id);

        expect(mockRedis.del).toHaveBeenCalledWith(
          `${REDIS_KEYS.CACHE_LADDER_PREFIX}${mockLadder.id}`
        );
        expect(result).toBe(true);
      });

      it('should return false when Redis operation fails', async () => {
        mockRedis.del.mockRejectedValue(new Error('Redis error'));

        const result = await redisManager.clearCachedLadder(mockLadder.id);

        expect(result).toBe(false);
      });
    });
  });

  describe('Health Check', () => {
    it('should return true when Redis is healthy', async () => {
      mockRedis.set.mockResolvedValue('OK');
      mockRedis.get.mockResolvedValue('test');
      mockRedis.del.mockResolvedValue(undefined);

      const result = await redisManager.healthCheck();

      expect(mockRedis.set).toHaveBeenCalledWith('health_check_test', 'test');
      expect(mockRedis.get).toHaveBeenCalledWith('health_check_test');
      expect(mockRedis.del).toHaveBeenCalledWith('health_check_test');
      expect(result).toBe(true);
    });

    it('should return false when Redis is unhealthy', async () => {
      mockRedis.set.mockRejectedValue(new Error('Connection failed'));

      const result = await redisManager.healthCheck();

      expect(result).toBe(false);
    });
  });

  describe('Factory Function', () => {
    it('should create RedisManager instance', () => {
      const manager = createRedisManager(mockContext);

      expect(manager).toBeInstanceOf(RedisManager);
    });
  });
});