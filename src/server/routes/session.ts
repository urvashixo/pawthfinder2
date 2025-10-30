import { Router, Request, Response } from 'express';
import { asyncHandler, validateRequest } from '../middleware';
import { createRedisManager } from '../redis';
import { GameSession, SessionRequest, SessionResponse, ApiError, LeaderboardEntry } from '../../shared/types';
import { isValidGameSession, isValidSessionRequest, sanitizeUserInput } from '../../shared/validation';
import { isGameCompleted, isPerfectGame, getGameStats } from '../../shared/scoring';
import { Devvit } from '@devvit/public-api';
import { getMockSession, setMockSession } from '../data/mockSessions';

export const sessionRouter = Router();



// In-memory session store for development mode
const devSessions = new Map<string, GameSession>();

// GET /api/session/:userId - Get player session
sessionRouter.get('/:userId', 
  validateRequest({ params: ['userId'] }),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = sanitizeUserInput(req.params.userId);
    
    if (!userId) {
      const error: ApiError = {
        code: 'VALIDATION_ERROR',
        message: 'Invalid userId provided',
        details: { userId: req.params.userId }
      };
      res.status(400).json({ error });
      return;
    }

    try {
      // Get Devvit context from request (this would be set by Devvit middleware)
      const context = (req as any).context as Devvit.Context;
      
      let session: GameSession | null = null;

      // Development mode: use mock data if no context
      if (!context) {
        console.log('Running in development mode - using mock session data');
        session = devSessions.get(userId) || getMockSession(userId);
      } else {
        // Production mode: use Redis
        const redisManager = createRedisManager(context);
        session = await redisManager.getSession(userId);
      }

      if (!session) {
        const error: ApiError = {
          code: 'NOT_FOUND',
          message: 'Session not found for user',
          details: { userId }
        };
        res.status(404).json({ error });
        return;
      }

      const response: SessionResponse = { session };
      res.json(response);
    } catch (error) {
      console.error('Error retrieving session:', error);
      const apiError: ApiError = {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve session data'
      };
      res.status(500).json({ error: apiError });
    }
  })
);

// POST /api/session - Save player session
sessionRouter.post('/',
  validateRequest({ body: true }),
  asyncHandler(async (req: Request, res: Response) => {
    const sessionData = req.body;

    // Validate session request format
    if (!isValidSessionRequest(sessionData)) {
      const error: ApiError = {
        code: 'VALIDATION_ERROR',
        message: 'Invalid session request format',
        details: { received: sessionData }
      };
      res.status(400).json({ error });
      return;
    }

    // If this is a session creation request (only userId provided)
    if (!sessionData.session) {
      try {
        const userId = sanitizeUserInput(sessionData.userId);
        const ladderId = sessionData.ladderId ? sanitizeUserInput(sessionData.ladderId) : 'default';

        // Create new session
        const newSession: GameSession = {
          userId,
          ladderId,
          guesses: [],
          totalScore: 0,
          startedAt: Date.now()
        };

        // Get Devvit context from request
        const context = (req as any).context as Devvit.Context;
        
        let success = false;

        // Development mode: use in-memory store if no context
        if (!context) {
          console.log('Running in development mode - using in-memory session store');
          devSessions.set(userId, newSession);
          success = true;
        } else {
          // Production mode: use Redis
          const redisManager = createRedisManager(context);
          success = await redisManager.setSession(newSession);
        }

        if (!success) {
          const error: ApiError = {
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to create session'
          };
          res.status(500).json({ error });
          return;
        }

        const response: SessionResponse = { session: newSession };
        res.status(201).json(response);
        return;
      } catch (error) {
        console.error('Error creating session:', error);
        const apiError: ApiError = {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create session'
        };
        res.status(500).json({ error: apiError });
        return;
      }
    }

    try {
      // Sanitize session data first
      let sanitizedSession: GameSession;
      try {
        sanitizedSession = sanitizeSessionData(sessionData.session);
      } catch (sanitizeError) {
        const error: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid session data format',
          details: { session: sessionData.session }
        };
        res.status(400).json({ error });
        return;
      }
      
      // Then validate the sanitized data
      if (!isValidGameSession(sanitizedSession)) {
        const error: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid session data format',
          details: { session: sessionData.session }
        };
        res.status(400).json({ error });
        return;
      }

      // Get Devvit context from request
      const context = (req as any).context as Devvit.Context;
      
      let success = false;

      // Development mode: use in-memory store if no context
      if (!context) {
        console.log('Running in development mode - using in-memory session store');
        devSessions.set(sanitizedSession.userId, sanitizedSession);
        success = true;
      } else {
        // Production mode: use Redis
        const redisManager = createRedisManager(context);
        success = await redisManager.setSession(sanitizedSession);

        // Check if game is completed and submit to leaderboard
        if (sanitizedSession.completedAt && isGameCompleted(sanitizedSession.guesses)) {
          try {
            const gameStats = getGameStats(sanitizedSession.guesses, 0); // Assuming incorrect guesses are tracked elsewhere
            
            const leaderboardEntry: LeaderboardEntry = {
              userId: sanitizedSession.userId,
              score: gameStats.totalScore,
              completedAt: sanitizedSession.completedAt,
              perfectGame: gameStats.isPerfect,
              hintsUsed: gameStats.totalHintsUsed,
              totalAttempts: gameStats.totalAttempts
            };

            await redisManager.addScore(leaderboardEntry);
          } catch (leaderboardError) {
            // Log error but don't fail the session save
            console.error('Failed to submit score to leaderboard:', leaderboardError);
          }
        }
      }

      if (!success) {
        const error: ApiError = {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to save session data'
        };
        res.status(500).json({ error });
        return;
      }

      const response: SessionResponse = { session: sanitizedSession };
      res.json(response);
    } catch (error) {
      console.error('Error saving session:', error);
      const apiError: ApiError = {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to save session data'
      };
      res.status(500).json({ error: apiError });
    }
  })
);

/**
 * Sanitize session data to ensure data integrity
 */
function sanitizeSessionData(session: any): GameSession {
  // Handle case where session might not be a proper object
  if (!session || typeof session !== 'object') {
    throw new Error('Invalid session data');
  }

  return {
    userId: sanitizeUserInput(session.userId || ''),
    ladderId: sanitizeUserInput(session.ladderId || ''),
    guesses: Array.isArray(session.guesses) ? session.guesses.map((guess: any) => ({
      index: Math.max(0, Math.min(9, Math.floor(Number(guess.index) || 0))), // Ensure index is 0-9
      word: sanitizeUserInput(guess.word || ''),
      correct: Boolean(guess.correct),
      attempts: Math.max(1, Math.floor(Number(guess.attempts) || 1)), // Ensure at least 1 attempt
      hintsUsed: Math.max(0, Math.min(3, Math.floor(Number(guess.hintsUsed) || 0))) // Ensure 0-3 hints
    })) : [],
    totalScore: Math.max(0, Math.floor(Number(session.totalScore) || 0)), // Ensure non-negative score
    startedAt: Math.floor(Number(session.startedAt) || Date.now()),
    completedAt: session.completedAt ? Math.floor(Number(session.completedAt)) : undefined
  };
}