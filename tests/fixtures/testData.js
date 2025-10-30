/**
 * Test Data Fixtures for Consistent Testing
 * Provides standardized test data for all test suites
 */

export const testLadders = {
  easy: {
    id: 'test-ladder-easy',
    startWord: 'CAT',
    endWord: 'DOG',
    words: ['BAT', 'BAD', 'BED', 'BEG', 'BIG', 'DIG', 'DIM', 'DOM', 'DON', 'DOG'],
    hints: [
      { firstLetter: 'B', length: 3, definition: 'Flying mammal' },
      { firstLetter: 'B', length: 3, definition: 'Not good' },
      { firstLetter: 'B', length: 3, definition: 'Place to sleep' },
      { firstLetter: 'B', length: 3, definition: 'To ask for money' },
      { firstLetter: 'B', length: 3, definition: 'Large in size' },
      { firstLetter: 'D', length: 3, definition: 'To excavate' },
      { firstLetter: 'D', length: 3, definition: 'Not bright' },
      { firstLetter: 'D', length: 3, definition: 'A title of respect' },
      { firstLetter: 'D', length: 3, definition: 'To put on' },
      { firstLetter: 'D', length: 3, definition: 'Canine pet' }
    ],
    difficulty: 'easy',
    createdAt: Date.now() - 86400000 // 1 day ago
  },

  medium: {
    id: 'test-ladder-medium',
    startWord: 'COLD',
    endWord: 'WARM',
    words: ['CORD', 'WORD', 'WORK', 'WORM', 'WORN', 'WARN', 'WART', 'WANT', 'WAND', 'WARM'],
    hints: [
      { firstLetter: 'C', length: 4, definition: 'String or rope' },
      { firstLetter: 'W', length: 4, definition: 'Unit of language' },
      { firstLetter: 'W', length: 4, definition: 'Labor or job' },
      { firstLetter: 'W', length: 4, definition: 'Small crawling creature' },
      { firstLetter: 'W', length: 4, definition: 'Used or damaged' },
      { firstLetter: 'W', length: 4, definition: 'To alert or caution' },
      { firstLetter: 'W', length: 4, definition: 'Skin growth' },
      { firstLetter: 'W', length: 4, definition: 'To desire' },
      { firstLetter: 'W', length: 4, definition: 'Magic stick' },
      { firstLetter: 'W', length: 4, definition: 'Not cold' }
    ],
    difficulty: 'medium',
    createdAt: Date.now() - 43200000 // 12 hours ago
  },

  hard: {
    id: 'test-ladder-hard',
    startWord: 'LOVE',
    endWord: 'HATE',
    words: ['MOVE', 'MOTE', 'MATE', 'MATS', 'HATS', 'HITS', 'HITE', 'HATE', 'GATE', 'LATE'],
    hints: [
      { firstLetter: 'M', length: 4, definition: 'To change position' },
      { firstLetter: 'M', length: 4, definition: 'Speck of dust' },
      { firstLetter: 'M', length: 4, definition: 'Partner or friend' },
      { firstLetter: 'M', length: 4, definition: 'Floor coverings' },
      { firstLetter: 'H', length: 4, definition: 'Head coverings' },
      { firstLetter: 'H', length: 4, definition: 'Strikes or successes' },
      { firstLetter: 'H', length: 4, definition: 'Archaic form of height' },
      { firstLetter: 'H', length: 4, definition: 'Strong dislike' },
      { firstLetter: 'G', length: 4, definition: 'Entrance or barrier' },
      { firstLetter: 'L', length: 4, definition: 'Not on time' }
    ],
    difficulty: 'hard',
    createdAt: Date.now() - 21600000 // 6 hours ago
  }
};

export const testSessions = {
  new: {
    userId: 'test-user-123',
    ladderId: 'test-ladder-easy',
    guesses: [],
    totalScore: 0,
    startedAt: Date.now(),
    completedAt: null
  },

  partial: {
    userId: 'test-user-456',
    ladderId: 'test-ladder-medium',
    guesses: [
      { index: 0, word: 'CORD', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 1, word: 'WORD', correct: true, attempts: 2, hintsUsed: 1 },
      { index: 2, word: '', correct: false, attempts: 0, hintsUsed: 0 }
    ],
    totalScore: 160, // 100 + (80-20)
    startedAt: Date.now() - 1800000, // 30 minutes ago
    completedAt: null
  },

  completed: {
    userId: 'test-user-789',
    ladderId: 'test-ladder-easy',
    guesses: [
      { index: 0, word: 'BAT', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 1, word: 'BAD', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 2, word: 'BED', correct: true, attempts: 2, hintsUsed: 0 },
      { index: 3, word: 'BEG', correct: true, attempts: 1, hintsUsed: 1 },
      { index: 4, word: 'BIG', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 5, word: 'DIG', correct: true, attempts: 3, hintsUsed: 0 },
      { index: 6, word: 'DIM', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 7, word: 'DOM', correct: true, attempts: 1, hintsUsed: 2 },
      { index: 8, word: 'DON', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 9, word: 'DOG', correct: true, attempts: 1, hintsUsed: 0 }
    ],
    totalScore: 1220, // Complex calculation with various attempts and hints
    startedAt: Date.now() - 3600000, // 1 hour ago
    completedAt: Date.now() - 600000 // 10 minutes ago
  },

  perfectGame: {
    userId: 'test-user-perfect',
    ladderId: 'test-ladder-easy',
    guesses: testLadders.easy.words.map((word, index) => ({
      index,
      word,
      correct: true,
      attempts: 1,
      hintsUsed: 0
    })),
    totalScore: 2500, // 10*100 + 500 + 1000
    startedAt: Date.now() - 1200000, // 20 minutes ago
    completedAt: Date.now() - 300000 // 5 minutes ago
  }
};

export const testLeaderboard = [
  { userId: 'champion', score: 2500, rank: 1, completedAt: Date.now() - 86400000, perfectGame: true, hintsUsed: 0, totalAttempts: 10 },
  { userId: 'runner-up', score: 2200, rank: 2, completedAt: Date.now() - 43200000, perfectGame: false, hintsUsed: 2, totalAttempts: 12 },
  { userId: 'third-place', score: 1800, rank: 3, completedAt: Date.now() - 21600000, perfectGame: false, hintsUsed: 5, totalAttempts: 18 },
  { userId: 'fourth-place', score: 1650, rank: 4, completedAt: Date.now() - 10800000, perfectGame: false, hintsUsed: 3, totalAttempts: 15 },
  { userId: 'fifth-place', score: 1400, rank: 5, completedAt: Date.now() - 7200000, perfectGame: false, hintsUsed: 8, totalAttempts: 25 }
];

export const testApiResponses = {
  ladder: {
    success: testLadders.easy,
    error: { error: { code: 'LADDER_NOT_FOUND', message: 'Ladder not found', details: {} } }
  },

  guess: {
    correct: { correct: true, similarity: 1.0, score: 100, attempts: 1 },
    incorrect: { correct: false, similarity: 0.3, score: -10, attempts: 2 },
    close: { correct: false, similarity: 0.8, score: -10, attempts: 1 }
  },

  hint: {
    firstLetter: { level: 1, type: 'firstLetter', text: 'B', pointsDeducted: 20 },
    length: { level: 2, type: 'length', text: '3 letters', pointsDeducted: 20 },
    definition: { level: 3, type: 'definition', text: 'Flying mammal', pointsDeducted: 20 }
  },

  session: {
    new: testSessions.new,
    restored: testSessions.partial,
    error: { error: { code: 'SESSION_NOT_FOUND', message: 'Session not found', details: {} } }
  },

  leaderboard: {
    success: testLeaderboard,
    empty: [],
    error: { error: { code: 'LEADERBOARD_ERROR', message: 'Failed to fetch leaderboard', details: {} } }
  }
};

export const testUsers = {
  newPlayer: { userId: 'new-player-001', sessionId: null },
  returningPlayer: { userId: 'returning-player-002', sessionId: 'session-002' },
  championPlayer: { userId: 'champion', sessionId: 'session-champion' }
};

export const scoringTestCases = [
  {
    name: 'Perfect Game',
    attempts: Array(10).fill(1),
    hintsUsed: Array(10).fill(0),
    incorrectGuesses: 0,
    expectedScore: 2500,
    expectedBonuses: { completion: 500, perfect: 1000 }
  },
  {
    name: 'Good Game with Some Hints',
    attempts: [1, 1, 2, 1, 3, 1, 1, 2, 1, 1],
    hintsUsed: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    incorrectGuesses: 3,
    expectedScore: 1340,
    expectedBonuses: { completion: 500, perfect: 0 }
  },
  {
    name: 'Challenging Game',
    attempts: [3, 4, 2, 5, 1, 3, 2, 4, 1, 2],
    hintsUsed: [1, 2, 0, 3, 0, 1, 1, 2, 0, 0],
    incorrectGuesses: 15,
    expectedScore: 1050,
    expectedBonuses: { completion: 500, perfect: 0 }
  },
  {
    name: 'Minimum Score Game',
    attempts: Array(10).fill(10),
    hintsUsed: Array(10).fill(3),
    incorrectGuesses: 50,
    expectedScore: 0,
    expectedBonuses: { completion: 500, perfect: 0 }
  }
];

export const errorTestCases = [
  {
    name: 'Network Error',
    type: 'network',
    message: 'Network request failed',
    recoverable: true
  },
  {
    name: 'Server Error',
    type: 'server',
    message: 'Internal server error',
    recoverable: true
  },
  {
    name: 'Validation Error',
    type: 'validation',
    message: 'Invalid word format',
    recoverable: false
  },
  {
    name: 'Session Expired',
    type: 'session',
    message: 'Session has expired',
    recoverable: true
  }
];

export const performanceTestData = {
  concurrentUsers: [1, 5, 10, 25, 50, 100],
  testDuration: 30000, // 30 seconds
  expectedResponseTime: 200, // 200ms
  expectedThroughput: 100, // requests per second
  memoryThreshold: 100 * 1024 * 1024, // 100MB
  cpuThreshold: 80 // 80% CPU usage
};