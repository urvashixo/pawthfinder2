import request from 'supertest';
import { Application } from 'express';
import express from 'express';
import { leaderboardRouter } from '../../src/server/routes/leaderboard';
import { LeaderboardEntry } from '../../src/shared/types';
import { createRedisManager } from '../../src/server/redis';
import { errorHandler, requestLogger } from '../../src/server/middleware';

// Mock Redis manager
jest.mock('../../src/server/redis');
const mockRedisManager = {
  getTopScores: jest.fn(),
  getPlayerRank: jest.fn(),
  addScore: jest.fn()
};

(createRedisManager as jest.Mock).mockReturnValue(mockRedisManager);

// Mock Devvit context
const mockContext = {
  redis: {
    zAdd: jest.fn(),
    zRange: jest.fn(),
    zRank: jest.fn(),
    zCard: jest.fn(),
    hSet: jest.fn(),
    hGetAll: jest.fn()
  }
};

describe('Leaderboard API', () => {
  let app: Application;

  beforeEach(() => {
    // Reset all mocks first
    jest.clearAllMocks();
    mockRedisManager.getTopScores.mockReset();
    mockRedisManager.getPlayerRank.mockReset();
    mockRedisManager.addScore.mockReset();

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
  });

  describe('GET /api/leaderboard', () => {
    it('should return leaderboard entries successfully', async () => {
      const mockEntries: LeaderboardEntry[] = [
        {
          userId: 'user1',
          score: 1500,
          completedAt: Date.now(),
          perfectGame: true,
          hintsUsed: 0,
          totalAttempts: 10
        },
        {
          userId: 'user2',
          score: 1200,
          completedAt: Date.now() - 1000,
          perfectGame: false,
          hintsUsed: 3,
          totalAttempts: 15
        }
      ];

      mockRedisManager.getTopScores.mockResolvedValue(mockEntries);

      const response = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      expect(response.body).toEqual({
        entries: mockEntries,
        currentPlayerRank: undefined
      });
      expect(mockRedisManager.getTopScores).toHaveBeenCalledWith(10);
    });

    it('should return leaderboard with current player rank when userId provided', async () => {
      const mockEntries: LeaderboardEntry[] = [
        {
          userId: 'user1',
          score: 1500,
          completedAt: Date.now(),
          perfectGame: true,
          hintsUsed: 0,
          totalAttempts: 10
        }
      ];

      mockRedisManager.getTopScores.mockResolvedValue(mockEntries);
      mockRedisManager.getPlayerRank.mockResolvedValue(5);

      const response = await request(app)
        .get('/api/leaderboard?userId=testuser&limit=20')
        .expect(200);

      expect(response.body).toEqual({
        entries: mockEntries,
        currentPlayerRank: 5
      });
      expect(mockRedisManager.getTopScores).toHaveBeenCalledWith(20);
      expect(mockRedisManager.getPlayerRank).toHaveBeenCalledWith('testuser');
    });

    it('should handle limit parameter correctly', async () => {
      mockRedisManager.getTopScores.mockResolvedValue([]);

      await request(app)
        .get('/api/leaderboard?limit=50')
        .expect(200);

      expect(mockRedisManager.getTopScores).toHaveBeenCalledWith(50);
    });

    it('should enforce maximum limit of 100', async () => {
      mockRedisManager.getTopScores.mockResolvedValue([]);

      await request(app)
        .get('/api/leaderboard?limit=200')
        .expect(200);

      expect(mockRedisManager.getTopScores).toHaveBeenCalledWith(100);
    });

    it('should handle Redis errors gracefully', async () => {
      mockRedisManager.getTopScores.mockRejectedValue(new Error('Redis error'));

      const response = await request(app)
        .get('/api/leaderboard')
        .expect(500);

      expect(response.body.error).toEqual({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve leaderboard data'
      });
    });
  });

  describe('POST /api/leaderboard', () => {
    it('should submit score to leaderboard successfully', async () => {
      const entryData = {
        userId: 'testuser',
        score: 1300,
        completedAt: Date.now(),
        perfectGame: false,
        hintsUsed: 2,
        totalAttempts: 12
      };

      mockRedisManager.addScore.mockResolvedValue(true);
      mockRedisManager.getPlayerRank.mockResolvedValue(3);

      const response = await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(201);

      expect(response.body).toEqual({
        success: true,
        rank: 3,
        entry: {
          userId: 'testuser',
          score: 1300,
          completedAt: entryData.completedAt,
          perfectGame: false,
          hintsUsed: 2,
          totalAttempts: 12
        }
      });
      expect(mockRedisManager.addScore).toHaveBeenCalledWith({
        userId: 'testuser',
        score: 1300,
        completedAt: entryData.completedAt,
        perfectGame: false,
        hintsUsed: 2,
        totalAttempts: 12
      });
    });

    it('should validate required fields', async () => {
      const invalidData = {
        userId: 'testuser',
        // missing score and completedAt
      };

      const response = await request(app)
        .post('/api/leaderboard')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toEqual({
        code: 'VALIDATION_ERROR',
        message: 'Missing required fields: userId, score, completedAt',
        details: { received: invalidData }
      });
    });

    it('should sanitize and validate entry data', async () => {
      const entryData = {
        userId: 'testuser',
        score: -100, // Should be clamped to 0
        completedAt: Date.now(),
        perfectGame: 'true', // Should be converted to boolean
        hintsUsed: -5, // Should be clamped to 0
        totalAttempts: 0 // Should be clamped to 1
      };

      mockRedisManager.addScore.mockResolvedValue(true);
      mockRedisManager.getPlayerRank.mockResolvedValue(1);

      const response = await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(201);

      expect(mockRedisManager.addScore).toHaveBeenCalledWith({
        userId: 'testuser',
        score: 0,
        completedAt: entryData.completedAt,
        perfectGame: true,
        hintsUsed: 0,
        totalAttempts: 1
      });
    });

    it('should handle Redis add score failure', async () => {
      const entryData = {
        userId: 'testuser',
        score: 1000,
        completedAt: Date.now(),
        perfectGame: false,
        hintsUsed: 1,
        totalAttempts: 10
      };

      mockRedisManager.addScore.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(500);

      expect(response.body.error).toEqual({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add score to leaderboard'
      });
    });

    it('should handle Redis errors gracefully', async () => {
      const entryData = {
        userId: 'testuser',
        score: 1000,
        completedAt: Date.now(),
        perfectGame: false,
        hintsUsed: 1,
        totalAttempts: 10
      };

      mockRedisManager.addScore.mockRejectedValue(new Error('Redis error'));

      const response = await request(app)
        .post('/api/leaderboard')
        .send(entryData)
        .expect(500);

      expect(response.body.error).toEqual({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add score to leaderboard'
      });
    });
  });

  describe('GET /api/leaderboard/rank/:userId', () => {
    it('should return player rank successfully', async () => {
      mockRedisManager.getPlayerRank.mockResolvedValue(7);

      const response = await request(app)
        .get('/api/leaderboard/rank/testuser')
        .expect(200);

      expect(response.body).toEqual({
        userId: 'testuser',
        rank: 7
      });
      expect(mockRedisManager.getPlayerRank).toHaveBeenCalledWith('testuser');
    });

    it('should return 404 when player not found', async () => {
      mockRedisManager.getPlayerRank.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/leaderboard/rank/nonexistentuser')
        .expect(404);

      expect(response.body.error).toEqual({
        code: 'NOT_FOUND',
        message: 'Player not found in leaderboard',
        details: { userId: 'nonexistentuser' }
      });
    });

    it('should validate userId parameter', async () => {
      const response = await request(app)
        .get('/api/leaderboard/rank/')
        .expect(404); // Express will return 404 for missing route parameter
    });

    it('should handle Redis errors gracefully', async () => {
      mockRedisManager.getPlayerRank.mockRejectedValue(new Error('Redis error'));

      const response = await request(app)
        .get('/api/leaderboard/rank/testuser')
        .expect(500);

      expect(response.body.error).toEqual({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve player rank'
      });
    });
  });
});