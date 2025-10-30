/**
 * Full Stack Integration Tests
 * Tests complete integration between client and server components
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import request from 'supertest';
import App from '../../src/client/App';
import { createTestServer } from '../fixtures/testServer';
import { testLadders, testSessions, testLeaderboard } from '../fixtures/testData';

describe('Full Stack Integration Tests', () => {
  let server;
  let app;
  let user;

  beforeAll(async () => {
    // Create test server instance
    const testServerSetup = await createTestServer();
    server = testServerSetup.server;
    app = testServerSetup.app;
  });

  afterAll(async () => {
    if (server) {
      await server.close();
    }
  });

  beforeEach(() => {
    user = userEvent.setup();
    jest.clearAllMocks();
  });

  describe('Complete Game Flow Integration', () => {
    test('should handle complete game flow from client to server', async () => {
      // 1. Client requests ladder
      const ladderResponse = await request(app)
        .get('/api/ladder/test-ladder-easy')
        .expect(200);

      expect(ladderResponse.body).toMatchObject({
        id: 'test-ladder-easy',
        startWord: expect.any(String),
        endWord: expect.any(String),
        words: expect.any(Array)
      });

      // 2. Client creates new session
      const sessionResponse = await request(app)
        .post('/api/session')
        .send({
          userId: 'integration-test-user',
          ladderId: 'test-ladder-easy'
        })
        .expect(200);

      expect(sessionResponse.body).toMatchObject({
        userId: 'integration-test-user',
        ladderId: 'test-ladder-easy',
        guesses: [],
        totalScore: 0
      });

      // 3. Client submits guesses
      const ladder = ladderResponse.body;
      let totalScore = 0;

      for (let i = 0; i < 3; i++) {
        const guessResponse = await request(app)
          .post('/api/guess')
          .send({
            userId: 'integration-test-user',
            ladderId: 'test-ladder-easy',
            index: i,
            word: ladder.words[i]
          })
          .expect(200);

        expect(guessResponse.body).toMatchObject({
          correct: true,
          score: expect.any(Number),
          attempts: expect.any(Number)
        });

        totalScore += guessResponse.body.score;
      }

      // 4. Client requests hint
      const hintResponse = await request(app)
        .post('/api/hint')
        .send({
          userId: 'integration-test-user',
          ladderId: 'test-ladder-easy',
          index: 3,
          hintLevel: 1
        })
        .expect(200);

      expect(hintResponse.body).toMatchObject({
        level: 1,
        type: 'firstLetter',
        text: expect.any(String),
        pointsDeducted: 20
      });

      // 5. Client retrieves updated session
      const updatedSessionResponse = await request(app)
        .get('/api/session/integration-test-user')
        .expect(200);

      expect(updatedSessionResponse.body.guesses).toHaveLength(4); // 3 guesses + 1 hint
      expect(updatedSessionResponse.body.totalScore).toBeGreaterThan(0);
    });

    test('should handle error scenarios gracefully', async () => {
      // Test invalid ladder request
      await request(app)
        .get('/api/ladder/nonexistent-ladder')
        .expect(404);

      // Test invalid guess
      await request(app)
        .post('/api/guess')
        .send({
          userId: 'test-user',
          ladderId: 'nonexistent-ladder',
          index: 0,
          word: 'test'
        })
        .expect(404);

      // Test invalid hint request
      await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder-easy',
          index: 0,
          hintLevel: 5 // Invalid level
        })
        .expect(400);
    });
  });

  describe('Client-Server State Synchronization', () => {
    test('should maintain consistent state between client and server', async () => {
      // Setup initial server state
      await request(app)
        .post('/api/session')
        .send({
          userId: 'sync-test-user',
          ladderId: 'test-ladder-easy'
        });

      // Mock API client to use real server
      const originalFetch = global.fetch;
      global.fetch = jest.fn((url, options) => {
        const baseUrl = 'http://localhost:3000';
        return originalFetch(`${baseUrl}${url}`, options);
      });

      // Render client with real API calls
      render(<App userId="sync-test-user" />);

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByTestId('game-board')).toBeInTheDocument();
      });

      // Make a guess through the UI
      const input = screen.getByTestId('guess-input-0');
      await user.type(input, 'BAT');
      await user.click(screen.getByTestId('submit-guess-0'));

      // Wait for UI update
      await waitFor(() => {
        expect(screen.getByTestId('word-slot-0')).toHaveTextContent('BAT');
      });

      // Verify server state matches
      const serverSession = await request(app)
        .get('/api/session/sync-test-user')
        .expect(200);

      expect(serverSession.body.guesses[0]).toMatchObject({
        index: 0,
        word: 'BAT',
        correct: true
      });

      // Restore original fetch
      global.fetch = originalFetch;
    });
  });

  describe('Concurrent User Handling', () => {
    test('should handle multiple users simultaneously', async () => {
      const userCount = 5;
      const promises = [];

      // Create sessions for multiple users
      for (let i = 0; i < userCount; i++) {
        promises.push(
          request(app)
            .post('/api/session')
            .send({
              userId: `concurrent-user-${i}`,
              ladderId: 'test-ladder-easy'
            })
        );
      }

      const sessionResponses = await Promise.all(promises);
      
      // All sessions should be created successfully
      sessionResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.userId).toMatch(/concurrent-user-\d/);
      });

      // Submit guesses for all users simultaneously
      const guessPromises = [];
      for (let i = 0; i < userCount; i++) {
        guessPromises.push(
          request(app)
            .post('/api/guess')
            .send({
              userId: `concurrent-user-${i}`,
              ladderId: 'test-ladder-easy',
              index: 0,
              word: 'BAT'
            })
        );
      }

      const guessResponses = await Promise.all(guessPromises);
      
      // All guesses should be processed correctly
      guessResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.correct).toBe(true);
      });

      // Verify each user's session is independent
      for (let i = 0; i < userCount; i++) {
        const sessionResponse = await request(app)
          .get(`/api/session/concurrent-user-${i}`)
          .expect(200);

        expect(sessionResponse.body.guesses).toHaveLength(1);
        expect(sessionResponse.body.guesses[0].word).toBe('BAT');
      }
    });
  });

  describe('Leaderboard Integration', () => {
    test('should update leaderboard when games are completed', async () => {
      const userId = 'leaderboard-test-user';
      
      // Create and complete a game
      await request(app)
        .post('/api/session')
        .send({
          userId,
          ladderId: 'test-ladder-easy'
        });

      // Submit all correct guesses
      const ladder = testLadders.easy;
      for (let i = 0; i < ladder.words.length; i++) {
        await request(app)
          .post('/api/guess')
          .send({
            userId,
            ladderId: 'test-ladder-easy',
            index: i,
            word: ladder.words[i]
          });
      }

      // Submit final score to leaderboard
      const scoreResponse = await request(app)
        .post('/api/leaderboard')
        .send({
          userId,
          score: 1500,
          perfectGame: false,
          hintsUsed: 2,
          totalAttempts: 12
        })
        .expect(200);

      expect(scoreResponse.body).toMatchObject({
        userId,
        score: 1500,
        rank: expect.any(Number)
      });

      // Verify leaderboard includes the new score
      const leaderboardResponse = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      const userEntry = leaderboardResponse.body.find(entry => entry.userId === userId);
      expect(userEntry).toBeDefined();
      expect(userEntry.score).toBe(1500);
    });
  });

  describe('Error Recovery Integration', () => {
    test('should handle server errors gracefully in client', async () => {
      // Simulate server error by requesting invalid data
      render(<App userId="error-test-user" />);

      // Wait for error handling
      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });

      // Should show retry option
      expect(screen.getByText(/retry/i)).toBeInTheDocument();

      // Retry should work when server is available
      await user.click(screen.getByText(/retry/i));

      // Should eventually load successfully
      await waitFor(() => {
        expect(screen.getByTestId('game-board')).toBeInTheDocument();
      }, { timeout: 5000 });
    });
  });

  describe('Session Persistence Integration', () => {
    test('should persist and restore sessions across client reconnections', async () => {
      const userId = 'persistence-test-user';
      
      // Create initial session with some progress
      await request(app)
        .post('/api/session')
        .send({
          userId,
          ladderId: 'test-ladder-easy'
        });

      // Make some progress
      await request(app)
        .post('/api/guess')
        .send({
          userId,
          ladderId: 'test-ladder-easy',
          index: 0,
          word: 'BAT'
        });

      await request(app)
        .post('/api/hint')
        .send({
          userId,
          ladderId: 'test-ladder-easy',
          index: 1,
          hintLevel: 1
        });

      // Simulate client reconnection by fetching session
      const restoredSession = await request(app)
        .get(`/api/session/${userId}`)
        .expect(200);

      expect(restoredSession.body).toMatchObject({
        userId,
        ladderId: 'test-ladder-easy',
        guesses: expect.arrayContaining([
          expect.objectContaining({
            index: 0,
            word: 'BAT',
            correct: true
          }),
          expect.objectContaining({
            index: 1,
            hintsUsed: 1
          })
        ])
      });
    });
  });

  describe('Real-time Features Integration', () => {
    test('should handle rapid user interactions without data loss', async () => {
      const userId = 'rapid-test-user';
      
      // Create session
      await request(app)
        .post('/api/session')
        .send({
          userId,
          ladderId: 'test-ladder-easy'
        });

      // Submit rapid requests
      const rapidPromises = [];
      for (let i = 0; i < 10; i++) {
        rapidPromises.push(
          request(app)
            .post('/api/guess')
            .send({
              userId,
              ladderId: 'test-ladder-easy',
              index: i % 3, // Cycle through first 3 positions
              word: `word${i}`
            })
        );
      }

      const responses = await Promise.allSettled(rapidPromises);
      
      // Most requests should succeed
      const successfulRequests = responses.filter(r => r.status === 'fulfilled').length;
      expect(successfulRequests).toBeGreaterThan(7); // At least 70% success rate

      // Verify final session state is consistent
      const finalSession = await request(app)
        .get(`/api/session/${userId}`)
        .expect(200);

      expect(finalSession.body.guesses.length).toBeGreaterThan(0);
      expect(finalSession.body.totalScore).toBeDefined();
    });
  });
});