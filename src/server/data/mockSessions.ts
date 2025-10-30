import { GameSession } from '../../shared/types';

/**
 * Mock session data for testing and development
 */

export const MOCK_SESSIONS: GameSession[] = [
  {
    userId: 'demo-user-1',
    ladderId: 'daily-001',
    guesses: [
      { index: 0, word: 'BAT', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 1, word: 'BAD', correct: true, attempts: 2, hintsUsed: 1 },
      { index: 2, word: 'BED', correct: true, attempts: 1, hintsUsed: 0 }
    ],
    totalScore: 285, // High score for good performance
    startedAt: Date.now() - 1800000, // 30 minutes ago
    completedAt: undefined
  },
  {
    userId: 'demo-user-2',
    ladderId: 'easy-001',
    guesses: [
      { index: 0, word: 'SUN', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 1, word: 'SIN', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 2, word: 'SIP', correct: true, attempts: 3, hintsUsed: 2 },
      { index: 3, word: 'TIP', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 4, word: 'TOP', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 5, word: 'TOT', correct: true, attempts: 2, hintsUsed: 1 },
      { index: 6, word: 'COT', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 7, word: 'COG', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 8, word: 'SOG', correct: true, attempts: 4, hintsUsed: 2 },
      { index: 9, word: 'SIT', correct: true, attempts: 1, hintsUsed: 0 }
    ],
    totalScore: 820, // Perfect game completion
    startedAt: Date.now() - 3600000, // 1 hour ago
    completedAt: Date.now() - 3300000 // Completed 55 minutes ago
  },
  {
    userId: 'demo-user-3',
    ladderId: 'medium-001',
    guesses: [
      { index: 0, word: 'MOVE', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 1, word: 'MORE', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 2, word: 'WORE', correct: true, attempts: 2, hintsUsed: 1 }
    ],
    totalScore: 190,
    startedAt: Date.now() - 900000, // 15 minutes ago
    completedAt: undefined
  }
];

/**
 * Get a session by user ID and ladder ID
 */
export function getMockSession(userId: string, ladderId?: string): GameSession | null {
  return MOCK_SESSIONS.find(session => 
    session.userId === userId && 
    (!ladderId || session.ladderId === ladderId)
  ) || null;
}

/**
 * Get all sessions for a user
 */
export function getUserSessions(userId: string): GameSession[] {
  return MOCK_SESSIONS.filter(session => session.userId === userId);
}

/**
 * Get all sessions for a ladder
 */
export function getLadderSessions(ladderId: string): GameSession[] {
  return MOCK_SESSIONS.filter(session => session.ladderId === ladderId);
}

/**
 * Add or update a session
 */
export function setMockSession(session: GameSession): boolean {
  const existingIndex = MOCK_SESSIONS.findIndex(s => 
    s.userId === session.userId && s.ladderId === session.ladderId
  );
  
  if (existingIndex >= 0) {
    MOCK_SESSIONS[existingIndex] = session;
  } else {
    MOCK_SESSIONS.push(session);
  }
  
  return true;
}