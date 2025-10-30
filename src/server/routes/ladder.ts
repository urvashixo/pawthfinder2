import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware';
import { createRedisManager } from '../redis';
import { getCurrentMockLadder, getMockLadder, validateLadder, getAllMockLadders } from '../data/mockLadders';
import { supabaseService } from '../data/supabaseService';
import { LadderResponse, ErrorResponse } from '../../shared/types';
import { Devvit } from '@devvit/public-api';

export const ladderRouter = Router();



// GET /api/ladder - Get current word ladder
ladderRouter.get('/', asyncHandler(async (req: Request, res: Response) => {
  try {
    // Get ladder ID from query params, default to current ladder
    const ladderId = req.query.id as string;
    
    // Get Devvit context from request (will be set by middleware)
    const context = (req as any).context as Devvit.Context;
    
    let ladder;

    // Try Supabase first, fallback to mock data if needed
    if (ladderId) {
      // Try to get specific ladder from Supabase
      ladder = await supabaseService.getLadderById(ladderId);
      
      // Fallback to mock data if not found in Supabase
      if (!ladder) {
        console.log('Ladder not found in Supabase, falling back to mock data');
        ladder = getMockLadder(ladderId);
      }
      
      if (!ladder) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'LADDER_NOT_FOUND',
            message: `Ladder with ID '${ladderId}' not found`
          }
        };
        return res.status(404).json(errorResponse);
      }
    } else {
      // Get a random ladder from Supabase
      ladder = await supabaseService.getRandomLadder();
      
      // Fallback to random mock data if Supabase is empty or fails
      if (!ladder) {
        console.log('No ladders found in Supabase, falling back to random mock data');
        const allLadders = getAllMockLadders();
        const randomIndex = Math.floor(Math.random() * allLadders.length);
        ladder = allLadders[randomIndex];
      }
    }

    // Development mode: use mock data directly if no context and Supabase failed
    if (!context && !ladder) {
      console.log('Running in development mode - using mock data');
      
      if (ladderId) {
        ladder = getMockLadder(ladderId);
        
        if (!ladder) {
          const errorResponse: ErrorResponse = {
            error: {
              code: 'LADDER_NOT_FOUND',
              message: `Ladder with ID '${ladderId}' not found`
            }
          };
          return res.status(404).json(errorResponse);
        }
      } else {
        // Get random ladder from mock data
        const allLadders = getAllMockLadders();
        const randomIndex = Math.floor(Math.random() * allLadders.length);
        ladder = allLadders[randomIndex];
      }
    } else {
      // Production mode: use Redis caching
      const redisManager = createRedisManager(context);

      if (ladderId) {
        // Try to get specific ladder from cache first
        ladder = await redisManager.getCachedLadder(ladderId);
        
        if (!ladder) {
          // If not in cache, get from mock data
          ladder = getMockLadder(ladderId);
          
          if (!ladder) {
            const errorResponse: ErrorResponse = {
              error: {
                code: 'LADDER_NOT_FOUND',
                message: `Ladder with ID '${ladderId}' not found`
              }
            };
            return res.status(404).json(errorResponse);
          }

          // Cache the ladder for future requests
          await redisManager.cacheLadder(ladder);
        }
      } else {
        // Get random ladder (don't cache to ensure randomness each time)
        const allLadders = getAllMockLadders();
        const randomIndex = Math.floor(Math.random() * allLadders.length);
        ladder = allLadders[randomIndex];
      }
    }

    // Validate ladder structure
    if (!validateLadder(ladder)) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INVALID_LADDER',
          message: 'Ladder data is invalid or corrupted'
        }
      };
      return res.status(500).json(errorResponse);
    }

    // Return successful response
    const response: LadderResponse = {
      ladder
    };

    res.json(response);

  } catch (error) {
    console.error('Error in ladder endpoint:', error);
    
    const errorResponse: ErrorResponse = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve ladder data',
        details: process.env.NODE_ENV === 'development' ? error : undefined
      }
    };
    
    res.status(500).json(errorResponse);
  }
}));

// GET /api/ladder/:id - Get specific ladder by ID
ladderRouter.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  try {
    const ladderId = req.params.id;
    
    if (!ladderId) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'MISSING_LADDER_ID',
          message: 'Ladder ID is required'
        }
      };
      return res.status(400).json(errorResponse);
    }

    // Get Devvit context from request
    const context = (req as any).context as Devvit.Context;
    
    let ladder;

    // Try Supabase first
    ladder = await supabaseService.getLadderById(ladderId);
    
    // Development mode: fallback to mock data if no context or Supabase fails
    if (!ladder && !context) {
      console.log('Running in development mode - using mock data');
      
      ladder = getMockLadder(ladderId);
      
      if (!ladder) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'LADDER_NOT_FOUND',
            message: `Ladder with ID '${ladderId}' not found`
          }
        };
        return res.status(404).json(errorResponse);
      }
    } else if (!ladder) {
      // Production mode: still try mock data as fallback
      ladder = getMockLadder(ladderId);
      
      if (!ladder) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'LADDER_NOT_FOUND',
            message: `Ladder with ID '${ladderId}' not found`
          }
        };
        return res.status(404).json(errorResponse);
      }
    }
    
    if (context) {
      // Production mode: use Redis caching
      const redisManager = createRedisManager(context);
      
      // Try to get from cache first
      ladder = await redisManager.getCachedLadder(ladderId);
      
      if (!ladder) {
        // If not in cache, get from mock data
        ladder = getMockLadder(ladderId);
        
        if (!ladder) {
          const errorResponse: ErrorResponse = {
            error: {
              code: 'LADDER_NOT_FOUND',
              message: `Ladder with ID '${ladderId}' not found`
            }
          };
          return res.status(404).json(errorResponse);
        }

        // Cache the ladder for future requests
        await redisManager.cacheLadder(ladder);
      }
    }

    // Validate ladder structure
    if (!validateLadder(ladder)) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INVALID_LADDER',
          message: 'Ladder data is invalid or corrupted'
        }
      };
      return res.status(500).json(errorResponse);
    }

    // Return successful response
    const response: LadderResponse = {
      ladder
    };

    res.json(response);

  } catch (error) {
    console.error('Error in ladder by ID endpoint:', error);
    
    const errorResponse: ErrorResponse = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to retrieve ladder data',
        details: process.env.NODE_ENV === 'development' ? error : undefined
      }
    };
    
    res.status(500).json(errorResponse);
  }
}));