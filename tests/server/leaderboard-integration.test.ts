import request from 'supertest';
import { Application } from 'express';
import express from 'express';
import { leaderboardRouter } from '../../src/server/routes/leaderboard';
import { RedisManager } from '../../src/server/redis';
import { LeaderboardEntry } from '../../src/shared/types';
import { errorHandler, requestLogger } from '../../src/server/middleware';

// Mock Devvit context with Redis operations
const mockRedisOperations = {
  zAdd: jest.fn(),
  zRange: jest.fn(),
  zRank: jest.fn(),
  zCard: jest.fn(),
  hSet: jest.fn(),
  hGetAll: jest.fn(),
  del: jest.fn()
};

const mockContext = {
  redis: mockRedisOperations
};

describe('Leaderboard Integration Tests', () => {
  let app: Application;
  let redisManager: RedisManager;

  beforeEach(() => {
    // Create a simple Express app for testing
    app = express();
    app.use(express.json());
    app.use(requestLogger);
    
    // Add mock context to all requests
    app.use((req, res, next) => {
      (req as any).context = mockContext;
      next();
    });
    
    // Mount the leaderboard router
    app.use('/api/leaderboard', leaderboardRouter);
    
    // Add error handler
    app.use(errorHandler);
    
    redisManager = new RedisManager(mockContext as any);
    jest.clearAllMocks();
  });

  describe('Complete leaderboard workflow', () => {
    it('should handle complete score submission and retrieval workflow', async () => {
      // Mock Redis operations for score submission
      mockRedisOperations.zAdd.mockResolvedValue(1);
      mockRedisOperations.hSet.mockResolvedValue(1);
      mockRedisOperations.zRange.mockResolvedValue([
        { member: 'user1:1234567890', score: 1500 },
        { member: 'user2:1234567891', score: 1200 }
      ]);
      mockRedisOperations.hGetAll
        .mockResolvedValueOnce({
          userId: 'user1',
          score: '1500',
          completedAt: '1234567890',
          perfectGame: 'true',
          hintsUsed: '0',
          totalAttempts: '10'
        })
        .mockResolvedValueOnce({
          userId: 'user2',
          score: '1200',
          completedAt: '1234567891',
          perfectGame: 'false',
          hintsUsed: '3',
          totalAttempts: '15'
        });

      // Step 1: Submit a score
      const entryData = {
        userId: 'user1',
        score: 1500,
        completedAt: 1234567890,
        perfectGame: true,
        hintsUsed: 0,
        totalAttempts: 10
      };

      const submitResponse = await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(201);

      expect(submitResponse.body.success).toBe(true);

      // Step 2: Retrieve leaderboard
      const leaderboardResponse = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      expect(leaderboardResponse.body.entries).toHaveLength(2);
      expect(leaderboardResponse.body.entries[0]).toEqual({
        userId: 'user1',
        score: 1500,
        completedAt: 1234567890,
        perfectGame: true,
        hintsUsed: 0,
        totalAttempts: 10
      });
    });

    it('should handle pagination correctly', async () => {
      // Mock large leaderboard
      const mockEntries = Array.from({ length: 50 }, (_, i) => ({
        member: `user${i}:${1234567890 + i}`,
        score: 1000 - i * 10
      }));

      mockRedisOperations.zRange.mockResolvedValue(mockEntries.slice(0, 25));
      
      // Mock hGetAll for each entry
      for (let i = 0; i < 25; i++) {
        mockRedisOperations.hGetAll.mockResolvedValueOnce({
          userId: `user${i}`,
          score: (1000 - i * 10).toString(),
          completedAt: (1234567890 + i).toString(),
          perfectGame: 'false',
          hintsUsed: '1',
          totalAttempts: '12'
        });
      }

      const response = await request(app)
        .get('/api/leaderboard?limit=25')
        .expect(200);

      expect(response.body.entries).toHaveLength(25);
      expect(mockRedisOperations.zRange).toHaveBeenCalledWith(
        'leaderboard',
        0,
        24,
        { by: 'rank', reverse: true }
      );
    });

    it('should handle player rank retrieval correctly', async () => {
      // Mock Redis operations for rank retrieval
      mockRedisOperations.zRange.mockResolvedValue([
        { member: 'user1:1234567890', score: 1500 },
        { member: 'testuser:1234567891', score: 1200 },
        { member: 'user3:1234567892', score: 1000 }
      ]);
      mockRedisOperations.zRank.mockResolvedValue(1); // 0-based index
      mockRedisOperations.zCard.mockResolvedValue(3);

      const response = await request(app)
        .get('/api/leaderboard/rank/testuser')
        .expect(200);

      expect(response.body).toEqual({
        userId: 'testuser',
        rank: 2 // 1-based rank (3 - 1 = 2)
      });
    });

    it('should handle multiple scores for same user correctly', async () => {
      // Mock user with multiple game completions
      mockRedisOperations.zRange.mockResolvedValue([
        { member: 'testuser:1234567890', score: 1200 },
        { member: 'testuser:1234567891', score: 1500 }, // Best score
        { member: 'testuser:1234567892', score: 1000 }
      ]);
      mockRedisOperations.zRank.mockResolvedValue(0); // Best score is at top
      mockRedisOperations.zCard.mockResolvedValue(3);

      const response = await request(app)
        .get('/api/leaderboard/rank/testuser')
        .expect(200);

      expect(response.body.rank).toBe(3); // Should return rank based on best score
    });
  });

  describe('Error handling in integration scenarios', () => {
    it('should handle Redis connection failures gracefully', async () => {
      mockRedisOperations.zAdd.mockRejectedValue(new Error('Connection failed'));

      const entryData = {
        userId: 'testuser',
        score: 1000,
        completedAt: Date.now(),
        perfectGame: false,
        hintsUsed: 1,
        totalAttempts: 10
      };

      const response = await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(500);

      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });

    it('should handle partial Redis failures during score submission', async () => {
      // zAdd succeeds but hSet fails
      mockRedisOperations.zAdd.mockResolvedValue(1);
      mockRedisOperations.hSet.mockRejectedValue(new Error('Hash set failed'));

      const entryData = {
        userId: 'testuser',
        score: 1000,
        completedAt: Date.now(),
        perfectGame: false,
        hintsUsed: 1,
        totalAttempts: 10
      };

      const response = await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(500);

      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });

    it('should handle corrupted leaderboard data gracefully', async () => {
      mockRedisOperations.zRange.mockResolvedValue([
        { member: 'user1:1234567890', score: 1500 }
      ]);
      // Return empty/corrupted data for hash
      mockRedisOperations.hGetAll.mockResolvedValue({});

      const response = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      // Should return empty entries array when data is corrupted
      expect(response.body.entries).toHaveLength(0);
    });
  });

  describe('Data consistency tests', () => {
    it('should maintain data consistency between sorted set and hash storage', async () => {
      const entryData = {
        userId: 'testuser',
        score: 1300,
        completedAt: 1234567890,
        perfectGame: false,
        hintsUsed: 2,
        totalAttempts: 12
      };

      mockRedisOperations.zAdd.mockResolvedValue(1);
      mockRedisOperations.hSet.mockResolvedValue(1);
      mockRedisOperations.zRange.mockResolvedValue([
        { member: 'testuser:1234567890', score: 1300 }
      ]);
      mockRedisOperations.hGetAll.mockResolvedValue({
        userId: 'testuser',
        score: '1300',
        completedAt: '1234567890',
        perfectGame: 'false',
        hintsUsed: '2',
        totalAttempts: '12'
      });

      // Submit score
      await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(201);

      // Verify Redis operations were called with consistent data
      expect(mockRedisOperations.zAdd).toHaveBeenCalledWith('leaderboard', {
        member: 'testuser:1234567890',
        score: 1300
      });

      expect(mockRedisOperations.hSet).toHaveBeenCalledWith(
        'leaderboard:entry:testuser:1234567890',
        {
          userId: 'testuser',
          score: '1300',
          completedAt: '1234567890',
          perfectGame: 'false',
          hintsUsed: '2',
          totalAttempts: '12'
        }
      );

      // Retrieve and verify data consistency
      const response = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      expect(response.body.entries[0]).toEqual(entryData);
    });
  });
});