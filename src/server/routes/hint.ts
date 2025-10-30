import { Router, Request, Response } from 'express';
import { asyncHandler, validateRequest } from '../middleware';
import { createRedisManager } from '../redis';
import { getMockLadder } from '../data/mockLadders';
import { supabaseService } from '../data/supabaseService';
import { 
  HintRequest, 
  HintResponse, 
  ErrorResponse, 
  HintType,
  GameSession
} from '../../shared/types';
import { trackHintUsage, SCORING_CONSTANTS } from '../../shared/scoring';
import { Devvit } from '@devvit/public-api';

export const hintRouter = Router();



// In-memory session store for development mode
const devSessions = new Map<string, any>();

/**
 * Generate hint content based on hint level and word
 */
async function generateHint(hintLevel: number, word: string, ladder: any): Promise<{ type: HintType; text: string }> {
  // Try to get hints from Supabase first
  const supabaseHints = await supabaseService.getHints(word);
  
  switch (hintLevel) {
    case 1:
      if (supabaseHints.hint1) {
        return {
          type: HintType.FIRST_LETTER,
          text: supabaseHints.hint1
        };
      }
      // Fallback to first letter
      return {
        type: HintType.FIRST_LETTER,
        text: `Starts with "${word.charAt(0).toUpperCase()}"`
      };
    case 2:
      if (supabaseHints.hint2) {
        return {
          type: HintType.LENGTH,
          text: supabaseHints.hint2
        };
      }
      // Fallback to word length
      return {
        type: HintType.LENGTH,
        text: `${word.length} letters`
      };
    case 3:
      if (supabaseHints.hint3) {
        return {
          type: HintType.DEFINITION,
          text: supabaseHints.hint3
        };
      }
      // Fallback to synonyms or basic definition
      const synonyms = await supabaseService.getSynonyms(word);
      if (synonyms.length > 0) {
        return {
          type: HintType.DEFINITION,
          text: `Similar to: ${synonyms.slice(0, 2).join(', ')}`
        };
      }
      return {
        type: HintType.DEFINITION,
        text: `The word is: ${word.toUpperCase()}`
      };
    default:
      throw new Error(`Invalid hint level: ${hintLevel}`);
  }
}

/**
 * Determine the next available hint level for a word position
 */
function getNextHintLevel(session: GameSession, wordIndex: number): number {
  const guessEntry = session.guesses.find(g => g.index === wordIndex);
  const hintsUsed = guessEntry ? guessEntry.hintsUsed : 0;
  
  // Return the next hint level (1-based)
  return Math.min(hintsUsed + 1, 3);
}

// POST /api/hint - Request hint
hintRouter.post('/',
  validateRequest({ body: true }),
  asyncHandler(async (req: Request, res: Response) => {
    try {
      // Basic request structure validation
      if (!req.body || typeof req.body !== 'object') {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid request body'
          }
        };
        return res.status(400).json(errorResponse);
      }

      const { userId, ladderId, index, hintLevel } = req.body;

      // Validate individual fields with specific error messages
      if (!userId || typeof userId !== 'string' || userId.length === 0) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid or missing userId'
          }
        };
        return res.status(400).json(errorResponse);
      }

      if (!ladderId || typeof ladderId !== 'string' || ladderId.length === 0) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid or missing ladderId'
          }
        };
        return res.status(400).json(errorResponse);
      }

      if (typeof index !== 'number') {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid or missing index'
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Validate index range (we'll check against actual ladder length later)
      if (index < 0) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_INDEX',
            message: 'Index cannot be negative'
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Get Devvit context
      const context = (req as any).context as Devvit.Context;
      
      // Development mode: continue without context
      if (!context) {
        console.log('Running in development mode - no Redis operations');
      }

      // Get ladder data - try Supabase first, fallback to mock
      let ladder = await supabaseService.getLadderById(ladderId);
      if (!ladder) {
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

      // Validate index against ladder length
      if (index >= ladder.words.length) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_INDEX',
            message: `Word index must be between 0 and ${ladder.words.length - 1}`
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Get or create session
      let session: any = null;

      // Development mode: use in-memory store if no context
      if (!context) {
        session = devSessions.get(userId);
        
        if (!session) {
          // Create new session
          session = {
            userId,
            ladderId,
            guesses: [],
            totalScore: 0,
            startedAt: Date.now()
          };
          devSessions.set(userId, session);
        }
      } else {
        // Production mode: use Redis
        const redisManager = createRedisManager(context);
        session = await redisManager.getSession(userId);
        
        if (!session) {
          // Create new session
          session = {
            userId,
            ladderId,
            guesses: [],
            totalScore: 0,
            startedAt: Date.now()
          };
        }
      }

      // Validate session ladder matches request
      if (session.ladderId !== ladderId) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'LADDER_MISMATCH',
            message: 'Session ladder does not match request ladder'
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Check if word is already correctly guessed
      const existingGuess = session.guesses.find((g: any) => g.index === index);
      if (existingGuess && existingGuess.correct) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'WORD_ALREADY_SOLVED',
            message: 'Cannot request hint for already solved word'
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Check if maximum hints reached first
      const currentHintsUsed = existingGuess ? existingGuess.hintsUsed : 0;
      if (currentHintsUsed >= 3) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'MAX_HINTS_REACHED',
            message: 'Maximum hints (3) already used for this word'
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Determine the hint level to provide
      let actualHintLevel: number;
      if (hintLevel && typeof hintLevel === 'number' && hintLevel >= 1 && hintLevel <= 3) {
        // Use provided hint level if valid
        actualHintLevel = hintLevel;
        
        // Check if this hint level is available (not already used)
        if (hintLevel <= currentHintsUsed) {
          const errorResponse: ErrorResponse = {
            error: {
              code: 'HINT_ALREADY_USED',
              message: `Hint level ${hintLevel} already used for this word`
            }
          };
          return res.status(400).json(errorResponse);
        }
      } else {
        // Auto-determine next available hint level
        actualHintLevel = getNextHintLevel(session, index);
      }

      // Get the word for which we need a hint
      const targetWord = ladder.words[index];
      if (!targetWord) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_INDEX',
            message: 'No word found at the specified index'
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Generate hint content
      const hint = await generateHint(actualHintLevel, targetWord, ladder);

      // Track hint usage in session
      session.guesses = trackHintUsage(session.guesses, index);

      // Save updated session
      let sessionSaved = false;

      // Development mode: use in-memory store if no context
      if (!context) {
        devSessions.set(userId, session);
        sessionSaved = true;
      } else {
        // Production mode: use Redis
        const redisManager = createRedisManager(context);
        sessionSaved = await redisManager.setSession(session);
      }

      if (!sessionSaved) {
        console.error('Failed to save session after hint usage');
        // Continue anyway, don't fail the request
      }

      // Prepare response
      const response: HintResponse = {
        level: actualHintLevel,
        type: hint.type,
        text: hint.text,
        pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
      };

      res.json(response);

    } catch (error) {
      console.error('Error in hint endpoint:', error);
      
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to process hint request',
          details: process.env.NODE_ENV === 'development' ? error : undefined
        }
      };
      
      res.status(500).json(errorResponse);
    }
  })
);