import request from 'supertest';
import express from 'express';
import { hintRouter } from '../../src/server/routes/hint';
import { createRedisManager } from '../../src/server/redis';
import { getMockLadder } from '../../src/server/data/mockLadders';
import { HintType, GameSession } from '../../src/shared/types';
import { SCORING_CONSTANTS } from '../../src/shared/scoring';

// Mock dependencies
jest.mock('../../src/server/redis');
jest.mock('../../src/server/data/mockLadders');

const mockCreateRedisManager = createRedisManager as jest.MockedFunction<typeof createRedisManager>;
const mockGetMockLadder = getMockLadder as jest.MockedFunction<typeof getMockLadder>;

describe('Hint API', () => {
  let app: express.Application;
  let mockRedisManager: any;

  const mockLadder = {
    id: 'test-ladder',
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

  const mockContext = {
    redis: {},
    userId: 'test-user'
  };

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Create mock Redis manager
    mockRedisManager = {
      getSession: jest.fn(),
      setSession: jest.fn()
    };

    mockCreateRedisManager.mockReturnValue(mockRedisManager);
    mockGetMockLadder.mockReturnValue(mockLadder);

    // Create minimal Express app for testing
    app = express();
    app.use(express.json());
    
    // Add context middleware
    app.use((req: any, res: any, next: any) => {
      req.context = mockContext;
      next();
    });
    
    // Mount the hint router
    app.use('/api/hint', hintRouter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/hint', () => {
    const validHintRequest = {
      userId: 'test-user',
      ladderId: 'test-ladder',
      index: 0,
      hintLevel: 1
    };

    describe('Request Validation', () => {
      it('should return 400 for missing request body', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send();

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(response.body.error.message).toBe('Request body is required');
      });

      it('should return 400 for missing userId', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            ladderId: 'test-ladder',
            index: 0,
            hintLevel: 1
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('INVALID_REQUEST');
        expect(response.body.error.message).toBe('Invalid or missing userId');
      });

      it('should return 400 for missing ladderId', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            userId: 'test-user',
            index: 0,
            hintLevel: 1
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('INVALID_REQUEST');
        expect(response.body.error.message).toBe('Invalid or missing ladderId');
      });

      it('should return 400 for missing index', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            userId: 'test-user',
            ladderId: 'test-ladder',
            hintLevel: 1
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('INVALID_REQUEST');
        expect(response.body.error.message).toBe('Invalid or missing index');
      });

      it('should return 400 for negative index', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            index: -1
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('INVALID_INDEX');
        expect(response.body.error.message).toBe('Index cannot be negative');
      });

      it('should return 400 for index out of range', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            index: 10 // ladder has 10 words (0-9)
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('INVALID_INDEX');
        expect(response.body.error.message).toBe('Word index must be between 0 and 9');
      });
    });

    describe('Ladder Validation', () => {
      it('should return 404 for non-existent ladder', async () => {
        mockGetMockLadder.mockReturnValue(null);

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(404);
        expect(response.body.error.code).toBe('LADDER_NOT_FOUND');
        expect(response.body.error.message).toBe("Ladder with ID 'test-ladder' not found");
      });
    });

    describe('Session Management', () => {
      it('should create new session if none exists', async () => {
        mockRedisManager.getSession.mockResolvedValue(null);
        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(200);
        expect(mockRedisManager.setSession).toHaveBeenCalledWith(
          expect.objectContaining({
            userId: 'test-user',
            ladderId: 'test-ladder',
            guesses: expect.arrayContaining([
              expect.objectContaining({
                index: 0,
                hintsUsed: 1
              })
            ])
          })
        );
      });

      it('should return 400 for ladder mismatch', async () => {
        const existingSession: GameSession = {
          userId: 'test-user',
          ladderId: 'different-ladder',
          guesses: [],
          totalScore: 0,
          startedAt: Date.now()
        };

        mockRedisManager.getSession.mockResolvedValue(existingSession);

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('LADDER_MISMATCH');
        expect(response.body.error.message).toBe('Session ladder does not match request ladder');
      });

      it('should return 400 for already solved word', async () => {
        const existingSession: GameSession = {
          userId: 'test-user',
          ladderId: 'test-ladder',
          guesses: [{
            index: 0,
            word: 'BAT',
            correct: true,
            attempts: 1,
            hintsUsed: 0
          }],
          totalScore: 100,
          startedAt: Date.now()
        };

        mockRedisManager.getSession.mockResolvedValue(existingSession);

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('WORD_ALREADY_SOLVED');
        expect(response.body.error.message).toBe('Cannot request hint for already solved word');
      });
    });

    describe('Hint Level Management', () => {
      it('should return 400 for already used hint level', async () => {
        const existingSession: GameSession = {
          userId: 'test-user',
          ladderId: 'test-ladder',
          guesses: [{
            index: 0,
            word: '',
            correct: false,
            attempts: 0,
            hintsUsed: 1
          }],
          totalScore: 0,
          startedAt: Date.now()
        };

        mockRedisManager.getSession.mockResolvedValue(existingSession);

        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            hintLevel: 1 // Already used
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('HINT_ALREADY_USED');
        expect(response.body.error.message).toBe('Hint level 1 already used for this word');
      });

      it('should return 400 when maximum hints reached', async () => {
        const existingSession: GameSession = {
          userId: 'test-user',
          ladderId: 'test-ladder',
          guesses: [{
            index: 0,
            word: '',
            correct: false,
            attempts: 0,
            hintsUsed: 3
          }],
          totalScore: 0,
          startedAt: Date.now()
        };

        mockRedisManager.getSession.mockResolvedValue(existingSession);

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('MAX_HINTS_REACHED');
        expect(response.body.error.message).toBe('Maximum hints (3) already used for this word');
      });

      it('should auto-determine next hint level when not specified', async () => {
        const existingSession: GameSession = {
          userId: 'test-user',
          ladderId: 'test-ladder',
          guesses: [{
            index: 0,
            word: '',
            correct: false,
            attempts: 0,
            hintsUsed: 1
          }],
          totalScore: 0,
          startedAt: Date.now()
        };

        mockRedisManager.getSession.mockResolvedValue(existingSession);
        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/hint')
          .send({
            userId: 'test-user',
            ladderId: 'test-ladder',
            index: 0
            // No hintLevel specified
          });

        expect(response.status).toBe(200);
        expect(response.body.level).toBe(2); // Next available level
        expect(response.body.type).toBe(HintType.LENGTH);
        expect(response.body.text).toBe('3 letters');
      });
    });

    describe('Hint Generation', () => {
      beforeEach(() => {
        mockRedisManager.getSession.mockResolvedValue(null);
        mockRedisManager.setSession.mockResolvedValue(true);
      });

      it('should generate first letter hint for level 1', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            hintLevel: 1
          });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          level: 1,
          type: HintType.FIRST_LETTER,
          text: 'B',
          pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
        });
      });

      it('should generate length hint for level 2', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            hintLevel: 2
          });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          level: 2,
          type: HintType.LENGTH,
          text: '3 letters',
          pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
        });
      });

      it('should generate definition hint for level 3', async () => {
        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            hintLevel: 3
          });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          level: 3,
          type: HintType.DEFINITION,
          text: 'Flying mammal',
          pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
        });
      });

      it('should generate hints for different word positions', async () => {
        // Test hint for word at index 2 (BED)
        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            index: 2,
            hintLevel: 3
          });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          level: 3,
          type: HintType.DEFINITION,
          text: 'Place to sleep',
          pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
        });
      });
    });

    describe('Session Updates', () => {
      it('should track hint usage in session', async () => {
        mockRedisManager.getSession.mockResolvedValue(null);
        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(200);
        expect(mockRedisManager.setSession).toHaveBeenCalledWith(
          expect.objectContaining({
            guesses: expect.arrayContaining([
              expect.objectContaining({
                index: 0,
                hintsUsed: 1,
                attempts: 0,
                correct: false
              })
            ])
          })
        );
      });

      it('should increment hint usage for existing guess entry', async () => {
        const existingSession: GameSession = {
          userId: 'test-user',
          ladderId: 'test-ladder',
          guesses: [{
            index: 0,
            word: '',
            correct: false,
            attempts: 2,
            hintsUsed: 1
          }],
          totalScore: 0,
          startedAt: Date.now()
        };

        mockRedisManager.getSession.mockResolvedValue(existingSession);
        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/hint')
          .send({
            ...validHintRequest,
            hintLevel: 2
          });

        expect(response.status).toBe(200);
        expect(mockRedisManager.setSession).toHaveBeenCalledWith(
          expect.objectContaining({
            guesses: expect.arrayContaining([
              expect.objectContaining({
                index: 0,
                hintsUsed: 2,
                attempts: 2
              })
            ])
          })
        );
      });

      it('should continue if session save fails', async () => {
        mockRedisManager.getSession.mockResolvedValue(null);
        mockRedisManager.setSession.mockResolvedValue(false);

        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(200);
        expect(consoleSpy).toHaveBeenCalledWith('Failed to save session after hint usage');

        consoleSpy.mockRestore();
      });
    });

    describe('Error Handling', () => {
      it('should handle Redis errors gracefully', async () => {
        mockRedisManager.getSession.mockRejectedValue(new Error('Redis connection failed'));

        const response = await request(app)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(500);
        expect(response.body.error.code).toBe('INTERNAL_ERROR');
        expect(response.body.error.message).toBe('Failed to process hint request');
      });

      it('should handle missing Devvit context', async () => {
        // Create app without context middleware
        const appWithoutContext = express();
        appWithoutContext.use(express.json());
        appWithoutContext.use('/api/hint', hintRouter);

        const response = await request(appWithoutContext)
          .post('/api/hint')
          .send(validHintRequest);

        expect(response.status).toBe(500);
        expect(response.body.error.code).toBe('CONTEXT_MISSING');
        expect(response.body.error.message).toBe('Devvit context not available');
      });
    });
  });
});