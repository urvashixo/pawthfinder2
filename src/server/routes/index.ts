import { Router } from 'express';
import { ladderRouter } from './ladder';
import { sessionRouter } from './session';
import { guessRouter } from './guess';
import { hintRouter } from './hint';
import { leaderboardRouter } from './leaderboard';
import { examplesRouter } from './examples';

export function createApiRouter(): Router {
  const router = Router();

  // Mount route modules
  router.use('/ladder', ladderRouter);
  router.use('/session', sessionRouter);
  router.use('/guess', guessRouter);
  router.use('/hint', hintRouter);
  router.use('/leaderboard', leaderboardRouter);
  router.use('/examples', examplesRouter);

  // API info endpoint
  router.get('/', (req, res) => {
    res.json({
      name: 'Pawthfinder API',
      version: '1.0.0',
      endpoints: [
        'GET /api/ladder - Get current word ladder',
        'GET /api/session/:userId - Get player session',
        'POST /api/session - Save player session',
        'POST /api/guess - Submit word guess',
        'POST /api/hint - Request hint',
        'GET /api/leaderboard - Get leaderboard',
        'GET /api/examples - Get example data and demo scenarios'
      ]
    });
  });

  return router;
}