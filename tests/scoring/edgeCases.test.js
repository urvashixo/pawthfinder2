/**
 * Automated Testing for Scoring Edge Cases
 * Comprehensive tests for all scoring scenarios and edge cases
 */

import { calculateWordScore, calculateGameScore } from '../../src/shared/scoring';
import { scoringTestCases } from '../fixtures/testData';

describe('Scoring Edge Cases', () => {
  describe('Word Score Calculation', () => {
    test('should award 100 points for first attempt with no hints', () => {
      const score = calculateWordScore(1, 0);
      expect(score).toBe(100);
    });

    test('should award 80 points for 2-3 attempts with no hints', () => {
      expect(calculateWordScore(2, 0)).toBe(80);
      expect(calculateWordScore(3, 0)).toBe(80);
    });

    test('should award 60 points for more than 3 attempts with no hints', () => {
      expect(calculateWordScore(4, 0)).toBe(60);
      expect(calculateWordScore(10, 0)).toBe(60);
      expect(calculateWordScore(100, 0)).toBe(60);
    });

    test('should deduct 20 points per hint used', () => {
      expect(calculateWordScore(1, 1)).toBe(80); // 100 - 20
      expect(calculateWordScore(1, 2)).toBe(60); // 100 - 40
      expect(calculateWordScore(1, 3)).toBe(40); // 100 - 60
    });

    test('should handle combination of attempts and hints', () => {
      expect(calculateWordScore(2, 1)).toBe(60); // 80 - 20
      expect(calculateWordScore(3, 2)).toBe(40); // 80 - 40
      expect(calculateWordScore(5, 1)).toBe(40); // 60 - 20
    });

    test('should never return negative scores', () => {
      expect(calculateWordScore(1, 10)).toBe(0); // 100 - 200 = 0 (not -100)
      expect(calculateWordScore(10, 10)).toBe(0); // 60 - 200 = 0 (not -140)
    });

    test('should handle zero attempts (edge case)', () => {
      expect(calculateWordScore(0, 0)).toBe(0);
      expect(calculateWordScore(0, 1)).toBe(0);
    });

    test('should handle negative inputs gracefully', () => {
      expect(calculateWordScore(-1, 0)).toBe(0);
      expect(calculateWordScore(1, -1)).toBe(100); // Negative hints ignored
    });
  });

  describe('Game Score Calculation', () => {
    test('should calculate perfect game score correctly', () => {
      const words = Array(10).fill(null).map((_, i) => ({
        attempts: 1,
        hintsUsed: 0,
        correct: true
      }));
      
      const score = calculateGameScore(words, 0); // 0 incorrect guesses
      expect(score).toBe(2500); // 10*100 + 500 + 1000
    });

    test('should calculate completion bonus without perfect bonus', () => {
      const words = [
        { attempts: 1, hintsUsed: 0, correct: true }, // 100
        { attempts: 2, hintsUsed: 1, correct: true }, // 60 (80-20)
        { attempts: 1, hintsUsed: 0, correct: true }, // 100
        { attempts: 3, hintsUsed: 0, correct: true }, // 80
        { attempts: 1, hintsUsed: 2, correct: true }, // 60 (100-40)
        { attempts: 4, hintsUsed: 0, correct: true }, // 60
        { attempts: 1, hintsUsed: 0, correct: true }, // 100
        { attempts: 2, hintsUsed: 0, correct: true }, // 80
        { attempts: 1, hintsUsed: 1, correct: true }, // 80 (100-20)
        { attempts: 1, hintsUsed: 0, correct: true }  // 100
      ];
      
      const score = calculateGameScore(words, 5); // 5 incorrect guesses
      // Word scores: 820, Completion bonus: 500, Perfect bonus: 0, Incorrect penalty: -50
      expect(score).toBe(1270);
    });

    test('should handle incomplete games (no completion bonus)', () => {
      const words = [
        { attempts: 1, hintsUsed: 0, correct: true }, // 100
        { attempts: 1, hintsUsed: 0, correct: true }, // 100
        { attempts: 0, hintsUsed: 0, correct: false }, // 0 (not completed)
        ...Array(7).fill({ attempts: 0, hintsUsed: 0, correct: false })
      ];
      
      const score = calculateGameScore(words, 3); // 3 incorrect guesses
      expect(score).toBe(170); // 200 - 30 (no bonuses)
    });

    test('should ensure minimum score of 0', () => {
      const words = Array(10).fill({
        attempts: 10,
        hintsUsed: 10,
        correct: true
      });
      
      const score = calculateGameScore(words, 100); // Many incorrect guesses
      expect(score).toBe(0); // Should not go negative
    });

    test('should handle edge case with all zeros', () => {
      const words = Array(10).fill({
        attempts: 0,
        hintsUsed: 0,
        correct: false
      });
      
      const score = calculateGameScore(words, 0);
      expect(score).toBe(0);
    });
  });

  describe('Scoring Test Cases from Fixtures', () => {
    scoringTestCases.forEach(testCase => {
      test(`should calculate score correctly for ${testCase.name}`, () => {
        const words = testCase.attempts.map((attempts, index) => ({
          attempts,
          hintsUsed: testCase.hintsUsed[index],
          correct: true
        }));
        
        const score = calculateGameScore(words, testCase.incorrectGuesses);
        expect(score).toBe(testCase.expectedScore);
      });
    });
  });

  describe('Boundary Value Testing', () => {
    test('should handle maximum possible scores', () => {
      const words = Array(10).fill({
        attempts: 1,
        hintsUsed: 0,
        correct: true
      });
      
      const score = calculateGameScore(words, 0);
      expect(score).toBe(2500); // Maximum possible score
    });

    test('should handle minimum possible scores', () => {
      const words = Array(10).fill({
        attempts: 100,
        hintsUsed: 100,
        correct: true
      });
      
      const score = calculateGameScore(words, 1000);
      expect(score).toBe(0); // Minimum possible score
    });

    test('should handle single word completion', () => {
      const words = [
        { attempts: 1, hintsUsed: 0, correct: true },
        ...Array(9).fill({ attempts: 0, hintsUsed: 0, correct: false })
      ];
      
      const score = calculateGameScore(words, 0);
      expect(score).toBe(100); // Just the single word score
    });

    test('should handle all words with maximum hints', () => {
      const words = Array(10).fill({
        attempts: 1,
        hintsUsed: 3,
        correct: true
      });
      
      const score = calculateGameScore(words, 0);
      // Each word: 100 - 60 = 40, Total: 400 + 500 = 900
      expect(score).toBe(900);
    });
  });

  describe('Floating Point Precision', () => {
    test('should handle fractional calculations correctly', () => {
      // Test cases that might cause floating point issues
      const words = Array(10).fill({
        attempts: 1,
        hintsUsed: 0,
        correct: true
      });
      
      const score = calculateGameScore(words, 0);
      expect(Number.isInteger(score)).toBe(true);
      expect(score).toBe(2500);
    });
  });

  describe('Performance Edge Cases', () => {
    test('should handle large number of attempts efficiently', () => {
      const startTime = Date.now();
      
      const words = Array(10).fill({
        attempts: 1000000,
        hintsUsed: 1000000,
        correct: true
      });
      
      const score = calculateGameScore(words, 1000000);
      
      const endTime = Date.now();
      expect(endTime - startTime).toBeLessThan(100); // Should complete in <100ms
      expect(score).toBe(0);
    });

    test('should handle large arrays efficiently', () => {
      const startTime = Date.now();
      
      // Test with more words than normal (stress test)
      const words = Array(1000).fill({
        attempts: 1,
        hintsUsed: 0,
        correct: true
      });
      
      const score = calculateGameScore(words, 0);
      
      const endTime = Date.now();
      expect(endTime - startTime).toBeLessThan(100); // Should complete in <100ms
      expect(score).toBeGreaterThan(0);
    });
  });

  describe('Data Type Edge Cases', () => {
    test('should handle string inputs gracefully', () => {
      const words = [{
        attempts: '1',
        hintsUsed: '0',
        correct: true
      }];
      
      // Should convert strings to numbers or handle gracefully
      expect(() => calculateGameScore(words, '0')).not.toThrow();
    });

    test('should handle null/undefined inputs', () => {
      expect(() => calculateGameScore(null, 0)).not.toThrow();
      expect(() => calculateGameScore([], null)).not.toThrow();
      expect(() => calculateWordScore(null, 0)).not.toThrow();
      expect(() => calculateWordScore(1, null)).not.toThrow();
    });

    test('should handle empty arrays', () => {
      const score = calculateGameScore([], 0);
      expect(score).toBe(0);
    });
  });
});