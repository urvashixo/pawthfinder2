import { Router, Request, Response } from 'express';
import { asyncHandler, validateRequest } from '../middleware';
import { createRedisManager } from '../redis';
import { LeaderboardResponse, ApiError, LeaderboardEntry } from '../../shared/types';
import { sanitizeUserInput } from '../../shared/validation';
import { Devvit } from '@devvit/public-api';
import { getTopScores, getPlayerRank, addScore, getUserScore } from '../data/mockLeaderboard';

export const leaderboardRouter = Router();



// In-memory leaderboard store for development mode
const devLeaderboard: LeaderboardEntry[] = [];

// GET /api/leaderboard - Get leaderboard rankings
leaderboardRouter.get('/',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      // Parse query parameters
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10));
      const userId = req.query.userId ? sanitizeUserInput(req.query.userId as string) : undefined;

      // Get Devvit context from request
      const context = (req as any).context as Devvit.Context;
      
      let entries: LeaderboardEntry[] = [];
      let currentPlayerRank: number | undefined;

      // Development mode: use mock data if no context
      if (!context) {
        console.log('Running in development mode - using mock leaderboard data');
        entries = getTopScores(limit);
        
        // Get current player rank if userId provided
        if (userId) {
          currentPlayerRank = getPlayerRank(userId) || undefined;
        }
      } else {
        // Production mode: use Redis
        const redisManager = createRedisManager(context);
        
        // Get top scores from leaderboard
        entries = await redisManager.getTopScores(limit);
        
        // Get current player rank if userId provided
        if (userId) {
          currentPlayerRank = await redisManager.getPlayerRank(userId) || undefined;
        }
      }

      const response: LeaderboardResponse = {
        entries,
        currentPlayerRank
      };

      res.json(response);
    } catch (error) {
      console.error('Error retrieving leaderboard:', error);
      const apiError: ApiError = {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve leaderboard data'
      };
      res.status(500).json({ error: apiError });
    }
  })
);

// POST /api/leaderboard - Submit score to leaderboard (when game is completed)
leaderboardRouter.post('/',
  validateRequest({ body: true }),
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const entryData = req.body;

      // Validate required fields
      if (!entryData.userId || typeof entryData.score !== 'number' || !entryData.completedAt) {
        const error: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Missing required fields: userId, score, completedAt',
          details: { received: entryData }
        };
        res.status(400).json({ error });
        return;
      }

      // Sanitize and validate entry data
      const entry: LeaderboardEntry = {
        userId: sanitizeUserInput(entryData.userId),
        score: Math.max(0, Math.floor(Number(entryData.score))), // Ensure non-negative integer
        completedAt: Math.floor(Number(entryData.completedAt)),
        perfectGame: Boolean(entryData.perfectGame),
        hintsUsed: Math.max(0, Math.floor(Number(entryData.hintsUsed) || 0)),
        totalAttempts: Math.max(1, Math.floor(Number(entryData.totalAttempts) || 1))
      };

      // Additional validation
      if (!entry.userId || entry.completedAt <= 0) {
        const error: ApiError = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid entry data',
          details: { entry }
        };
        res.status(400).json({ error });
        return;
      }

      // Get Devvit context from request
      const context = (req as any).context as Devvit.Context;
      
      let success = false;
      let playerRank: number | null = null;

      // Development mode: use mock data if no context
      if (!context) {
        console.log('Running in development mode - using mock leaderboard data');
        
        success = addScore(entry);
        
        if (success) {
          // Get updated rank for the player
          playerRank = getPlayerRank(entry.userId);
        }
      } else {
        // Production mode: use Redis
        const redisManager = createRedisManager(context);
        
        // Add score to leaderboard
        success = await redisManager.addScore(entry);

        if (success) {
          // Get updated rank for the player
          playerRank = await redisManager.getPlayerRank(entry.userId);
        }
      }

      if (!success) {
        const error: ApiError = {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add score to leaderboard'
        };
        res.status(500).json({ error });
        return;
      }

      res.status(201).json({
        success: true,
        rank: playerRank,
        entry
      });
    } catch (error) {
      console.error('Error adding score to leaderboard:', error);
      const apiError: ApiError = {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add score to leaderboard'
      };
      res.status(500).json({ error: apiError });
    }
  })
);

// GET /api/leaderboard/rank/:userId - Get specific player's rank
leaderboardRouter.get('/rank/:userId',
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
      // Get Devvit context from request
      const context = (req as any).context as Devvit.Context;
      
      let rank: number | null = null;

      // Development mode: use mock data if no context
      if (!context) {
        console.log('Running in development mode - using mock leaderboard data');
        rank = getPlayerRank(userId);
      } else {
        // Production mode: use Redis
        const redisManager = createRedisManager(context);
        rank = await redisManager.getPlayerRank(userId);
      }

      if (rank === null) {
        const error: ApiError = {
          code: 'NOT_FOUND',
          message: 'Player not found in leaderboard',
          details: { userId }
        };
        res.status(404).json({ error });
        return;
      }

      res.json({ userId, rank });
    } catch (error) {
      console.error('Error getting player rank:', error);
      const apiError: ApiError = {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve player rank'
      };
      res.status(500).json({ error: apiError });
    }
  })
);