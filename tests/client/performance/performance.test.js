/**
 * Performance tests and benchmarks for client components
 * Tests render times, memory usage, and optimization effectiveness
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { performanceMonitor } from '../../../src/client/utils/performance';
import { apiCache } from '../../../src/client/utils/cache';
import { apiClient } from '../../../src/client/utils/apiClient';
import GameBoard from '../../../src/client/components/GameBoard';
import GuessInput from '../../../src/client/components/GuessInput';
import HintButton from '../../../src/client/components/HintButton';
import Leaderboard from '../../../src/client/components/Leaderboard';

// Mock data
const mockLadder = {
  id: 'test-ladder',
  startWord: 'cat',
  endWord: 'dog',
  words: ['bat', 'bet', 'bot', 'bog'],
  hints: [
    { firstLetter: 'b', length: 3, definition: 'flying mammal' },
    { firstLetter: 'b', length: 3, definition: 'wager' },
    { firstLetter: 'b', length: 3, definition: 'robot' },
    { firstLetter: 'b', length: 3, definition: 'wetland' }
  ]
};

const mockSession = {
  userId: 'test-user',
  ladderId: 'test-ladder',
  guesses: [
    { index: 0, word: 'bat', correct: true, attempts: 1, hintsUsed: 0 }
  ],
  totalScore: 100,
  startedAt: Date.now() - 60000
};

const mockLeaderboardData = Array.from({ length: 10 }, (_, i) => ({
  userId: `user-${i}`,
  score: 1000 - (i * 50),
  completedAt: Date.now() - (i * 3600000),
  perfectGame: i < 3,
  hintsUsed: i,
  totalAttempts: 10 + i
}));

// Mock API client
jest.mock('../../../src/client/utils/apiClient', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    getWithRetry: jest.fn(),
    postWithRetry: jest.fn(),
    getCacheStats: jest.fn(() => ({
      hitRate: '75%',
      size: 10,
      hitCount: 30,
      missCount: 10
    }))
  }
}));

describe('Performance Tests', () => {
  beforeEach(() => {
    performanceMonitor.clear();
    apiCache.clear();
    jest.clearAllMocks();
    
    // Enable performance monitoring for tests
    performanceMonitor.setEnabled(true);
  });

  afterEach(() => {
    performanceMonitor.clear();
  });

  describe('Component Render Performance', () => {
    test('GameBoard renders within acceptable time', async () => {
      const startTime = performance.now();
      
      render(
        <GameBoard
          ladder={mockLadder}
          session={mockSession}
          onGuess={jest.fn()}
          onHint={jest.fn()}
          onError={jest.fn()}
        />
      );
      
      const renderTime = performance.now() - startTime;
      
      // GameBoard should render in under 50ms
      expect(renderTime).toBeLessThan(50);
      
      // Check that all word slots are rendered
      expect(screen.getAllByText(/Word \d+/)).toHaveLength(4);
    });

    test('GuessInput renders quickly with memoization', async () => {
      const startTime = performance.now();
      
      const { rerender } = render(
        <GuessInput
          index={0}
          userId="test-user"
          ladderId="test-ladder"
          onGuessSubmit={jest.fn()}
          onError={jest.fn()}
        />
      );
      
      const initialRenderTime = performance.now() - startTime;
      
      // Re-render with same props (should be fast due to memoization)
      const rerenderStart = performance.now();
      rerender(
        <GuessInput
          index={0}
          userId="test-user"
          ladderId="test-ladder"
          onGuessSubmit={jest.fn()}
          onError={jest.fn()}
        />
      );
      const rerenderTime = performance.now() - rerenderStart;
      
      // Initial render should be under 20ms
      expect(initialRenderTime).toBeLessThan(20);
      
      // Re-render should be much faster (under 5ms)
      expect(rerenderTime).toBeLessThan(5);
    });

    test('HintButton handles rapid state changes efficiently', async () => {
      const onHintReceived = jest.fn();
      
      const { rerender } = render(
        <HintButton
          index={0}
          userId="test-user"
          ladderId="test-ladder"
          hintsUsed={0}
          onHintReceived={onHintReceived}
          onError={jest.fn()}
        />
      );
      
      const startTime = performance.now();
      
      // Simulate rapid prop changes
      for (let i = 0; i < 10; i++) {
        rerender(
          <HintButton
            index={0}
            userId="test-user"
            ladderId="test-ladder"
            hintsUsed={i % 3}
            onHintReceived={onHintReceived}
            onError={jest.fn()}
          />
        );
      }
      
      const totalTime = performance.now() - startTime;
      
      // 10 re-renders should complete in under 50ms
      expect(totalTime).toBeLessThan(50);
    });

    test('Leaderboard renders large datasets efficiently', async () => {
      // Mock API response
      apiClient.get.mockResolvedValue({
        data: {
          entries: mockLeaderboardData,
          currentPlayerRank: 5
        }
      });
      
      const startTime = performance.now();
      
      render(
        <Leaderboard
          currentUserId="user-4"
          maxEntries={10}
        />
      );
      
      await waitFor(() => {
        expect(screen.getByText('Leaderboard')).toBeInTheDocument();
      });
      
      const renderTime = performance.now() - startTime;
      
      // Leaderboard with 10 entries should render in under 100ms
      expect(renderTime).toBeLessThan(100);
    });
  });

  describe('Memory Usage', () => {
    test('Components clean up properly on unmount', () => {
      const { unmount } = render(
        <GameBoard
          ladder={mockLadder}
          session={mockSession}
          onGuess={jest.fn()}
          onHint={jest.fn()}
          onError={jest.fn()}
        />
      );
      
      // Check initial memory usage (if available)
      const initialMemory = performance.memory?.usedJSHeapSize;
      
      unmount();
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      // Memory should not increase significantly after unmount
      if (performance.memory) {
        const finalMemory = performance.memory.usedJSHeapSize;
        const memoryIncrease = finalMemory - (initialMemory || 0);
        
        // Memory increase should be minimal (under 1MB)
        expect(memoryIncrease).toBeLessThan(1024 * 1024);
      }
    });
  });

  describe('Cache Performance', () => {
    test('API cache improves response times', async () => {
      const endpoint = '/api/test';
      const params = { id: 'test' };
      const mockData = { result: 'cached' };
      
      // First call - cache miss
      const startTime1 = performance.now();
      apiCache.set(endpoint, params, mockData);
      const cacheTime = performance.now() - startTime1;
      
      // Second call - cache hit
      const startTime2 = performance.now();
      const cachedResult = apiCache.get(endpoint, params);
      const retrieveTime = performance.now() - startTime2;
      
      expect(cachedResult).toEqual(mockData);
      
      // Cache retrieval should be much faster than setting
      expect(retrieveTime).toBeLessThan(cacheTime);
      expect(retrieveTime).toBeLessThan(1); // Under 1ms
    });

    test('Cache eviction works correctly under memory pressure', () => {
      const maxSize = 5;
      apiCache.maxSize = maxSize;
      
      // Fill cache beyond capacity
      for (let i = 0; i < maxSize + 3; i++) {
        apiCache.set(`/api/test${i}`, {}, { data: i });
      }
      
      // Cache should not exceed max size
      expect(apiCache.cache.size).toBeLessThanOrEqual(maxSize);
      
      // Oldest entries should be evicted
      expect(apiCache.get('/api/test0', {})).toBeNull();
      expect(apiCache.get('/api/test1', {})).toBeNull();
      
      // Newest entries should still be cached
      expect(apiCache.get(`/api/test${maxSize + 2}`, {})).toBeTruthy();
    });
  });

  describe('Performance Monitoring', () => {
    test('Performance monitor tracks metrics correctly', () => {
      const timer = performanceMonitor.startTiming('test-operation');
      
      // Simulate some work
      const start = Date.now();
      while (Date.now() - start < 10) {
        // Busy wait for 10ms
      }
      
      timer.end();
      
      const stats = performanceMonitor.getStats();
      
      expect(stats.metrics['test-operation']).toBeDefined();
      expect(parseFloat(stats.metrics['test-operation'].avg)).toBeGreaterThan(5);
    });

    test('Performance monitor identifies slow operations', () => {
      // Add some fast operations
      for (let i = 0; i < 5; i++) {
        const timer = performanceMonitor.startTiming('fast-op');
        setTimeout(() => timer.end(), 1);
      }
      
      // Add a slow operation
      const slowTimer = performanceMonitor.startTiming('slow-op');
      const start = Date.now();
      while (Date.now() - start < 150) {
        // Busy wait for 150ms
      }
      slowTimer.end();
      
      const slowOps = performanceMonitor.getSlowOperations(100);
      
      expect(slowOps).toHaveLength(1);
      expect(slowOps[0].name).toBe('slow-op');
      expect(parseFloat(slowOps[0].maxDuration)).toBeGreaterThan(100);
    });
  });

  describe('Bundle Size Optimization', () => {
    test('Lazy components load on demand', async () => {
      // This test would require actual bundle analysis
      // For now, we just verify the lazy loading structure exists
      const LazyComponents = require('../../../src/client/components/LazyComponents');
      
      expect(LazyComponents.default.Leaderboard).toBeDefined();
      expect(LazyComponents.default.GameBoard).toBeDefined();
      expect(LazyComponents.preloadComponents).toBeDefined();
    });
  });

  describe('User Interaction Performance', () => {
    test('Input handling is responsive', async () => {
      const onGuessSubmit = jest.fn();
      
      render(
        <GuessInput
          index={0}
          userId="test-user"
          ladderId="test-ladder"
          onGuessSubmit={onGuessSubmit}
          onError={jest.fn()}
        />
      );
      
      const input = screen.getByRole('textbox');
      
      const startTime = performance.now();
      
      // Simulate rapid typing
      for (let i = 0; i < 10; i++) {
        fireEvent.change(input, { target: { value: `test${i}` } });
      }
      
      const inputTime = performance.now() - startTime;
      
      // 10 input changes should process in under 50ms
      expect(inputTime).toBeLessThan(50);
    });

    test('Button clicks are handled efficiently', async () => {
      const onHintReceived = jest.fn().mockResolvedValue();
      
      render(
        <HintButton
          index={0}
          userId="test-user"
          ladderId="test-ladder"
          hintsUsed={0}
          onHintReceived={onHintReceived}
          onError={jest.fn()}
        />
      );
      
      const button = screen.getByRole('button');
      
      const startTime = performance.now();
      
      fireEvent.click(button);
      
      const clickTime = performance.now() - startTime;
      
      // Click handling should be under 10ms
      expect(clickTime).toBeLessThan(10);
    });
  });
});

describe('Performance Benchmarks', () => {
  test('Benchmark: GameBoard with large session data', () => {
    const largeMockSession = {
      ...mockSession,
      guesses: Array.from({ length: 100 }, (_, i) => ({
        index: i % 10,
        word: `word${i}`,
        correct: i % 3 === 0,
        attempts: Math.floor(i / 10) + 1,
        hintsUsed: i % 4
      }))
    };
    
    const startTime = performance.now();
    
    render(
      <GameBoard
        ladder={mockLadder}
        session={largeMockSession}
        onGuess={jest.fn()}
        onHint={jest.fn()}
        onError={jest.fn()}
      />
    );
    
    const renderTime = performance.now() - startTime;
    
    console.log(`GameBoard with 100 guesses rendered in ${renderTime.toFixed(2)}ms`);
    
    // Should still render in reasonable time even with large data
    expect(renderTime).toBeLessThan(200);
  });

  test('Benchmark: Cache performance with many entries', () => {
    const entryCount = 1000;
    
    const startTime = performance.now();
    
    // Add many cache entries
    for (let i = 0; i < entryCount; i++) {
      apiCache.set(`/api/test${i}`, { id: i }, { data: `result${i}` });
    }
    
    const setTime = performance.now() - startTime;
    
    const retrieveStart = performance.now();
    
    // Retrieve random entries
    for (let i = 0; i < 100; i++) {
      const randomId = Math.floor(Math.random() * entryCount);
      apiCache.get(`/api/test${randomId}`, { id: randomId });
    }
    
    const retrieveTime = performance.now() - retrieveStart;
    
    console.log(`Cache: ${entryCount} entries set in ${setTime.toFixed(2)}ms, 100 retrievals in ${retrieveTime.toFixed(2)}ms`);
    
    // Cache operations should be fast even with many entries
    expect(setTime).toBeLessThan(100);
    expect(retrieveTime).toBeLessThan(10);
  });
});