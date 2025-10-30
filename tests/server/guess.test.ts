import request from 'supertest';
import express from 'express';
import { guessRouter } from '../../src/server/routes/guess';
import { createRedisManager } from '../../src/server/redis';
import { getMockLadder } from '../../src/server/data/mockLadders';
import { GameSession, GuessRequest, GuessResponse } from '../../src/shared/types';

// Mock the Redis manager
jest.mock('../../src/server/redis');
const mockCreateRedisManager = createRedisManager as jest.MockedFunction<typeof createRedisManager>;

// Mock the ladder data
jest.mock('../../src/server/data/mockLadders');
const mockGetMockLadder = getMockLadder as jest.MockedFunction<typeof getMockLadder>;

describe('Guess API Endpoint', () => {
  let app: express.Application;
  let mockRedisManager: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Create mock Redis manager
    mockRedisManager = {
      getSession: jest.fn(),
      setSession: jest.fn(),
      updateSession: jest.fn()
    };
    
    mockCreateRedisManager.mockReturnValue(mockRedisManager);
    
    // Create minimal Express app for testing
    app = express();
    app.use(express.json());
    
    // Add context middleware
    app.use((req: any, res: any, next: any) => {
      req.context = {
        redis: {}
      };
      next();
    });
    
    // Mount the guess router
    app.use('/api/guess', guessRouter);
  });

  describe('POST /api/guess', () => {
    const validGuessRequest: GuessRequest = {
      userId: 'test-user-123',
      ladderId: 'daily-001',
      index: 0,
      word: 'BAT'
    };

    const mockLadder = {
      id: 'daily-001',
      startWord: 'CAT',
      endWord: 'DOG',
      words: ['BAT', 'BAD', 'BED', 'BID', 'BIG', 'BOG', 'COG', 'COD', 'ROD', 'LOG'],
      hints: [
        { firstLetter: 'B', length: 3, definition: 'Flying mammal' },
        { firstLetter: 'B', length: 3, definition: 'Not good' },
        { firstLetter: 'B', length: 3, definition: 'Place to sleep' },
        { firstLetter: 'B', length: 3, definition: 'An offer at auction' },
        { firstLetter: 'B', length: 3, definition: 'Large in size' },
        { firstLetter: 'B', length: 3, definition: 'Wetland area' },
        { firstLetter: 'C', length: 3, definition: 'Gear tooth' },
        { firstLetter: 'C', length: 3, definition: 'Type of fish' },
        { firstLetter: 'R', length: 3, definition: 'Fishing pole' },
        { firstLetter: 'L', length: 3, definition: 'Piece of wood' }
      ],
      difficulty: 'medium',
      createdAt: Date.now()
    };

    beforeEach(() => {
      mockGetMockLadder.mockReturnValue(mockLadder);
    });

    it('should accept correct guess and return success response', async () => {
      // Mock existing session
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(200);

      const guessResponse: GuessResponse = response.body;

      expect(guessResponse.correct).toBe(true);
      expect(guessResponse.similarity).toBe(1.0);
      expect(guessResponse.score).toBe(100); // First try score
      expect(guessResponse.attempts).toBe(1);

      // Verify session was updated
      expect(mockRedisManager.setSession).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'test-user-123',
          ladderId: 'daily-001',
          guesses: expect.arrayContaining([
            expect.objectContaining({
              index: 0,
              word: 'bat',
              correct: true,
              attempts: 1,
              hintsUsed: 0
            })
          ])
        })
      );
    });

    it('should handle incorrect guess with similarity feedback', async () => {
      const incorrectGuessRequest: GuessRequest = {
        ...validGuessRequest,
        word: 'CAT' // Wrong word for position 0
      };

      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/guess')
        .send(incorrectGuessRequest)
        .expect(200);

      const guessResponse: GuessResponse = response.body;

      expect(guessResponse.correct).toBe(false);
      expect(guessResponse.similarity).toBeGreaterThan(0); // Should have some similarity
      expect(guessResponse.similarity).toBeLessThan(1.0);
      expect(guessResponse.score).toBe(0); // No score for incorrect guess
      expect(guessResponse.attempts).toBe(1);
    });

    it('should track multiple attempts for the same position', async () => {
      // First attempt - incorrect
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [{
          index: 0,
          word: '',
          correct: false,
          attempts: 1,
          hintsUsed: 0
        }],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(200);

      const guessResponse: GuessResponse = response.body;

      expect(guessResponse.correct).toBe(true);
      expect(guessResponse.attempts).toBe(2); // Second attempt
      expect(guessResponse.score).toBe(80); // Second try score

      // Verify session tracking
      expect(mockRedisManager.setSession).toHaveBeenCalledWith(
        expect.objectContaining({
          guesses: expect.arrayContaining([
            expect.objectContaining({
              index: 0,
              word: 'bat',
              correct: true,
              attempts: 2,
              hintsUsed: 0
            })
          ])
        })
      );
    });

    it('should apply hint penalty to word score', async () => {
      // Session with hints used
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [{
          index: 0,
          word: '',
          correct: false,
          attempts: 0,
          hintsUsed: 2 // 2 hints used
        }],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(200);

      const guessResponse: GuessResponse = response.body;

      expect(guessResponse.correct).toBe(true);
      expect(guessResponse.attempts).toBe(1);
      expect(guessResponse.score).toBe(60); // 100 - (2 * 20) = 60
    });

    it('should create new session if none exists', async () => {
      mockRedisManager.getSession.mockResolvedValue(null);
      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(200);

      expect(response.body.correct).toBe(true);

      // Verify new session was created
      expect(mockRedisManager.setSession).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'test-user-123',
          ladderId: 'daily-001',
          guesses: expect.any(Array),
          totalScore: expect.any(Number),
          startedAt: expect.any(Number)
        })
      );
    });

    it('should mark game as completed when all words are guessed', async () => {
      // Session with 9 words already completed
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [
          { index: 1, word: 'bad', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 2, word: 'bed', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 3, word: 'bid', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 4, word: 'big', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 5, word: 'bog', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 6, word: 'cog', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 7, word: 'cod', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 8, word: 'rod', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 9, word: 'log', correct: true, attempts: 1, hintsUsed: 0 }
        ],
        totalScore: 900,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(200);

      expect(response.body.correct).toBe(true);

      // Verify session was marked as completed
      expect(mockRedisManager.setSession).toHaveBeenCalledWith(
        expect.objectContaining({
          completedAt: expect.any(Number)
        })
      );
    });

    it('should return error for invalid request format', async () => {
      const invalidRequest = {
        userId: 'test-user',
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/guess')
        .send(invalidRequest)
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_REQUEST');
    });

    it('should return error for invalid word', async () => {
      const invalidWordRequest: GuessRequest = {
        ...validGuessRequest,
        word: '123' // Invalid word with numbers
      };

      const response = await request(app)
        .post('/api/guess')
        .send(invalidWordRequest)
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_WORD');
    });

    it('should return error for non-existent ladder', async () => {
      mockGetMockLadder.mockReturnValue(null);

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(404);

      expect(response.body.error.code).toBe('LADDER_NOT_FOUND');
    });

    it('should return error for invalid index', async () => {
      const invalidIndexRequest: GuessRequest = {
        ...validGuessRequest,
        index: 15 // Out of bounds
      };

      const response = await request(app)
        .post('/api/guess')
        .send(invalidIndexRequest)
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_INDEX');
    });

    it('should return error for ladder mismatch in session', async () => {
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'different-ladder', // Different ladder
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(400);

      expect(response.body.error.code).toBe('LADDER_MISMATCH');
    });

    it('should handle Redis errors gracefully', async () => {
      mockRedisManager.getSession.mockRejectedValue(new Error('Redis connection failed'));

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(500);

      expect(response.body.error.code).toBe('INTERNAL_ERROR');
    });

    it('should continue if session save fails', async () => {
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(false); // Save fails

      const response = await request(app)
        .post('/api/guess')
        .send(validGuessRequest)
        .expect(200);

      // Should still return successful response
      expect(response.body.correct).toBe(true);
    });

    it('should normalize word case correctly', async () => {
      const upperCaseRequest: GuessRequest = {
        ...validGuessRequest,
        word: 'BAT' // Uppercase
      };

      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/guess')
        .send(upperCaseRequest)
        .expect(200);

      expect(response.body.correct).toBe(true);
      expect(response.body.similarity).toBe(1.0);
    });
  });

  describe('Similarity Calculation', () => {
    it('should calculate similarity correctly for similar words', async () => {
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      // Test with word that shares some letters with 'BAT'
      const similarWordRequest: GuessRequest = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        index: 0,
        word: 'CAT' // Shares 'AT' with 'BAT'
      };

      const response = await request(app)
        .post('/api/guess')
        .send(similarWordRequest)
        .expect(200);

      expect(response.body.correct).toBe(false);
      expect(response.body.similarity).toBeGreaterThan(0.5); // Should be fairly similar
      expect(response.body.similarity).toBeLessThan(1.0);
    });

    it('should return low similarity for completely different words', async () => {
      const mockSession: GameSession = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(mockSession);
      mockRedisManager.setSession.mockResolvedValue(true);

      const differentWordRequest: GuessRequest = {
        userId: 'test-user-123',
        ladderId: 'daily-001',
        index: 0,
        word: 'XYZ' // Completely different from 'BAT'
      };

      const response = await request(app)
        .post('/api/guess')
        .send(differentWordRequest)
        .expect(200);

      expect(response.body.correct).toBe(false);
      expect(response.body.similarity).toBeLessThan(0.3); // Should be low similarity
    });
  });
});