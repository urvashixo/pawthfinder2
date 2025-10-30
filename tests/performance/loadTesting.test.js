/**
 * Performance and Load Testing for Concurrent Users
 * Tests system performance under various load conditions
 */

import { performance } from 'perf_hooks';
import { mockApiClient } from '../fixtures/mockApiClient';
import { testLadders, performanceTestData } from '../fixtures/testData';

// Mock the API client for performance testing
jest.mock('../../src/client/utils/apiClient', () => mockApiClient);

describe('Performance and Load Testing', () => {
  beforeEach(() => {
    mockApiClient.reset();
    mockApiClient.setLadder(testLadders.easy);
  });

  describe('Single User Performance', () => {
    test('should handle ladder fetching within performance threshold', async () => {
      const startTime = performance.now();
      
      await mockApiClient.fetchLadder('test-ladder-easy');
      
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      expect(responseTime).toBeLessThan(performanceTestData.expectedResponseTime);
    });

    test('should handle guess submission within performance threshold', async () => {
      const startTime = performance.now();
      
      await mockApiClient.submitGuess({
        ladderId: 'test-ladder-easy',
        index: 0,
        word: 'BAT'
      });
      
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      expect(responseTime).toBeLessThan(performanceTestData.expectedResponseTime);
    });

    test('should handle hint requests within performance threshold', async () => {
      const startTime = performance.now();
      
      await mockApiClient.requestHint({
        ladderId: 'test-ladder-easy',
        index: 0,
        hintLevel: 1
      });
      
      const endTime = performance.now();
      const responseTime = endTime - startTime;
      
      expect(responseTime).toBeLessThan(performanceTestData.expectedResponseTime);
    });
  });

  describe('Concurrent User Load Testing', () => {
    performanceTestData.concurrentUsers.forEach(userCount => {
      test(`should handle ${userCount} concurrent users fetching ladders`, async () => {
        const promises = [];
        const startTime = performance.now();
        
        // Create concurrent requests
        for (let i = 0; i < userCount; i++) {
          promises.push(mockApiClient.fetchLadder(`test-ladder-easy-${i}`));
        }
        
        // Wait for all requests to complete
        const results = await Promise.allSettled(promises);
        
        const endTime = performance.now();
        const totalTime = endTime - startTime;
        const averageResponseTime = totalTime / userCount;
        
        // Check that most requests succeeded
        const successfulRequests = results.filter(r => r.status === 'fulfilled').length;
        const successRate = successfulRequests / userCount;
        
        expect(successRate).toBeGreaterThan(0.95); // 95% success rate
        expect(averageResponseTime).toBeLessThan(performanceTestData.expectedResponseTime * 2);
      }, 10000); // 10 second timeout
    });

    test('should handle concurrent guess submissions without data corruption', async () => {
      const userCount = 10;
      const promises = [];
      
      // Setup sessions for each user
      for (let i = 0; i < userCount; i++) {
        mockApiClient.setSession({
          userId: `user-${i}`,
          ladderId: 'test-ladder-easy',
          guesses: [],
          totalScore: 0
        });
      }
      
      // Submit concurrent guesses
      for (let i = 0; i < userCount; i++) {
        promises.push(mockApiClient.submitGuess({
          userId: `user-${i}`,
          ladderId: 'test-ladder-easy',
          index: 0,
          word: 'BAT'
        }));
      }
      
      const results = await Promise.allSettled(promises);
      
      // All requests should succeed
      const successfulRequests = results.filter(r => r.status === 'fulfilled').length;
      expect(successfulRequests).toBe(userCount);
      
      // Each result should be correct
      results.forEach(result => {
        if (result.status === 'fulfilled') {
          expect(result.value.correct).toBe(true);
          expect(result.value.score).toBe(100);
        }
      });
    });

    test('should handle concurrent leaderboard submissions', async () => {
      const userCount = 25;
      const promises = [];
      
      // Submit concurrent scores
      for (let i = 0; i < userCount; i++) {
        mockApiClient.setCurrentPlayer(`user-${i}`);
        promises.push(mockApiClient.submitScore({
          score: 2000 + i * 10, // Different scores for ranking
          perfectGame: false,
          hintsUsed: i % 5,
          totalAttempts: 10 + i
        }));
      }
      
      const results = await Promise.allSettled(promises);
      
      // All submissions should succeed
      const successfulRequests = results.filter(r => r.status === 'fulfilled').length;
      expect(successfulRequests).toBe(userCount);
      
      // Verify leaderboard integrity
      const leaderboard = await mockApiClient.fetchLeaderboard();
      expect(leaderboard.length).toBe(userCount);
      
      // Verify proper ranking (highest scores first)
      for (let i = 1; i < leaderboard.length; i++) {
        expect(leaderboard[i-1].score).toBeGreaterThanOrEqual(leaderboard[i].score);
      }
    });
  });

  describe('Memory Usage Testing', () => {
    test('should not cause memory leaks with repeated operations', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Perform many operations
      for (let i = 0; i < 1000; i++) {
        await mockApiClient.fetchLadder('test-ladder-easy');
        await mockApiClient.submitGuess({
          ladderId: 'test-ladder-easy',
          index: i % 10,
          word: `word${i}`
        });
        
        // Force garbage collection periodically
        if (i % 100 === 0 && global.gc) {
          global.gc();
        }
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be reasonable (less than threshold)
      expect(memoryIncrease).toBeLessThan(performanceTestData.memoryThreshold);
    });

    test('should handle large session data efficiently', async () => {
      const largeSession = {
        userId: 'test-user',
        ladderId: 'test-ladder-easy',
        guesses: Array(1000).fill(null).map((_, i) => ({
          index: i % 10,
          word: `word${i}`,
          correct: i % 2 === 0,
          attempts: Math.floor(i / 10) + 1,
          hintsUsed: i % 3
        })),
        totalScore: 50000
      };
      
      const startTime = performance.now();
      mockApiClient.setSession(largeSession);
      const session = await mockApiClient.fetchSession('test-user');
      const endTime = performance.now();
      
      expect(endTime - startTime).toBeLessThan(100); // Should handle large data quickly
      expect(session.guesses.length).toBe(1000);
    });
  });

  describe('Stress Testing', () => {
    test('should handle rapid successive requests from single user', async () => {
      const requestCount = 100;
      const promises = [];
      
      const startTime = performance.now();
      
      // Rapid fire requests
      for (let i = 0; i < requestCount; i++) {
        promises.push(mockApiClient.submitGuess({
          ladderId: 'test-ladder-easy',
          index: i % 10,
          word: `word${i}`
        }));
      }
      
      const results = await Promise.allSettled(promises);
      const endTime = performance.now();
      
      const totalTime = endTime - startTime;
      const requestsPerSecond = (requestCount / totalTime) * 1000;
      
      // Should handle reasonable throughput
      expect(requestsPerSecond).toBeGreaterThan(50); // At least 50 requests/second
      
      // Most requests should succeed
      const successRate = results.filter(r => r.status === 'fulfilled').length / requestCount;
      expect(successRate).toBeGreaterThan(0.9); // 90% success rate
    });

    test('should handle mixed operation types under load', async () => {
      const operationCount = 200;
      const promises = [];
      
      for (let i = 0; i < operationCount; i++) {
        const operationType = i % 4;
        
        switch (operationType) {
          case 0:
            promises.push(mockApiClient.fetchLadder('test-ladder-easy'));
            break;
          case 1:
            promises.push(mockApiClient.submitGuess({
              ladderId: 'test-ladder-easy',
              index: i % 10,
              word: `word${i}`
            }));
            break;
          case 2:
            promises.push(mockApiClient.requestHint({
              ladderId: 'test-ladder-easy',
              index: i % 10,
              hintLevel: (i % 3) + 1
            }));
            break;
          case 3:
            promises.push(mockApiClient.fetchLeaderboard());
            break;
        }
      }
      
      const startTime = performance.now();
      const results = await Promise.allSettled(promises);
      const endTime = performance.now();
      
      const totalTime = endTime - startTime;
      const successRate = results.filter(r => r.status === 'fulfilled').length / operationCount;
      
      expect(successRate).toBeGreaterThan(0.85); // 85% success rate for mixed operations
      expect(totalTime).toBeLessThan(10000); // Should complete within 10 seconds
    });
  });

  describe('Error Handling Under Load', () => {
    test('should gracefully handle errors during high load', async () => {
      const requestCount = 50;
      const promises = [];
      
      // Enable intermittent errors
      let errorToggle = false;
      const originalSubmitGuess = mockApiClient.submitGuess;
      mockApiClient.submitGuess = jest.fn(async (data) => {
        errorToggle = !errorToggle;
        if (errorToggle) {
          throw new Error('Simulated error');
        }
        return originalSubmitGuess.call(mockApiClient, data);
      });
      
      // Submit requests with intermittent errors
      for (let i = 0; i < requestCount; i++) {
        promises.push(
          mockApiClient.submitGuess({
            ladderId: 'test-ladder-easy',
            index: i % 10,
            word: `word${i}`
          }).catch(error => ({ error: error.message }))
        );
      }
      
      const results = await Promise.allSettled(promises);
      
      // Should handle errors gracefully without crashing
      expect(results.length).toBe(requestCount);
      
      const errors = results.filter(r => 
        r.status === 'fulfilled' && r.value.error
      ).length;
      
      const successes = results.filter(r => 
        r.status === 'fulfilled' && !r.value.error
      ).length;
      
      // Should have roughly half errors and half successes
      expect(errors).toBeGreaterThan(requestCount * 0.3);
      expect(successes).toBeGreaterThan(requestCount * 0.3);
      
      // Restore original function
      mockApiClient.submitGuess = originalSubmitGuess;
    });
  });

  describe('Resource Cleanup', () => {
    test('should properly clean up resources after operations', async () => {
      const operationCount = 100;
      
      // Perform operations that might create resources
      for (let i = 0; i < operationCount; i++) {
        await mockApiClient.fetchLadder('test-ladder-easy');
        mockApiClient.setSession({
          userId: `temp-user-${i}`,
          ladderId: 'test-ladder-easy',
          guesses: [],
          totalScore: 0
        });
      }
      
      // Reset should clean up all resources
      mockApiClient.reset();
      
      // Verify cleanup
      expect(mockApiClient._state.session).toBeNull();
      expect(mockApiClient._state.ladder).toBeNull();
      expect(mockApiClient._state.leaderboard).toEqual([]);
    });
  });
});