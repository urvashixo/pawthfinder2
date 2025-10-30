// Scoring Constants
export const SCORING = {
  // Base word scores based on attempts
  FIRST_TRY_POINTS: 100,
  SECOND_THIRD_TRY_POINTS: 80,
  MULTIPLE_TRIES_POINTS: 60,
  
  // Penalties
  HINT_PENALTY: 20,
  INCORRECT_GUESS_PENALTY: 10,
  
  // Bonuses
  COMPLETION_BONUS: 500,
  PERFECT_GAME_BONUS: 1000,
  
  // Minimum score
  MINIMUM_SCORE: 0
} as const;

// Hint System Constants
export const HINTS = {
  MAX_HINTS_PER_WORD: 3,
  HINT_LEVELS: {
    FIRST_LETTER: 1,
    LENGTH: 2,
    DEFINITION: 3
  }
} as const;

// Game Configuration
export const GAME_CONFIG = {
  INTERMEDIATE_WORDS_COUNT: 10,
  CACHE_TTL_HOURS: 24,
  MAX_ATTEMPTS_TRACKING: 100 // Reasonable limit for attempt tracking
} as const;

// Redis Key Patterns
export const REDIS_KEYS = {
  SESSION_PREFIX: 'session:',
  LEADERBOARD: 'leaderboard',
  CACHE_LADDER_PREFIX: 'cache:ladder:'
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  LADDER: '/api/ladder',
  GUESS: '/api/guess',
  HINT: '/api/hint',
  LEADERBOARD: '/api/leaderboard',
  SESSION: '/api/session'
} as const;