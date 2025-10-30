import { GuessEntry, GameSession } from './types';

// Scoring constants based on requirements
export const SCORING_CONSTANTS = {
  FIRST_TRY_POINTS: 100,
  SECOND_THIRD_TRY_POINTS: 80,
  MULTIPLE_TRIES_POINTS: 60,
  HINT_PENALTY: 20,
  INCORRECT_GUESS_PENALTY: 10,
  COMPLETION_BONUS: 500,
  PERFECT_GAME_BONUS: 1000,
  MINIMUM_SCORE: 0
} as const;

/**
 * Calculate score for a single word based on attempts and hints used
 * Requirements: 4.1, 4.2, 4.3, 4.5
 */
export function calculateWordScore(attempts: number, hintsUsed: number): number {
  let baseScore = 0;
  
  // Base score based on attempts
  if (attempts === 1) {
    baseScore = SCORING_CONSTANTS.FIRST_TRY_POINTS;
  } else if (attempts <= 3) {
    baseScore = SCORING_CONSTANTS.SECOND_THIRD_TRY_POINTS;
  } else {
    baseScore = SCORING_CONSTANTS.MULTIPLE_TRIES_POINTS;
  }
  
  // Apply hint penalty
  const hintPenalty = hintsUsed * SCORING_CONSTANTS.HINT_PENALTY;
  
  // Ensure minimum score of 0
  return Math.max(baseScore - hintPenalty, SCORING_CONSTANTS.MINIMUM_SCORE);
}

/**
 * Calculate total game score with bonuses
 * Requirements: 4.6, 4.7
 */
export function calculateGameScore(guesses: GuessEntry[], incorrectGuesses: number = 0): number {
  // Calculate base score from all correct words
  const wordScores = guesses
    .filter(guess => guess.correct)
    .reduce((total, guess) => total + calculateWordScore(guess.attempts, guess.hintsUsed), 0);
  
  // Apply penalty for incorrect guesses
  const incorrectPenalty = incorrectGuesses * SCORING_CONSTANTS.INCORRECT_GUESS_PENALTY;
  
  let totalScore = wordScores - incorrectPenalty;
  
  // Check if all 10 words are completed
  const completedWords = guesses.filter(guess => guess.correct).length;
  const allWordsCompleted = completedWords === 10;
  
  // Apply completion bonus
  if (allWordsCompleted) {
    totalScore += SCORING_CONSTANTS.COMPLETION_BONUS;
  }
  
  // Check for perfect game (no hints, no incorrect guesses)
  const totalHintsUsed = guesses.reduce((total, guess) => total + guess.hintsUsed, 0);
  const isPerfectGame = allWordsCompleted && totalHintsUsed === 0 && incorrectGuesses === 0;
  
  if (isPerfectGame) {
    totalScore += SCORING_CONSTANTS.PERFECT_GAME_BONUS;
  }
  
  // Ensure minimum score of 0
  return Math.max(totalScore, SCORING_CONSTANTS.MINIMUM_SCORE);
}

/**
 * Track attempts for a specific word position
 */
export function trackAttempt(guesses: GuessEntry[], index: number, word: string, correct: boolean): GuessEntry[] {
  const updatedGuesses = [...guesses];
  const existingGuess = updatedGuesses.find(g => g.index === index);
  
  if (existingGuess) {
    // Update existing guess
    existingGuess.attempts += 1;
    if (correct) {
      existingGuess.word = word;
      existingGuess.correct = true;
    }
  } else {
    // Create new guess entry
    updatedGuesses.push({
      index,
      word: correct ? word : '',
      correct,
      attempts: 1,
      hintsUsed: 0
    });
  }
  
  return updatedGuesses;
}

/**
 * Track hint usage for a specific word position
 */
export function trackHintUsage(guesses: GuessEntry[], index: number): GuessEntry[] {
  const updatedGuesses = [...guesses];
  const existingGuess = updatedGuesses.find(g => g.index === index);
  
  if (existingGuess) {
    existingGuess.hintsUsed += 1;
  } else {
    // Create new guess entry for hint tracking
    updatedGuesses.push({
      index,
      word: '',
      correct: false,
      attempts: 0,
      hintsUsed: 1
    });
  }
  
  return updatedGuesses;
}

/**
 * Get current score for a game session
 */
export function getCurrentScore(session: GameSession, incorrectGuesses: number = 0): number {
  return calculateGameScore(session.guesses, incorrectGuesses);
}

/**
 * Check if game is completed (all 10 words guessed correctly)
 */
export function isGameCompleted(guesses: GuessEntry[]): boolean {
  const correctGuesses = guesses.filter(guess => guess.correct);
  return correctGuesses.length === 10;
}

/**
 * Check if game is perfect (completed with no hints and no incorrect guesses)
 */
export function isPerfectGame(guesses: GuessEntry[], incorrectGuesses: number = 0): boolean {
  if (!isGameCompleted(guesses) || incorrectGuesses > 0) {
    return false;
  }
  
  const totalHintsUsed = guesses.reduce((total, guess) => total + guess.hintsUsed, 0);
  return totalHintsUsed === 0;
}

/**
 * Get scoring statistics for a completed game
 */
export interface GameStats {
  totalScore: number;
  wordsCompleted: number;
  totalAttempts: number;
  totalHintsUsed: number;
  incorrectGuesses: number;
  isPerfect: boolean;
  hasCompletionBonus: boolean;
}

export function getGameStats(guesses: GuessEntry[], incorrectGuesses: number = 0): GameStats {
  const wordsCompleted = guesses.filter(guess => guess.correct).length;
  const totalAttempts = guesses.reduce((total, guess) => total + guess.attempts, 0);
  const totalHintsUsed = guesses.reduce((total, guess) => total + guess.hintsUsed, 0);
  const totalScore = calculateGameScore(guesses, incorrectGuesses);
  const isPerfect = isPerfectGame(guesses, incorrectGuesses);
  const hasCompletionBonus = isGameCompleted(guesses);
  
  return {
    totalScore,
    wordsCompleted,
    totalAttempts,
    totalHintsUsed,
    incorrectGuesses,
    isPerfect,
    hasCompletionBonus
  };
}