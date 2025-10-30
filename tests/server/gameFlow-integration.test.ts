/**
 * Server-side integration tests for complete game flow
 * Tests Requirements: 1.3, 2.5, 4.6, 6.3, 6.4
 */

import request from 'supertest';
import { createApp } from '../../src/server/app';
import { RedisManager } from '../../src/server/redis';
import { calculateGameScore, isGameCompleted } from '../../src/shared/scoring';
import { GameSession } from '../../src/shared/types';

// Mock Redis for testing
jest.mock('../../src/server/redis');
const MockRedisManager = RedisManager as jest.MockedClass<typeof RedisManager>;

describe('Game Flow Integration Tests', () => {
  let app: any;
  const testUserId = 'test-user-integration';
  const testLadderId = 'test-ladder-integration';

  beforeAll(async () => {
    app = createApp();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock Redis Manager methods
    const mockInstance = {
      getSession: jest.fn().mockResolvedValue(null),
      saveSession: jest.fn().mockResolvedValue(true),
      addToLeaderboard: jest.fn().mockResolvedValue(true),
      getLeaderboard: jest.fn().mockResolvedValue([]),
      getCachedLadder: jest.fn().mockResolvedValue(null),
      cacheLadder: jest.fn().mockResolvedValue(true)
    };
    
    MockRedisManager.mockImplementation(() => mockInstance as any);
  });

  describe('Complete Game Session Flow', () => {
    test('should handle complete game session from start to finish', async () => {
      // Step 1: Get ladder
      const ladderResponse = await request(app)
        .get('/api/ladder')
        .expect(200);

      expect(ladderResponse.body.ladder).toBeDefined();
      expect(ladderResponse.body.ladder.startWord).toBeDefined();
      expect(ladderResponse.body.ladder.endWord).toBeDefined();
      expect(ladderResponse.body.ladder.words).toHaveLength(10);

      const ladder = ladderResponse.body.ladder;

      // Step 2: Create new session
      const newSession = {
        userId: testUserId,
        ladderId: ladder.id,
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      await request(app)
        .post('/api/session')
        .send({
          userId: testUserId,
          ladderId: ladder.id,
          session: newSession
        })
        .expect(200);

      // Step 3: Submit guesses for all words
      const correctWords = ladder.words;
      let currentSession: GameSession = newSession;

      for (let i = 0; i < correctWords.length; i++) {
        // Submit correct guess
        const guessResponse = await request(app)
          .post('/api/guess')
          .send({
            userId: testUserId,
            ladderId: ladder.id,
            index: i,
            word: correctWords[i]
          })
          .expect(200);

        expect(guessResponse.body.correct).toBe(true);
        expect(guessResponse.body.score).toBeGreaterThan(0);

        // Update session with guess
        currentSession.guesses.push({
          index: i,
          word: correctWords[i],
          correct: true,
          attempts: 1,
          hintsUsed: 0
        });

        // Save updated session
        await request(app)
          .post('/api/session')
          .send({
            userId: testUserId,
            ladderId: ladder.id,
            session: currentSession
          })
          .expect(200);
      }

      // Step 4: Verify game completion
      const isCompleted = isGameCompleted(currentSession.guesses);
      expect(isCompleted).toBe(true);

      // Step 5: Calculate final score
      const finalScore = calculateGameScore(currentSession.guesses, 0);
      expect(finalScore).toBeGreaterThan(0);

      // Step 6: Submit to leaderboard
      const leaderboardResponse = await request(app)
        .post('/api/leaderboard')
        .send({
          userId: testUserId,
          score: finalScore,
          completedAt: Date.now(),
          perfectGame: true,
          hintsUsed: 0,
          totalAttempts: 10
        })
        .expect(200);

      expect(leaderboardResponse.body.success).toBe(true);

      // Step 7: Verify leaderboard entry
      const leaderboardGetResponse = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      expect(leaderboardGetResponse.body.entries).toBeDefined();
    });

    test('should handle game session with hints and incorrect guesses', async () => {
      // Get ladder
      const ladderResponse = await request(app)
        .get('/api/ladder')
        .expect(200);

      const ladder = ladderResponse.body.ladder;

      // Create session
      const session: GameSession = {
        userId: testUserId,
        ladderId: ladder.id,
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      await request(app)
        .post('/api/session')
        .send({
          userId: testUserId,
          ladderId: ladder.id,
          session
        })
        .expect(200);

      // Request hint for first word
      const hintResponse = await request(app)
        .post('/api/hint')
        .send({
          userId: testUserId,
          ladderId: ladder.id,
          index: 0,
          hintLevel: 1
        })
        .expect(200);

      expect(hintResponse.body.level).toBe(1);
      expect(hintResponse.body.type).toBe('first_letter');
      expect(hintResponse.body.pointsDeducted).toBe(20);

      // Update session with hint usage
      session.guesses.push({
        index: 0,
        word: '',
        correct: false,
        attempts: 0,
        hintsUsed: 1
      });

      await request(app)
        .post('/api/session')
        .send({
          userId: testUserId,
          ladderId: ladder.id,
          session
        })
        .expect(200);

      // Submit incorrect guess
      const incorrectGuessResponse = await request(app)
        .post('/api/guess')
        .send({
          userId: testUserId,
          ladderId: ladder.id,
          index: 0,
          word: 'WRONG'
        })
        .expect(200);

      expect(incorrectGuessResponse.body.correct).toBe(false);

      // Submit correct guess
      const correctGuessResponse = await request(app)
        .post('/api/guess')
        .send({
          userId: testUserId,
          ladderId: ladder.id,
          index: 0,
          word: ladder.words[0]
        })
        .expect(200);

      expect(correctGuessResponse.body.correct).toBe(true);

      // Update session with correct guess
      const guessIndex = session.guesses.findIndex(g => g.index === 0);
      if (guessIndex >= 0) {
        session.guesses[guessIndex] = {
          index: 0,
          word: ladder.words[0],
          correct: true,
          attempts: 2, // One incorrect, one correct
          hintsUsed: 1
        };
      }

      // Calculate score with penalties
      const scoreWithPenalties = calculateGameScore(session.guesses, 1); // 1 incorrect guess
      expect(scoreWithPenalties).toBeLessThan(100); // Should be less than perfect score
    });
  });

  describe('Session Persistence and Restoration', () => {
    test('should persist and restore game session', async () => {
      const sessionData = {
        userId: testUserId,
        ladderId: testLadderId,
        guesses: [
          { index: 0, word: 'TEST', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 1, word: 'WORD', correct: true, attempts: 2, hintsUsed: 1 }
        ],
        totalScore: 160,
        startedAt: Date.now() - 3600000, // 1 hour ago
        completedAt: Date.now()
      };

      // Mock Redis Manager to return the session data
      const mockInstance = {
        getSession: jest.fn().mockResolvedValue(sessionData),
        saveSession: jest.fn().mockResolvedValue(true),
        addToLeaderboard: jest.fn().mockResolvedValue(true),
        getLeaderboard: jest.fn().mockResolvedValue([]),
        getCachedLadder: jest.fn().mockResolvedValue(null),
        cacheLadder: jest.fn().mockResolvedValue(true)
      };
      
      MockRedisManager.mockImplementation(() => mockInstance as any);

      // Save session
      await request(app)
        .post('/api/session')
        .send({
          userId: testUserId,
          ladderId: testLadderId,
          session: sessionData
        })
        .expect(200);

      // Retrieve session
      const getResponse = await request(app)
        .get('/api/session')
        .query({
          userId: testUserId,
          ladderId: testLadderId
        })
        .expect(200);

      expect(getResponse.body.session).toEqual(sessionData);
    });

    test('should handle session restoration for returning player', async () => {
      const partialSession = {
        userId: testUserId,
        ladderId: testLadderId,
        guesses: [
          { index: 0, word: 'FIRST', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 1, word: 'SECOND', correct: true, attempts: 1, hintsUsed: 0 },
          { index: 2, word: '', correct: false, attempts: 1, hintsUsed: 1 }
        ],
        totalScore: 180,
        startedAt: Date.now() - 1800000 // 30 minutes ago
      };

      // Mock Redis Manager to return partial session
      const mockInstance = {
        getSession: jest.fn().mockResolvedValue(partialSession),
        saveSession: jest.fn().mockResolvedValue(true),
        addToLeaderboard: jest.fn().mockResolvedValue(true),
        getLeaderboard: jest.fn().mockResolvedValue([]),
        getCachedLadder: jest.fn().mockResolvedValue(null),
        cacheLadder: jest.fn().mockResolvedValue(true)
      };
      
      MockRedisManager.mockImplementation(() => mockInstance as any);

      // Get existing session
      const getResponse = await request(app)
        .get('/api/session')
        .query({
          userId: testUserId,
          ladderId: testLadderId
        })
        .expect(200);

      expect(getResponse.body.session).toEqual(partialSession);
      expect(getResponse.body.session.completedAt).toBeUndefined();

      // Continue game by submitting next guess
      const continueResponse = await request(app)
        .post('/api/guess')
        .send({
          userId: testUserId,
          ladderId: testLadderId,
          index: 2,
          word: 'THIRD'
        })
        .expect(200);

      expect(continueResponse.body.correct).toBe(true);
    });
  });

  describe('Score Calculation and Bonuses', () => {
    test('should calculate perfect game bonus', async () => {
      const perfectSession = {
        userId: testUserId,
        ladderId: testLadderId,
        guesses: Array.from({ length: 10 }, (_, i) => ({
          index: i,
          word: `WORD${i}`,
          correct: true,
          attempts: 1,
          hintsUsed: 0
        })),
        totalScore: 0,
        startedAt: Date.now() - 600000, // 10 minutes ago
        completedAt: Date.now()
      };

      const finalScore = calculateGameScore(perfectSession.guesses, 0);
      
      // Perfect game: 10 words * 100 points + 500 completion bonus + 1000 perfect bonus
      expect(finalScore).toBe(2500);

      // Submit to leaderboard
      const leaderboardResponse = await request(app)
        .post('/api/leaderboard')
        .send({
          userId: testUserId,
          score: finalScore,
          completedAt: perfectSession.completedAt,
          perfectGame: true,
          hintsUsed: 0,
          totalAttempts: 10
        })
        .expect(200);

      expect(leaderboardResponse.body.success).toBe(true);
    });

    test('should calculate completion bonus without perfect bonus', async () => {
      const completedSession = {
        userId: testUserId,
        ladderId: testLadderId,
        guesses: [
          ...Array.from({ length: 9 }, (_, i) => ({
            index: i,
            word: `WORD${i}`,
            correct: true,
            attempts: 1,
            hintsUsed: 0
          })),
          // Last word with hint
          {
            index: 9,
            word: 'WORD9',
            correct: true,
            attempts: 1,
            hintsUsed: 1
          }
        ],
        totalScore: 0,
        startedAt: Date.now() - 900000, // 15 minutes ago
        completedAt: Date.now()
      };

      const finalScore = calculateGameScore(completedSession.guesses, 0);
      
      // 9 words * 100 points + 1 word * 80 points (100 - 20 hint penalty) + 500 completion bonus
      // No perfect bonus due to hint usage
      expect(finalScore).toBe(1480);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle Redis connection errors gracefully', async () => {
      // Mock Redis Manager to throw error
      const mockInstance = {
        getSession: jest.fn().mockRejectedValue(new Error('Redis connection failed')),
        saveSession: jest.fn().mockResolvedValue(true),
        addToLeaderboard: jest.fn().mockResolvedValue(true),
        getLeaderboard: jest.fn().mockResolvedValue([]),
        getCachedLadder: jest.fn().mockResolvedValue(null),
        cacheLadder: jest.fn().mockResolvedValue(true)
      };
      
      MockRedisManager.mockImplementation(() => mockInstance as any);

      // Should still return response, possibly with fallback behavior
      const response = await request(app)
        .get('/api/session')
        .query({
          userId: testUserId,
          ladderId: testLadderId
        })
        .expect(200);

      expect(response.body.session).toBeNull();
    });

    test('should handle invalid session data', async () => {
      const invalidSession = {
        userId: '', // Invalid empty userId
        ladderId: testLadderId,
        guesses: [],
        totalScore: -100, // Invalid negative score
        startedAt: 'invalid-date' // Invalid date
      };

      const response = await request(app)
        .post('/api/session')
        .send({
          userId: testUserId,
          ladderId: testLadderId,
          session: invalidSession
        })
        .expect(400);

      expect(response.body.error).toBeDefined();
    });

    test('should handle concurrent guess submissions', async () => {
      const ladder = {
        id: testLadderId,
        words: ['TEST', 'WORD', 'GAME']
      };

      // Simulate concurrent requests for the same word position
      const promises = [
        request(app)
          .post('/api/guess')
          .send({
            userId: testUserId,
            ladderId: testLadderId,
            index: 0,
            word: 'TEST'
          }),
        request(app)
          .post('/api/guess')
          .send({
            userId: testUserId,
            ladderId: testLadderId,
            index: 0,
            word: 'WRONG'
          })
      ];

      const responses = await Promise.all(promises);
      
      // Both requests should complete successfully
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });
  });

  describe('Leaderboard Integration', () => {
    test('should maintain leaderboard consistency', async () => {
      const scores = [
        { userId: 'user1', score: 2500, perfectGame: true },
        { userId: 'user2', score: 1800, perfectGame: false },
        { userId: 'user3', score: 2200, perfectGame: false }
      ];

      // Submit multiple scores
      for (const scoreData of scores) {
        await request(app)
          .post('/api/leaderboard')
          .send({
            ...scoreData,
            completedAt: Date.now(),
            hintsUsed: scoreData.perfectGame ? 0 : 3,
            totalAttempts: 10
          })
          .expect(200);
      }

      // Mock Redis Manager to return sorted scores
      const mockLeaderboardEntries = [
        { userId: 'user1', score: 2500, completedAt: Date.now(), perfectGame: true, hintsUsed: 0, totalAttempts: 10 },
        { userId: 'user3', score: 2200, completedAt: Date.now(), perfectGame: false, hintsUsed: 2, totalAttempts: 12 },
        { userId: 'user2', score: 1800, completedAt: Date.now(), perfectGame: false, hintsUsed: 5, totalAttempts: 15 }
      ];
      
      const mockInstance = {
        getSession: jest.fn().mockResolvedValue(null),
        saveSession: jest.fn().mockResolvedValue(true),
        addToLeaderboard: jest.fn().mockResolvedValue(true),
        getLeaderboard: jest.fn().mockResolvedValue(mockLeaderboardEntries),
        getCachedLadder: jest.fn().mockResolvedValue(null),
        cacheLadder: jest.fn().mockResolvedValue(true)
      };
      
      MockRedisManager.mockImplementation(() => mockInstance as any);

      // Get leaderboard
      const leaderboardResponse = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      expect(leaderboardResponse.body.entries).toHaveLength(3);
      
      // Should be sorted by score descending
      const entries = leaderboardResponse.body.entries;
      expect(entries[0].score).toBeGreaterThanOrEqual(entries[1].score);
      expect(entries[1].score).toBeGreaterThanOrEqual(entries[2].score);
    });
  });
});