// Jest setup file for test configuration
// This file runs before each test suite

import '@testing-library/jest-dom';

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  // Uncomment to ignore specific console methods during tests
  // log: jest.fn(),
  // debug: jest.fn(),
  // info: jest.fn(),
  // warn: jest.fn(),
  // error: jest.fn(),
};

// Add polyfills for Node.js environment
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
}

// Add setImmediate polyfill for browser environment
if (typeof global.setImmediate === 'undefined') {
  (global as any).setImmediate = (callback: (...args: any[]) => void, ...args: any[]) => {
    return setTimeout(callback, 0, ...args);
  };
}

// Mock Redis Manager for tests
jest.mock('../src/server/redis', () => ({
  RedisManager: jest.fn().mockImplementation(() => ({
    getSession: jest.fn().mockResolvedValue(null),
    setSession: jest.fn().mockResolvedValue(true),
    updateSession: jest.fn().mockResolvedValue(true),
    addToLeaderboard: jest.fn().mockResolvedValue(true),
    getLeaderboard: jest.fn().mockResolvedValue([]),
    getCachedLadder: jest.fn().mockResolvedValue(null),
    setCachedLadder: jest.fn().mockResolvedValue(true),
    isConnected: jest.fn().mockReturnValue(true),
    disconnect: jest.fn().mockResolvedValue(undefined),
  })),
  createRedisManager: jest.fn().mockResolvedValue({
    getSession: jest.fn().mockResolvedValue(null),
    setSession: jest.fn().mockResolvedValue(true),
    updateSession: jest.fn().mockResolvedValue(true),
    addToLeaderboard: jest.fn().mockResolvedValue(true),
    getLeaderboard: jest.fn().mockResolvedValue([]),
    getCachedLadder: jest.fn().mockResolvedValue(null),
    setCachedLadder: jest.fn().mockResolvedValue(true),
    isConnected: jest.fn().mockReturnValue(true),
    disconnect: jest.fn().mockResolvedValue(undefined),
  }),
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn(),
};
(global as any).localStorage = localStorageMock;

// Mock performance API
global.performance = global.performance || {
  now: jest.fn(() => Date.now()),
  mark: jest.fn(),
  measure: jest.fn(),
};

// Setup for React Testing Library