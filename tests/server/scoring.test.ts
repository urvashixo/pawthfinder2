import {
  calculateWordScore,
  calculateGameScore,
  trackAttempt,
  trackHintUsage,
  getCurrentScore,
  isGameCompleted,
  isPerfectGame,
  getGameStats,
  SCORING_CONSTANTS
} from '../../src/shared/scoring';
import { GuessEntry, GameSession } from '../../src/shared/types';

describe('Scoring System', () => {
  describe('calculateWordScore', () => {
    it('should award 100 points for first try with no hints', () => {
      const score = calculateWordScore(1, 0);
      expect(score).toBe(100);
    });

    it('should award 80 points for second try with no hints', () => {
      const score = calculateWordScore(2, 0);
      expect(score).toBe(80);
    });

    it('should award 80 points for third try with no hints', () => {
      const score = calculateWordScore(3, 0);
      expect(score).toBe(80);
    });

    it('should award 60 points for more than 3 tries with no hints', () => {
      const score = calculateWordScore(4, 0);
      expect(score).toBe(60);
      
      const score2 = calculateWordScore(10, 0);
      expect(score2).toBe(60);
    });

    it('should deduct 20 points per hint used', () => {
      const score1 = calculateWordScore(1, 1); // 100 - 20 = 80
      expect(score1).toBe(80);
      
      const score2 = calculateWordScore(1, 2); // 100 - 40 = 60
      expect(score2).toBe(60);
      
      const score3 = calculateWordScore(2, 1); // 80 - 20 = 60
      expect(score3).toBe(60);
    });

    it('should ensure minimum score of 0', () => {
      const score1 = calculateWordScore(1, 6); // 100 - 120 = -20, but min is 0
      expect(score1).toBe(0);
      
      const score2 = calculateWordScore(4, 4); // 60 - 80 = -20, but min is 0
      expect(score2).toBe(0);
    });
  });

  describe('calculateGameScore', () => {
    const createGuess = (index: number, attempts: number, hintsUsed: number): GuessEntry => ({
      index,
      word: `word${index}`,
      correct: true,
      attempts,
      hintsUsed
    });

    it('should calculate total score from all correct words', () => {
      const guesses: GuessEntry[] = [
        createGuess(0, 1, 0), // 100 points
        createGuess(1, 2, 0), // 80 points
        createGuess(2, 4, 0)  // 60 points
      ];
      
      const score = calculateGameScore(guesses, 0);
      expect(score).toBe(240); // 100 + 80 + 60
    });

    it('should deduct 10 points per incorrect guess', () => {
      const guesses: GuessEntry[] = [
        createGuess(0, 1, 0), // 100 points
        createGuess(1, 2, 0)  // 80 points
      ];
      
      const score = calculateGameScore(guesses, 3); // 3 incorrect guesses
      expect(score).toBe(150); // 180 - 30
    });

    it('should award 500 point completion bonus for all 10 words', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push(createGuess(i, 1, 0)); // 100 points each
      }
      
      const score = calculateGameScore(guesses, 0);
      expect(score).toBe(2500); // (100 * 10) + 500 completion + 1000 perfect bonus
    });

    it('should award 1000 point perfect bonus for no hints and no incorrect guesses', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push(createGuess(i, 1, 0)); // 100 points each, no hints
      }
      
      const score = calculateGameScore(guesses, 0); // no incorrect guesses
      expect(score).toBe(2500); // (100 * 10) + 500 completion + 1000 perfect
    });

    it('should not award perfect bonus if hints were used', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        const hintsUsed = i === 0 ? 1 : 0; // Use hint on first word
        guesses.push(createGuess(i, 1, hintsUsed));
      }
      
      const score = calculateGameScore(guesses, 0);
      expect(score).toBe(1480); // (100*9 + 80*1) + 500 completion, no perfect bonus
    });

    it('should not award perfect bonus if incorrect guesses were made', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push(createGuess(i, 1, 0)); // Perfect individual scores
      }
      
      const score = calculateGameScore(guesses, 1); // 1 incorrect guess
      expect(score).toBe(1490); // (100 * 10) + 500 completion - 10 incorrect, no perfect bonus
    });

    it('should ensure minimum score of 0', () => {
      const guesses: GuessEntry[] = [
        createGuess(0, 1, 10) // 100 - 200 = -100, but word score is 0
      ];
      
      const score = calculateGameScore(guesses, 100); // Many incorrect guesses
      expect(score).toBe(0);
    });

    it('should not award completion bonus for incomplete games', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 9; i++) { // Only 9 words completed
        guesses.push(createGuess(i, 1, 0));
      }
      
      const score = calculateGameScore(guesses, 0);
      expect(score).toBe(900); // 100 * 9, no completion bonus
    });
  });

  describe('trackAttempt', () => {
    it('should create new guess entry for first attempt', () => {
      const guesses: GuessEntry[] = [];
      const updated = trackAttempt(guesses, 0, 'test', true);
      
      expect(updated).toHaveLength(1);
      expect(updated[0]).toEqual({
        index: 0,
        word: 'test',
        correct: true,
        attempts: 1,
        hintsUsed: 0
      });
    });

    it('should increment attempts for existing guess', () => {
      const guesses: GuessEntry[] = [{
        index: 0,
        word: '',
        correct: false,
        attempts: 1,
        hintsUsed: 0
      }];
      
      const updated = trackAttempt(guesses, 0, 'test', true);
      
      expect(updated[0].attempts).toBe(2);
      expect(updated[0].correct).toBe(true);
      expect(updated[0].word).toBe('test');
    });

    it('should not update word if guess is incorrect', () => {
      const guesses: GuessEntry[] = [{
        index: 0,
        word: '',
        correct: false,
        attempts: 1,
        hintsUsed: 0
      }];
      
      const updated = trackAttempt(guesses, 0, 'wrong', false);
      
      expect(updated[0].attempts).toBe(2);
      expect(updated[0].correct).toBe(false);
      expect(updated[0].word).toBe('');
    });

    it('should not modify original guesses array', () => {
      const guesses: GuessEntry[] = [];
      const updated = trackAttempt(guesses, 0, 'test', true);
      
      expect(guesses).toHaveLength(0);
      expect(updated).toHaveLength(1);
    });
  });

  describe('trackHintUsage', () => {
    it('should create new guess entry for first hint', () => {
      const guesses: GuessEntry[] = [];
      const updated = trackHintUsage(guesses, 0);
      
      expect(updated).toHaveLength(1);
      expect(updated[0]).toEqual({
        index: 0,
        word: '',
        correct: false,
        attempts: 0,
        hintsUsed: 1
      });
    });

    it('should increment hints used for existing guess', () => {
      const guesses: GuessEntry[] = [{
        index: 0,
        word: '',
        correct: false,
        attempts: 1,
        hintsUsed: 1
      }];
      
      const updated = trackHintUsage(guesses, 0);
      
      expect(updated[0].hintsUsed).toBe(2);
      expect(updated[0].attempts).toBe(1); // Should not change
    });

    it('should not modify original guesses array', () => {
      const guesses: GuessEntry[] = [];
      const updated = trackHintUsage(guesses, 0);
      
      expect(guesses).toHaveLength(0);
      expect(updated).toHaveLength(1);
    });
  });

  describe('getCurrentScore', () => {
    it('should calculate current score from session', () => {
      const session: GameSession = {
        userId: 'user1',
        ladderId: 'ladder1',
        guesses: [
          { index: 0, word: 'word1', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 1, word: 'word2', correct: true, attempts: 2, hintsUsed: 1 }
        ],
        totalScore: 0,
        startedAt: Date.now()
      };
      
      const score = getCurrentScore(session, 1);
      expect(score).toBe(150); // 100 + 60 - 10 = 150
    });
  });

  describe('isGameCompleted', () => {
    it('should return true when all 10 words are correct', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push({
          index: i,
          word: `word${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        });
      }
      
      expect(isGameCompleted(guesses)).toBe(true);
    });

    it('should return false when less than 10 words are correct', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 9; i++) {
        guesses.push({
          index: i,
          word: `word${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        });
      }
      
      expect(isGameCompleted(guesses)).toBe(false);
    });

    it('should return false when some words are incorrect', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push({
          index: i,
          word: i < 5 ? `word${i}` : '',
          correct: i < 5,
          attempts: 1,
          hintsUsed: 0
        });
      }
      
      expect(isGameCompleted(guesses)).toBe(false);
    });
  });

  describe('isPerfectGame', () => {
    it('should return true for completed game with no hints and no incorrect guesses', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push({
          index: i,
          word: `word${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        });
      }
      
      expect(isPerfectGame(guesses, 0)).toBe(true);
    });

    it('should return false if hints were used', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push({
          index: i,
          word: `word${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: i === 0 ? 1 : 0
        });
      }
      
      expect(isPerfectGame(guesses, 0)).toBe(false);
    });

    it('should return false if incorrect guesses were made', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push({
          index: i,
          word: `word${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        });
      }
      
      expect(isPerfectGame(guesses, 1)).toBe(false);
    });

    it('should return false if game is not completed', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 9; i++) {
        guesses.push({
          index: i,
          word: `word${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        });
      }
      
      expect(isPerfectGame(guesses, 0)).toBe(false);
    });
  });

  describe('getGameStats', () => {
    it('should return comprehensive game statistics', () => {
      const guesses: GuessEntry[] = [
        { index: 0, word: 'word1', correct: true, attempts: 1, hintsUsed: 0 },
        { index: 1, word: 'word2', correct: true, attempts: 2, hintsUsed: 1 },
        { index: 2, word: 'word3', correct: true, attempts: 3, hintsUsed: 0 },
        { index: 3, word: '', correct: false, attempts: 2, hintsUsed: 1 }
      ];
      
      const stats = getGameStats(guesses, 2);
      
      expect(stats).toEqual({
        totalScore: 220, // 100 + 60 + 80 - 20 = 220
        wordsCompleted: 3,
        totalAttempts: 8, // 1 + 2 + 3 + 2
        totalHintsUsed: 2, // 0 + 1 + 0 + 1
        incorrectGuesses: 2,
        isPerfect: false,
        hasCompletionBonus: false
      });
    });

    it('should identify perfect game correctly', () => {
      const guesses: GuessEntry[] = [];
      for (let i = 0; i < 10; i++) {
        guesses.push({
          index: i,
          word: `word${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        });
      }
      
      const stats = getGameStats(guesses, 0);
      
      expect(stats.isPerfect).toBe(true);
      expect(stats.hasCompletionBonus).toBe(true);
      expect(stats.totalScore).toBe(2500); // Perfect game score
    });
  });

  describe('SCORING_CONSTANTS', () => {
    it('should have correct constant values', () => {
      expect(SCORING_CONSTANTS.FIRST_TRY_POINTS).toBe(100);
      expect(SCORING_CONSTANTS.SECOND_THIRD_TRY_POINTS).toBe(80);
      expect(SCORING_CONSTANTS.MULTIPLE_TRIES_POINTS).toBe(60);
      expect(SCORING_CONSTANTS.HINT_PENALTY).toBe(20);
      expect(SCORING_CONSTANTS.INCORRECT_GUESS_PENALTY).toBe(10);
      expect(SCORING_CONSTANTS.COMPLETION_BONUS).toBe(500);
      expect(SCORING_CONSTANTS.PERFECT_GAME_BONUS).toBe(1000);
      expect(SCORING_CONSTANTS.MINIMUM_SCORE).toBe(0);
    });
  });
});