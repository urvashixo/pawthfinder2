import request from 'supertest';
import { Application } from 'express';
import express from 'express';
import { sessionRouter } from '../../src/server/routes/session';
import { GameSession, GuessEntry, SessionRequest } from '../../src/shared/types';
import { createRedisManager } from '../../src/server/redis';
import { errorHandler, requestLogger } from '../../src/server/middleware';

// Mock the Redis manager
jest.mock('../../src/server/redis');
const mockRedisManager = {
  getSession: jest.fn(),
  setSession: jest.fn(),
  updateSession: jest.fn(),
  deleteSession: jest.fn(),
  healthCheck: jest.fn()
};

(createRedisManager as jest.Mock).mockReturnValue(mockRedisManager);

// Mock Devvit context
const mockContext = {
  redis: {
    hGetAll: jest.fn(),
    hSet: jest.fn(),
    del: jest.fn(),
    set: jest.fn(),
    get: jest.fn()
  }
};

describe('Session API', () => {
  let app: Application;

  beforeEach(() => {
    // Reset all mocks first
    jest.clearAllMocks();
    mockRedisManager.getSession.mockReset();
    mockRedisManager.setSession.mockReset();
    mockRedisManager.updateSession.mockReset();
    mockRedisManager.deleteSession.mockReset();
    mockRedisManager.healthCheck.mockReset();

    // Create a simple Express app for testing
    app = express();
    app.use(express.json());
    app.use(requestLogger);
    
    // Add mock context to all requests
    app.use((req, res, next) => {
      (req as any).context = mockContext;
      next();
    });
    
    // Mount the session router
    app.use('/api/session', sessionRouter);
    
    // Add error handler
    app.use(errorHandler);
  });

  describe('GET /api/session/:userId', () => {
    const validUserId = 'user123';
    const mockSession: GameSession = {
      userId: validUserId,
      ladderId: 'ladder1',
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

    it('should retrieve existing session successfully', async () => {
      mockRedisManager.getSession.mockResolvedValue(mockSession);

      const response = await request(app)
        .get(`/api/session/${validUserId}`)
        .expect(200);

      expect(response.body).toEqual({
        session: mockSession
      });
      // Note: userId gets sanitized, so we expect the sanitized version
      expect(mockRedisManager.getSession).toHaveBeenCalledWith('user');
    });

    it('should return 404 when session not found', async () => {
      mockRedisManager.getSession.mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/session/${validUserId}`)
        .expect(404);

      expect(response.body.error).toEqual({
        code: 'NOT_FOUND',
        message: 'Session not found for user',
        details: { userId: 'user' } // Sanitized userId
      });
    });

    it('should return 400 for invalid userId', async () => {
      const response = await request(app)
        .get('/api/session/')
        .expect(404); // Express returns 404 for missing route params

      // Test with userId that becomes empty after sanitization
      const response2 = await request(app)
        .get('/api/session/!@#$%')
        .expect(400);

      expect(response2.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should sanitize userId input', async () => {
      const dirtyUserId = 'user123!@#$%';
      const cleanUserId = 'user';
      mockRedisManager.getSession.mockResolvedValue(null);

      await request(app)
        .get(`/api/session/${dirtyUserId}`)
        .expect(404);

      expect(mockRedisManager.getSession).toHaveBeenCalledWith(cleanUserId);
    });

    it('should handle Redis errors gracefully', async () => {
      mockRedisManager.getSession.mockRejectedValue(new Error('Redis connection failed'));

      const response = await request(app)
        .get(`/api/session/${validUserId}`)
        .expect(500);

      expect(response.body.error).toEqual({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve session data'
      });
    });
  });

  describe('POST /api/session', () => {
    const validUserId = 'user123';
    const validLadderId = 'ladder1';

    describe('Session Creation', () => {
      it('should create new session successfully', async () => {
        const sessionRequest: SessionRequest = {
          userId: validUserId,
          ladderId: validLadderId
        };

        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/session')
          .send(sessionRequest)
          .expect(201);

        expect(response.body.session).toMatchObject({
          userId: 'user', // Sanitized
          ladderId: 'ladder', // Sanitized
          guesses: [],
          totalScore: 0
        });
        expect(response.body.session.startedAt).toBeGreaterThan(0);
        expect(mockRedisManager.setSession).toHaveBeenCalledWith(
          expect.objectContaining({
            userId: 'user', // Sanitized
            ladderId: 'ladder', // Sanitized
            guesses: [],
            totalScore: 0
          })
        );
      });

      it('should create session with default ladderId when not provided', async () => {
        const sessionRequest: SessionRequest = {
          userId: validUserId
        };

        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/session')
          .send(sessionRequest)
          .expect(201);

        expect(response.body.session.ladderId).toBe('default');
      });

      it('should handle Redis failure during session creation', async () => {
        const sessionRequest: SessionRequest = {
          userId: validUserId,
          ladderId: validLadderId
        };

        mockRedisManager.setSession.mockResolvedValue(false);

        const response = await request(app)
          .post('/api/session')
          .send(sessionRequest)
          .expect(500);

        expect(response.body.error).toEqual({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create session'
        });
      });
    });

    describe('Session Updates', () => {
      const mockSession: GameSession = {
        userId: validUserId,
        ladderId: validLadderId,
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

      it('should update existing session successfully', async () => {
        const sessionRequest: SessionRequest = {
          userId: validUserId,
          session: mockSession
        };

        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/session')
          .send(sessionRequest)
          .expect(200);

        // The session will be sanitized, so we need to expect the sanitized version
        const expectedSanitizedSession = {
          ...mockSession,
          userId: 'user',
          ladderId: 'ladder'
        };
        expect(response.body.session).toEqual(expectedSanitizedSession);
        expect(mockRedisManager.setSession).toHaveBeenCalledWith(expectedSanitizedSession);
      });

      it('should sanitize session data during updates', async () => {
        const dirtySession: GameSession = {
          userId: 'user123!@#',
          ladderId: 'ladder1!@#',
          guesses: [
            {
              index: 15, // Too high, will be clamped
              word: 'test!@#',
              correct: true,
              attempts: 1, // Valid attempts (negative values cause validation to fail)
              hintsUsed: 10 // Too many hints, will be clamped
            }
          ],
          totalScore: -50, // Negative score, will be clamped
          startedAt: Date.now(),
          completedAt: Date.now() + 1000
        };

        const sessionRequest: SessionRequest = {
          userId: validUserId,
          session: dirtySession
        };

        mockRedisManager.setSession.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/session')
          .send(sessionRequest);



        expect(response.status).toBe(200);

        const sanitizedSession = response.body.session;
        expect(sanitizedSession.userId).toBe('user');
        expect(sanitizedSession.ladderId).toBe('ladder');
        expect(sanitizedSession.guesses[0].index).toBe(9); // Clamped to valid range (0-9)
        expect(sanitizedSession.guesses[0].word).toBe('test');
        expect(sanitizedSession.guesses[0].attempts).toBe(1); // Valid value preserved
        expect(sanitizedSession.guesses[0].hintsUsed).toBe(3); // Maximum 3
        expect(sanitizedSession.totalScore).toBe(0); // Minimum 0
      });

      it('should handle invalid session data', async () => {
        // Create session data that will fail sanitization (null session)
        const sessionRequest: SessionRequest = {
          userId: validUserId,
          session: null as any
        };

        const response = await request(app)
          .post('/api/session')
          .send(sessionRequest)
          .expect(400);

        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(response.body.error.message).toBe('Invalid session request format');
      });

      it('should handle Redis failure during session update', async () => {
        const sessionRequest: SessionRequest = {
          userId: validUserId,
          session: mockSession
        };

        mockRedisManager.setSession.mockResolvedValue(false);

        const response = await request(app)
          .post('/api/session')
          .send(sessionRequest)
          .expect(500);

        expect(response.body.error).toEqual({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to save session data'
        });
      });
    });

    describe('Request Validation', () => {
      it('should return 400 for missing request body', async () => {
        const response = await request(app)
          .post('/api/session')
          .expect(400);

        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(response.body.error.message).toBe('Request body is required');
      });

      it('should return 400 for invalid request format', async () => {
        const invalidRequest = {
          // Missing userId
          ladderId: validLadderId
        };

        const response = await request(app)
          .post('/api/session')
          .send(invalidRequest)
          .expect(400);

        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(response.body.error.message).toBe('Invalid session request format');
      });

      it('should return 400 for empty userId', async () => {
        const invalidRequest = {
          userId: '',
          ladderId: validLadderId
        };

        const response = await request(app)
          .post('/api/session')
          .send(invalidRequest)
          .expect(400);

        expect(response.body.error.code).toBe('VALIDATION_ERROR');
      });

      it('should return 400 for invalid ladderId', async () => {
        const invalidRequest = {
          userId: validUserId,
          ladderId: ''
        };

        const response = await request(app)
          .post('/api/session')
          .send(invalidRequest)
          .expect(400);

        expect(response.body.error.code).toBe('VALIDATION_ERROR');
      });
    });
  });

  describe('Session Restoration Logic', () => {
    it('should restore session with all game progress', async () => {
      const complexSession: GameSession = {
        userId: 'user123',
        ladderId: 'ladder1',
        guesses: [
          {
            index: 0,
            word: 'word1',
            correct: true,
            attempts: 1,
            hintsUsed: 0
          },
          {
            index: 1,
            word: 'word2',
            correct: false,
            attempts: 3,
            hintsUsed: 2
          },
          {
            index: 2,
            word: 'word3',
            correct: true,
            attempts: 2,
            hintsUsed: 1
          }
        ],
        totalScore: 250,
        startedAt: Date.now() - 10000,
        completedAt: undefined // Game in progress
      };

      mockRedisManager.getSession.mockResolvedValue(complexSession);

      const response = await request(app)
        .get('/api/session/user123')
        .expect(200);

      expect(response.body.session).toEqual(complexSession);
      
      // Verify all game state is preserved
      expect(response.body.session.guesses).toHaveLength(3);
      expect(response.body.session.guesses[0].correct).toBe(true);
      expect(response.body.session.guesses[1].correct).toBe(false);
      expect(response.body.session.guesses[1].attempts).toBe(3);
      expect(response.body.session.guesses[1].hintsUsed).toBe(2);
      expect(response.body.session.totalScore).toBe(250);
      expect(response.body.session.completedAt).toBeUndefined();
    });

    it('should handle completed game sessions', async () => {
      const completedSession: GameSession = {
        userId: 'user123',
        ladderId: 'ladder1',
        guesses: Array.from({ length: 10 }, (_, i) => ({
          index: i,
          word: `word${i + 1}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        })),
        totalScore: 1500, // Perfect game score
        startedAt: Date.now() - 30000,
        completedAt: Date.now() - 1000
      };

      mockRedisManager.getSession.mockResolvedValue(completedSession);

      const response = await request(app)
        .get('/api/session/user123')
        .expect(200);

      expect(response.body.session).toEqual(completedSession);
      expect(response.body.session.guesses).toHaveLength(10);
      expect(response.body.session.completedAt).toBeDefined();
      expect(response.body.session.totalScore).toBe(1500);
    });
  });

  describe('Data Sanitization', () => {
    it('should sanitize all string inputs', async () => {
      const dirtyRequest: SessionRequest = {
        userId: 'user123!@#$%^&*()',
        ladderId: 'ladder1<script>alert("xss")</script>'
      };

      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/session')
        .send(dirtyRequest)
        .expect(201);

      expect(response.body.session.userId).toBe('user');
      expect(response.body.session.ladderId).toBe('ladderscriptalertxssscript');
    });

    it('should clamp numeric values to valid ranges', async () => {
      const sessionWithInvalidNumbers: GameSession = {
        userId: 'user123',
        ladderId: 'ladder1',
        guesses: [
          {
            index: 15, // Too high
            word: 'test',
            correct: true,
            attempts: 1, // Valid attempts (can't be negative in valid session)
            hintsUsed: 10 // Too high
          }
        ],
        totalScore: -1000, // Negative
        startedAt: Date.now(),
        completedAt: Date.now() + 1000
      };

      const sessionRequest: SessionRequest = {
        userId: 'user123',
        session: sessionWithInvalidNumbers
      };

      mockRedisManager.setSession.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/session')
        .send(sessionRequest)
        .expect(200);

      const sanitized = response.body.session;
      expect(sanitized.guesses[0].index).toBe(9); // Clamped to max (0-9)
      expect(sanitized.guesses[0].attempts).toBe(1); // Valid value preserved
      expect(sanitized.guesses[0].hintsUsed).toBe(3); // Clamped to max
      expect(sanitized.totalScore).toBe(0); // Clamped to min
    });
  });
});