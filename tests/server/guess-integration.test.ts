import request from 'supertest';
import express from 'express';
import { guessRouter } from '../../src/server/routes/guess';
import { createRedisManager } from '../../src/server/redis';
import { getMockLadder } from '../../src/server/data/mockLadders';
import { GameSession } from '../../src/shared/types';

// Mock the Redis manager
jest.mock('../../src/server/redis');
const mockCreateRedisManager = createRedisManager as jest.MockedFunction<typeof createRedisManager>;

// Mock the ladder data
jest.mock('../../src/server/data/mockLadders');
const mockGetMockLadder = getMockLadder as jest.MockedFunction<typeof getMockLadder>;

describe('Guess API Integration Tests', () => {
  let app: express.Application;
  let mockRedisManager: any;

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
    jest.clearAllMocks();
    
    mockRedisManager = {
      getSession: jest.fn(),
      setSession: jest.fn(),
      updateSession: jest.fn()
    };
    
    mockCreateRedisManager.mockReturnValue(mockRedisManager);
    mockGetMockLadder.mockReturnValue(mockLadder);
    
    app = express();
    app.use(express.json());
    
    app.use((req: any, res: any, next: any) => {
      req.context = { redis: {} };
      next();
    });
    
    app.use('/api/guess', guessRouter);
  });

  it('should handle complete game flow with scoring', async () => {
    const userId = 'integration-test-user';
    const ladderId = 'daily-001';
    
    // Start with empty session
    let currentSession: GameSession = {
      userId,
      ladderId,
      guesses: [],
      totalScore: 0,
      startedAt: Date.now()
    };

    mockRedisManager.getSession.mockResolvedValue(null); // No existing session
    mockRedisManager.setSession.mockImplementation((session: GameSession) => {
      currentSession = { ...session };
      return Promise.resolve(true);
    });

    // First guess - correct on first try (should get 100 points)
    const firstGuess = await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 0,
        word: 'BAT'
      })
      .expect(200);

    expect(firstGuess.body.correct).toBe(true);
    expect(firstGuess.body.score).toBe(100);
    expect(firstGuess.body.attempts).toBe(1);
    expect(firstGuess.body.similarity).toBe(1.0);

    // Update mock to return the session with first guess
    mockRedisManager.getSession.mockResolvedValue({
      ...currentSession,
      guesses: [{
        index: 0,
        word: 'bat',
        correct: true,
        attempts: 1,
        hintsUsed: 0
      }],
      totalScore: 100
    });

    // Second guess - incorrect first, then correct (should get 80 points)
    const incorrectGuess = await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 1,
        word: 'BED' // Wrong word for position 1 (should be 'BAD')
      })
      .expect(200);

    expect(incorrectGuess.body.correct).toBe(false);
    expect(incorrectGuess.body.score).toBe(0);
    expect(incorrectGuess.body.attempts).toBe(1);
    expect(incorrectGuess.body.similarity).toBeGreaterThan(0); // Should have some similarity

    // Update session with incorrect attempt
    mockRedisManager.getSession.mockResolvedValue({
      ...currentSession,
      guesses: [
        { index: 0, word: 'bat', correct: true, attempts: 1, hintsUsed: 0 },
        { index: 1, word: '', correct: false, attempts: 1, hintsUsed: 0 }
      ],
      totalScore: 90 // 100 - 10 (penalty for incorrect guess)
    });

    // Correct the second guess
    const correctSecondGuess = await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 1,
        word: 'BAD'
      })
      .expect(200);

    expect(correctSecondGuess.body.correct).toBe(true);
    expect(correctSecondGuess.body.score).toBe(80); // Second attempt score
    expect(correctSecondGuess.body.attempts).toBe(2);
    expect(correctSecondGuess.body.similarity).toBe(1.0);

    // Verify session was updated correctly
    expect(mockRedisManager.setSession).toHaveBeenCalledWith(
      expect.objectContaining({
        userId,
        ladderId,
        guesses: expect.arrayContaining([
          expect.objectContaining({
            index: 0,
            word: 'bat',
            correct: true,
            attempts: 1,
            hintsUsed: 0
          }),
          expect.objectContaining({
            index: 1,
            word: 'bad',
            correct: true,
            attempts: 2,
            hintsUsed: 0
          })
        ])
      })
    );
  });

  it('should calculate similarity correctly for different word types', async () => {
    const userId = 'similarity-test-user';
    const ladderId = 'daily-001';

    mockRedisManager.getSession.mockResolvedValue({
      userId,
      ladderId,
      guesses: [],
      totalScore: 0,
      startedAt: Date.now()
    });
    mockRedisManager.setSession.mockResolvedValue(true);

    // Test exact match
    const exactMatch = await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 0,
        word: 'BAT'
      })
      .expect(200);

    expect(exactMatch.body.similarity).toBe(1.0);

    // Test partial match (shares some letters)
    const partialMatch = await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 0,
        word: 'CAT' // Shares 'AT' with 'BAT'
      })
      .expect(200);

    expect(partialMatch.body.similarity).toBeGreaterThan(0.5);
    expect(partialMatch.body.similarity).toBeLessThan(1.0);

    // Test low similarity
    const lowSimilarity = await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 0,
        word: 'XYZ' // Very different from 'BAT'
      })
      .expect(200);

    expect(lowSimilarity.body.similarity).toBeLessThan(0.3);
  });

  it('should handle session persistence correctly', async () => {
    const userId = 'persistence-test-user';
    const ladderId = 'daily-001';

    // First call - no existing session
    mockRedisManager.getSession.mockResolvedValueOnce(null);
    mockRedisManager.setSession.mockResolvedValue(true);

    await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 0,
        word: 'BAT'
      })
      .expect(200);

    // Verify new session was created
    expect(mockRedisManager.setSession).toHaveBeenCalledWith(
      expect.objectContaining({
        userId,
        ladderId,
        guesses: expect.any(Array),
        totalScore: expect.any(Number),
        startedAt: expect.any(Number)
      })
    );

    // Second call - existing session should be loaded
    const existingSession: GameSession = {
      userId,
      ladderId,
      guesses: [{ index: 0, word: 'bat', correct: true, attempts: 1, hintsUsed: 0 }],
      totalScore: 100,
      startedAt: Date.now() - 1000
    };

    mockRedisManager.getSession.mockResolvedValueOnce(existingSession);

    await request(app)
      .post('/api/guess')
      .send({
        userId,
        ladderId,
        index: 1,
        word: 'BAD'
      })
      .expect(200);

    // Verify existing session was used and updated
    expect(mockRedisManager.getSession).toHaveBeenCalledWith(userId);
    expect(mockRedisManager.setSession).toHaveBeenCalledWith(
      expect.objectContaining({
        userId,
        ladderId,
        startedAt: existingSession.startedAt, // Should preserve original start time
        guesses: expect.arrayContaining([
          expect.objectContaining({ index: 0, word: 'bat' }),
          expect.objectContaining({ index: 1, word: 'bad' })
        ])
      })
    );
  });
});