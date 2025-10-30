import { GameSession, GuessEntry, Ladder, LeaderboardEntry, GuessRequest, HintRequest, SessionRequest } from './types';
import { GAME_CONFIG, HINTS } from './constants';

// Word validation utilities
export function isValidWord(word: string): boolean {
  if (!word || typeof word !== 'string') {
    return false;
  }
  
  // Basic word validation: only letters, reasonable length
  const trimmedWord = word.trim().toLowerCase();
  const wordRegex = /^[a-z]+$/;
  
  return wordRegex.test(trimmedWord) && 
         trimmedWord.length >= 2 && 
         trimmedWord.length <= 20;
}

export function normalizeWord(word: string): string {
  return word.trim().toLowerCase();
}

// Session data validation
export function isValidGameSession(session: any): session is GameSession {
  if (!session || typeof session !== 'object') {
    return false;
  }
  
  const { userId, ladderId, guesses, totalScore, startedAt } = session;
  
  // Check required fields
  if (!userId || typeof userId !== 'string' ||
      !ladderId || typeof ladderId !== 'string' ||
      !Array.isArray(guesses) ||
      typeof totalScore !== 'number' ||
      typeof startedAt !== 'number') {
    return false;
  }
  
  // Validate guesses array
  if (!guesses.every(isValidGuessEntry)) {
    return false;
  }
  
  // Check optional completedAt field
  if (session.completedAt !== undefined && typeof session.completedAt !== 'number') {
    return false;
  }
  
  return true;
}

export function isValidGuessEntry(guess: any): guess is GuessEntry {
  if (!guess || typeof guess !== 'object') {
    return false;
  }
  
  const { index, word, correct, attempts, hintsUsed } = guess;
  
  return typeof index === 'number' &&
         index >= 0 &&
         index < GAME_CONFIG.INTERMEDIATE_WORDS_COUNT &&
         typeof word === 'string' &&
         isValidWord(word) &&
         typeof correct === 'boolean' &&
         typeof attempts === 'number' &&
         attempts >= 1 &&
         typeof hintsUsed === 'number' &&
         hintsUsed >= 0 &&
         hintsUsed <= HINTS.MAX_HINTS_PER_WORD;
}

// Ladder validation
export function isValidLadder(ladder: any): ladder is Ladder {
  if (!ladder || typeof ladder !== 'object') {
    return false;
  }
  
  const { id, startWord, endWord, words, hints, difficulty, createdAt } = ladder;
  
  return typeof id === 'string' &&
         typeof startWord === 'string' &&
         isValidWord(startWord) &&
         typeof endWord === 'string' &&
         isValidWord(endWord) &&
         Array.isArray(words) &&
         words.length === GAME_CONFIG.INTERMEDIATE_WORDS_COUNT &&
         words.every(word => typeof word === 'string' && isValidWord(word)) &&
         Array.isArray(hints) &&
         hints.length === GAME_CONFIG.INTERMEDIATE_WORDS_COUNT &&
         hints.every(isValidHintData) &&
         typeof difficulty === 'string' &&
         typeof createdAt === 'number';
}

export function isValidHintData(hint: any): boolean {
  if (!hint || typeof hint !== 'object') {
    return false;
  }
  
  const { firstLetter, length, definition } = hint;
  
  return typeof firstLetter === 'string' &&
         firstLetter.length === 1 &&
         /^[a-z]$/.test(firstLetter) &&
         typeof length === 'number' &&
         length >= 2 &&
         length <= 20 &&
         typeof definition === 'string' &&
         definition.length > 0;
}

// API request validation
export function isValidGuessRequest(request: any): request is GuessRequest {
  if (!request || typeof request !== 'object') {
    return false;
  }
  
  const { userId, ladderId, index, word } = request;
  
  return typeof userId === 'string' &&
         userId.length > 0 &&
         typeof ladderId === 'string' &&
         ladderId.length > 0 &&
         typeof index === 'number' &&
         index >= 0 &&
         index < GAME_CONFIG.INTERMEDIATE_WORDS_COUNT &&
         typeof word === 'string' &&
         isValidWord(word);
}

export function isValidHintRequest(request: any): request is HintRequest {
  if (!request || typeof request !== 'object') {
    return false;
  }
  
  const { userId, ladderId, index, hintLevel } = request;
  
  return typeof userId === 'string' &&
         userId.length > 0 &&
         typeof ladderId === 'string' &&
         ladderId.length > 0 &&
         typeof index === 'number' &&
         index >= 0 &&
         index < GAME_CONFIG.INTERMEDIATE_WORDS_COUNT &&
         typeof hintLevel === 'number' &&
         hintLevel >= HINTS.HINT_LEVELS.FIRST_LETTER &&
         hintLevel <= HINTS.HINT_LEVELS.DEFINITION;
}

export function isValidSessionRequest(request: any): request is SessionRequest {
  if (!request || typeof request !== 'object') {
    return false;
  }
  
  const { userId, ladderId, session } = request;
  
  // Basic userId validation
  if (typeof userId !== 'string' || userId.length === 0) {
    return false;
  }
  
  // Optional ladderId validation
  if (ladderId !== undefined && (typeof ladderId !== 'string' || ladderId.length === 0)) {
    return false;
  }
  
  // Optional session validation - if provided, should be an object (we'll validate after sanitization)
  if (session !== undefined && (typeof session !== 'object' || session === null)) {
    return false;
  }
  
  return true;
}

// Leaderboard entry validation
export function isValidLeaderboardEntry(entry: any): entry is LeaderboardEntry {
  if (!entry || typeof entry !== 'object') {
    return false;
  }
  
  const { userId, score, completedAt, perfectGame, hintsUsed, totalAttempts } = entry;
  
  return typeof userId === 'string' &&
         userId.length > 0 &&
         typeof score === 'number' &&
         score >= 0 &&
         typeof completedAt === 'number' &&
         typeof perfectGame === 'boolean' &&
         typeof hintsUsed === 'number' &&
         hintsUsed >= 0 &&
         typeof totalAttempts === 'number' &&
         totalAttempts >= GAME_CONFIG.INTERMEDIATE_WORDS_COUNT; // At least one attempt per word
}

// Utility function to sanitize user input
export function sanitizeUserInput(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  // Allow alphanumeric characters, hyphens, and underscores for user IDs
  return input.trim().toLowerCase().replace(/[^a-z0-9\-_]/g, '');
}