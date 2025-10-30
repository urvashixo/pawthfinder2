import request from 'supertest';
import express from 'express';
import { createApp } from '../../src/server/app';
import { ladderRouter } from '../../src/server/routes/ladder';
import { RedisManager, createRedisManager } from '../../src/server/redis';
import { getCurrentMockLadder, getMockLadder } from '../../src/server/data/mockLadders';
import { Ladder, LadderResponse, ErrorResponse } from '../../src/shared/types';

// Mock the Redis manager
jest.mock('../../src/server/redis');
const mockedCreateRedisManager = createRedisManager as jest.MockedFunction<typeof createRedisManager>;

// Mock Devvit context
const mockContext = {
  redis: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    hGetAll: jest.fn(),
    hSet: jest.fn(),
    zAdd: jest.fn(),
    zRange: jest.fn(),
    zRank: jest.fn(),
    zCard: jest.fn()
  }
};

describe('Ladder API Endpoints', () => {
  let app: any;
  let mockRedisManager: jest.Mocked<RedisManager>;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create mock Redis manager instance
    mockRedisManager = {
      getCachedLadder: jest.fn(),
      cacheLadder: jest.fn(),
      clearCachedLadder: jest.fn(),
      getSession: jest.fn(),
      setSession: jest.fn(),
      updateSession: jest.fn(),
      deleteSession: jest.fn(),
      addScore: jest.fn(),
      getTopScores: jest.fn(),
      getPlayerRank: jest.fn(),
      healthCheck: jest.fn()
    } as any;

    // Mock the createRedisManager function
    mockedCreateRedisManager.mockReturnValue(mockRedisManager);

    // Create app instance with context injection for testing
    app = express();
    
    // Basic middleware
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true }));
    
    // Inject mock context for testing
    app.use((req: any, res: any, next: any) => {
      req.context = mockContext;
      next();
    });
    
    // Add the ladder router
    app.use('/api/ladder', ladderRouter);
  });

  describe('GET /api/ladder', () => {
    it('should return current ladder when no ID specified', async () => {
      // Mock cache miss, then successful caching
      mockRedisManager.getCachedLadder.mockResolvedValue(null);
      mockRedisManager.cacheLadder.mockResolvedValue(true);

      const response = await request(app)
        .get('/api/ladder')
        .expect(200);

      const body = response.body as LadderResponse;
      
      expect(body.ladder).toBeDefined();
      expect(body.ladder.id).toBe('daily-001');
      expect(body.ladder.startWord).toBe('CAT');
      expect(body.ladder.endWord).toBe('DOG');
      expect(body.ladder.words).toHaveLength(10);
      expect(body.ladder.hints).toHaveLength(10);

      // Verify Redis operations
      expect(mockRedisManager.getCachedLadder).toHaveBeenCalledWith('daily-001');
      expect(mockRedisManager.cacheLadder).toHaveBeenCalledWith(expect.objectContaining({
        id: 'daily-001'
      }));
    });

    it('should return cached ladder when available', async () => {
      const cachedLadder = getCurrentMockLadder();
      mockRedisManager.getCachedLadder.mockResolvedValue(cachedLadder);

      const response = await request(app)
        .get('/api/ladder')
        .expect(200);

      const body = response.body as LadderResponse;
      
      expect(body.ladder).toEqual(cachedLadder);
      expect(mockRedisManager.getCachedLadder).toHaveBeenCalledWith('daily-001');
      expect(mockRedisManager.cacheLadder).not.toHaveBeenCalled();
    });

    it('should return specific ladder when ID provided in query', async () => {
      mockRedisManager.getCachedLadder.mockResolvedValue(null);
      mockRedisManager.cacheLadder.mockResolvedValue(true);

      const response = await request(app)
        .get('/api/ladder?id=daily-002')
        .expect(200);

      const body = response.body as LadderResponse;
      
      expect(body.ladder).toBeDefined();
      expect(body.ladder.id).toBe('daily-002');
      expect(body.ladder.startWord).toBe('COLD');
      expect(body.ladder.endWord).toBe('WARM');

      expect(mockRedisManager.getCachedLadder).toHaveBeenCalledWith('daily-002');
      expect(mockRedisManager.cacheLadder).toHaveBeenCalled();
    });

    it('should return 404 for non-existent ladder ID', async () => {
      mockRedisManager.getCachedLadder.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/ladder?id=non-existent')
        .expect(404);

      const body = response.body as ErrorResponse;
      
      expect(body.error.code).toBe('LADDER_NOT_FOUND');
      expect(body.error.message).toContain('non-existent');
    });

    it('should handle Redis errors gracefully', async () => {
      mockRedisManager.getCachedLadder.mockRejectedValue(new Error('Redis connection failed'));

      const response = await request(app)
        .get('/api/ladder')
        .expect(500);

      const body = response.body as ErrorResponse;
      
      expect(body.error.code).toBe('INTERNAL_ERROR');
      expect(body.error.message).toBe('Failed to retrieve ladder data');
    });

    it('should return 500 when context is missing', async () => {
      // Create app without context middleware
      const appWithoutContext = createApp();

      const response = await request(appWithoutContext)
        .get('/api/ladder')
        .expect(500);

      const body = response.body as ErrorResponse;
      
      expect(body.error.code).toBe('CONTEXT_MISSING');
      expect(body.error.message).toBe('Devvit context not available');
    });
  });

  describe('GET /api/ladder/:id', () => {
    it('should return specific ladder by ID', async () => {
      mockRedisManager.getCachedLadder.mockResolvedValue(null);
      mockRedisManager.cacheLadder.mockResolvedValue(true);

      const response = await request(app)
        .get('/api/ladder/test-simple')
        .expect(200);

      const body = response.body as LadderResponse;
      
      expect(body.ladder).toBeDefined();
      expect(body.ladder.id).toBe('test-simple');
      expect(body.ladder.startWord).toBe('RUN');
      expect(body.ladder.endWord).toBe('SIT');
      expect(body.ladder.difficulty).toBe('easy');

      expect(mockRedisManager.getCachedLadder).toHaveBeenCalledWith('test-simple');
      expect(mockRedisManager.cacheLadder).toHaveBeenCalled();
    });

    it('should return cached ladder when available', async () => {
      const cachedLadder = getMockLadder('daily-002');
      mockRedisManager.getCachedLadder.mockResolvedValue(cachedLadder);

      const response = await request(app)
        .get('/api/ladder/daily-002')
        .expect(200);

      const body = response.body as LadderResponse;
      
      expect(body.ladder).toEqual(cachedLadder);
      expect(mockRedisManager.getCachedLadder).toHaveBeenCalledWith('daily-002');
      expect(mockRedisManager.cacheLadder).not.toHaveBeenCalled();
    });

    it('should return 404 for non-existent ladder ID', async () => {
      mockRedisManager.getCachedLadder.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/ladder/invalid-id')
        .expect(404);

      const body = response.body as ErrorResponse;
      
      expect(body.error.code).toBe('LADDER_NOT_FOUND');
      expect(body.error.message).toContain('invalid-id');
    });

    it('should handle caching failures gracefully', async () => {
      mockRedisManager.getCachedLadder.mockResolvedValue(null);
      mockRedisManager.cacheLadder.mockResolvedValue(false);

      // Should still return the ladder even if caching fails
      const response = await request(app)
        .get('/api/ladder/daily-001')
        .expect(200);

      const body = response.body as LadderResponse;
      
      expect(body.ladder).toBeDefined();
      expect(body.ladder.id).toBe('daily-001');
    });

    it('should return 500 when context is missing', async () => {
      const appWithoutContext = createApp();

      const response = await request(appWithoutContext)
        .get('/api/ladder/daily-001')
        .expect(500);

      const body = response.body as ErrorResponse;
      
      expect(body.error.code).toBe('CONTEXT_MISSING');
    });
  });

  describe('Ladder Validation', () => {
    it('should validate ladder structure', async () => {
      // Mock an invalid ladder (missing required fields)
      const invalidLadder = {
        id: 'invalid',
        startWord: 'TEST',
        endWord: 'WORD',
        words: ['WORD1'], // Too few words
        hints: [], // No hints
        difficulty: 'easy',
        createdAt: Date.now()
      };

      mockRedisManager.getCachedLadder.mockResolvedValue(invalidLadder as any);

      const response = await request(app)
        .get('/api/ladder/invalid')
        .expect(500);

      const body = response.body as ErrorResponse;
      
      expect(body.error.code).toBe('INVALID_LADDER');
      expect(body.error.message).toBe('Ladder data is invalid or corrupted');
    });
  });

  describe('Caching Behavior', () => {
    it('should cache ladder after successful retrieval', async () => {
      mockRedisManager.getCachedLadder.mockResolvedValue(null);
      mockRedisManager.cacheLadder.mockResolvedValue(true);

      await request(app)
        .get('/api/ladder/daily-001')
        .expect(200);

      expect(mockRedisManager.cacheLadder).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'daily-001',
          startWord: 'CAT',
          endWord: 'DOG'
        })
      );
    });

    it('should not attempt to cache when ladder is already cached', async () => {
      const cachedLadder = getCurrentMockLadder();
      mockRedisManager.getCachedLadder.mockResolvedValue(cachedLadder);

      await request(app)
        .get('/api/ladder')
        .expect(200);

      expect(mockRedisManager.cacheLadder).not.toHaveBeenCalled();
    });

    it('should handle cache retrieval errors', async () => {
      mockRedisManager.getCachedLadder.mockRejectedValue(new Error('Cache error'));

      const response = await request(app)
        .get('/api/ladder')
        .expect(500);

      const body = response.body as ErrorResponse;
      expect(body.error.code).toBe('INTERNAL_ERROR');
    });
  });
});