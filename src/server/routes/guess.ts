import { Router, Request, Response } from 'express';
import { asyncHandler, validateRequest } from '../middleware';
import { createRedisManager } from '../redis';
import { getMockLadder } from '../data/mockLadders';
import { supabaseService } from '../data/supabaseService';
import { 
  GuessRequest, 
  GuessResponse, 
  ErrorResponse, 
  GameSession,
  GuessEntry 
} from '../../shared/types';
import { 
  isValidGuessRequest, 
  normalizeWord, 
  isValidWord 
} from '../../shared/validation';
import { 
  trackAttempt, 
  calculateWordScore, 
  getCurrentScore 
} from '../../shared/scoring';
import { Devvit } from '@devvit/public-api';

export const guessRouter = Router();



// In-memory session store for development mode
const devSessions = new Map<string, any>();

/**
 * Calculate word similarity for closeness feedback
 * Simple implementation based on character overlap and position
 */
function calculateSimilarity(guess: string, target: string): number {
  if (guess === target) return 1.0;
  
  const normalizedGuess = normalizeWord(guess);
  const normalizedTarget = normalizeWord(target);
  
  if (normalizedGuess.length === 0 || normalizedTarget.length === 0) {
    return 0.0;
  }
  
  // Calculate character overlap
  const guessChars = normalizedGuess.split('');
  const targetChars = normalizedTarget.split('');
  
  let matches = 0;
  const usedIndices = new Set<number>();
  
  // Count exact position matches first
  for (let i = 0; i < Math.min(guessChars.length, targetChars.length); i++) {
    if (guessChars[i] === targetChars[i]) {
      matches += 2; // Weight exact position matches higher
      usedIndices.add(i);
    }
  }
  
  // Count character presence matches
  for (let i = 0; i < guessChars.length; i++) {
    if (usedIndices.has(i)) continue;
    
    for (let j = 0; j < targetChars.length; j++) {
      if (usedIndices.has(j)) continue;
      
      if (guessChars[i] === targetChars[j]) {
        matches += 1;
        usedIndices.add(j);
        break;
      }
    }
  }
  
  // Calculate similarity as ratio of matches to maximum possible matches
  const maxLength = Math.max(normalizedGuess.length, normalizedTarget.length);
  const maxPossibleMatches = maxLength * 2; // Each char can contribute max 2 points
  
  return Math.min(matches / maxPossibleMatches, 1.0);
}

// POST /api/guess - Submit word guess
guessRouter.post('/',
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

      const { userId, ladderId, index, word } = req.body;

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

      if (!word || typeof word !== 'string') {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid or missing word'
          }
        };
        return res.status(400).json(errorResponse);
      }

      // Validate word format
      const normalizedGuess = normalizeWord(word);
      
      if (!isValidWord(normalizedGuess)) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'INVALID_WORD',
            message: 'Word contains invalid characters or is too short/long'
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

      // Get ladder data
      const ladder = getMockLadder(ladderId);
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

      // Get the correct word for this position
      const correctWord = normalizeWord(ladder.words[index]);
      let isCorrect = normalizedGuess === correctWord;
      
      // If not an exact match, check synonyms from Supabase
      if (!isCorrect) {
        const synonyms = await supabaseService.getSynonyms(correctWord);
        isCorrect = synonyms.some(synonym => normalizeWord(synonym) === normalizedGuess);
      }

      // Calculate similarity for feedback
      const similarity = calculateSimilarity(normalizedGuess, correctWord);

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

      // Track the attempt
      const updatedGuesses = trackAttempt(session.guesses, index, normalizedGuess, isCorrect);
      
      // Get the current guess entry for this position
      const currentGuess = updatedGuesses.find(g => g.index === index);
      if (!currentGuess) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'TRACKING_ERROR',
            message: 'Failed to track guess attempt'
          }
        };
        return res.status(500).json(errorResponse);
      }

      // Calculate score for this word (only if correct)
      let wordScore = 0;
      if (isCorrect) {
        wordScore = calculateWordScore(currentGuess.attempts, currentGuess.hintsUsed);
      }

      // Count incorrect guesses for penalty calculation
      const incorrectGuesses = updatedGuesses.reduce((count, guess) => {
        return count + (guess.attempts - (guess.correct ? 1 : 0));
      }, 0);

      // Update session with new guesses and recalculate total score
      session.guesses = updatedGuesses;
      session.totalScore = getCurrentScore(session, incorrectGuesses);

      // Check if game is completed
      const completedWords = session.guesses.filter((g: any) => g.correct).length;
      if (completedWords === ladder.words.length && !session.completedAt) {
        session.completedAt = Date.now();
      }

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
        console.error('Failed to save session after guess');
        // Continue anyway, don't fail the request
      }

      // Prepare response
      const response: GuessResponse = {
        correct: isCorrect,
        similarity: Math.round(similarity * 100) / 100, // Round to 2 decimal places
        score: wordScore,
        attempts: currentGuess.attempts
      };

      res.json(response);

    } catch (error) {
      console.error('Error in guess endpoint:', error);
      
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to process guess',
          details: process.env.NODE_ENV === 'development' ? error : undefined
        }
      };
      
      res.status(500).json(errorResponse);
    }
  })
);