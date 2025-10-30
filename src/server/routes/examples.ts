import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware';
import { MOCK_LADDERS } from '../data/mockLadders';
import { MOCK_SESSIONS } from '../data/mockSessions';
import { MOCK_LEADERBOARD, getLeaderboardStats } from '../data/mockLeaderboard';

export const examplesRouter = Router();

// GET /api/examples - Get all example data
examplesRouter.get('/', asyncHandler(async (req: Request, res: Response) => {
  const examples = {
    ladders: MOCK_LADDERS.map(ladder => ({
      id: ladder.id,
      startWord: ladder.startWord,
      endWord: ladder.endWord,
      difficulty: ladder.difficulty,
      wordCount: ladder.words.length
    })),
    sessions: MOCK_SESSIONS.map(session => ({
      userId: session.userId,
      ladderId: session.ladderId,
      progress: `${session.guesses.length}/${session.guesses.filter(g => g.correct).length} words`,
      score: session.totalScore,
      completed: !!session.completedAt
    })),
    leaderboard: MOCK_LEADERBOARD.slice(0, 5).map(entry => ({
      userId: entry.userId,
      score: entry.score,
      perfectGame: entry.perfectGame,
      hintsUsed: entry.hintsUsed
    })),
    stats: getLeaderboardStats()
  };
  
  res.json({
    message: 'Pawthfinder Example Data',
    description: 'Sample ladders, sessions, and leaderboard entries for testing',
    examples
  });
}));

// GET /api/examples/ladders - Get example ladders
examplesRouter.get('/ladders', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Example Word Ladders',
    count: MOCK_LADDERS.length,
    ladders: MOCK_LADDERS
  });
}));

// GET /api/examples/sessions - Get example sessions
examplesRouter.get('/sessions', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Example Game Sessions',
    count: MOCK_SESSIONS.length,
    sessions: MOCK_SESSIONS
  });
}));

// GET /api/examples/leaderboard - Get example leaderboard
examplesRouter.get('/leaderboard', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Example Leaderboard',
    count: MOCK_LEADERBOARD.length,
    stats: getLeaderboardStats(),
    entries: MOCK_LEADERBOARD
  });
}));

// GET /api/examples/demo-game - Get a complete demo game scenario
examplesRouter.get('/demo-game', asyncHandler(async (req: Request, res: Response) => {
  const demoLadder = MOCK_LADDERS.find(l => l.id === 'easy-001');
  const demoSession = MOCK_SESSIONS.find(s => s.ladderId === 'easy-001');
  
  if (!demoLadder || !demoSession) {
    res.status(404).json({ error: 'Demo data not found' });
    return;
  }
  
  res.json({
    message: 'Complete Demo Game',
    description: 'A full game example showing ladder, session, and scoring',
    demo: {
      ladder: demoLadder,
      session: demoSession,
      gameFlow: [
        { step: 1, action: 'Start game', result: `Begin ladder: ${demoLadder.startWord} → ${demoLadder.endWord}` },
        { step: 2, action: 'First guess', result: `${demoSession.guesses[0]?.word} (${demoSession.guesses[0]?.correct ? 'Correct' : 'Incorrect'})` },
        { step: 3, action: 'Continue playing', result: `Progress: ${demoSession.guesses.filter(g => g.correct).length}/${demoLadder.words.length} words` },
        { step: 4, action: 'Final score', result: `Total score: ${demoSession.totalScore}` }
      ]
    }
  });
}));

// POST /api/examples/reset - Reset all example data to defaults
examplesRouter.post('/reset', asyncHandler(async (req: Request, res: Response) => {
  // In a real app, this would reset the data stores
  // For now, just return a success message
  res.json({
    message: 'Example data reset to defaults',
    timestamp: new Date().toISOString(),
    note: 'In development mode, data resets on server restart'
  });
}));