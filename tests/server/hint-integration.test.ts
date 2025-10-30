import request from 'supertest';
import express from 'express';
import { hintRouter } from '../../src/server/routes/hint';
import { createRedisManager } from '../../src/server/redis';
import { getMockLadder } from '../../src/server/data/mockLadders';
import { HintType, GameSession } from '../../src/shared/types';
import { SCORING_CONSTANTS } from '../../src/shared/scoring';

// Mock dependencies
jest.mock('../../src/server/redis');
jest.mock('../../src/server/data/mockLadders');

const mockCreateRedisManager = createRedisManager as jest.MockedFunction<typeof createRedisManager>;
const mockGetMockLadder = getMockLadder as jest.MockedFunction<typeof getMockLadder>;

describe('Hint API Integration Tests', () => {
  let app: express.Application;
  let mockRedisManager: any;

  const mockLadder = {
    id: 'test-ladder',
    startWord: 'CAT',
    endWord: 'DOG',
    words: ['BAT', 'BAD', 'BED', 'BID', 'BIG', 'BOG', 'COG', 'COD', 'ROD', 'LOG'],
    hints: [
      { firstLetter: 'B', length: 3, definition: 'Flying mammal' },
      { firstLetter: 'B', length: 3, definition: 'Not good' },
      { firstLetter: 'B', length: 3, definition: 'Place to sleep' },
      { firstLetter: 'B', length: 3, definition: 'An offer at auction' },
      { firstLetter: 'B', length: 3, definition: 'Large in size' },
      { firstLetter: 'B', length: 3, definition: 'Wetland area' },
      { firstLetter: 'C', length: 3, definition: 'Gear tooth' },
      { firstLetter: 'C', length: 3, definition: 'Type of fish' },
      { firstLetter: 'R', length: 3, definition: 'Fishing pole' },
      { firstLetter: 'L', length: 3, definition: 'Piece of wood' }
    ],
    difficulty: 'medium',
    createdAt: Date.now()
  };

  const mockContext = {
    redis: {},
    userId: 'test-user'
  };

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Create mock Redis manager
    mockRedisManager = {
      getSession: jest.fn(),
      setSession: jest.fn()
    };

    mockCreateRedisManager.mockReturnValue(mockRedisManager);
    mockGetMockLadder.mockReturnValue(mockLadder);

    // Create minimal Express app for testing
    app = express();
    app.use(express.json());
    
    // Add context middleware
    app.use((req: any, res: any, next: any) => {
      req.context = mockContext;
      next();
    });
    
    // Mount the hint router
    app.use('/api/hint', hintRouter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Progressive Hint System', () => {
    it('should provide progressive hints in correct order', async () => {
      let session: GameSession = {
        userId: 'test-user',
        ladderId: 'test-ladder',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      // Mock session updates
      mockRedisManager.getSession.mockImplementation(() => Promise.resolve(session));
      mockRedisManager.setSession.mockImplementation((updatedSession: GameSession) => {
        session = updatedSession;
        return Promise.resolve(true);
      });

      // Request first hint (first letter)
      const hint1Response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(hint1Response.status).toBe(200);
      expect(hint1Response.body).toEqual({
        level: 1,
        type: HintType.FIRST_LETTER,
        text: 'B',
        pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
      });

      // Verify session was updated
      expect(session.guesses).toHaveLength(1);
      expect(session.guesses[0].hintsUsed).toBe(1);

      // Request second hint (length)
      const hint2Response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(hint2Response.status).toBe(200);
      expect(hint2Response.body).toEqual({
        level: 2,
        type: HintType.LENGTH,
        text: '3 letters',
        pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
      });

      // Verify session was updated
      expect(session.guesses[0].hintsUsed).toBe(2);

      // Request third hint (definition)
      const hint3Response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(hint3Response.status).toBe(200);
      expect(hint3Response.body).toEqual({
        level: 3,
        type: HintType.DEFINITION,
        text: 'Flying mammal',
        pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
      });

      // Verify session was updated
      expect(session.guesses[0].hintsUsed).toBe(3);

      // Request fourth hint should fail
      const hint4Response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(hint4Response.status).toBe(400);
      expect(hint4Response.body.error.code).toBe('MAX_HINTS_REACHED');
    });

    it('should allow specific hint level requests', async () => {
      let session: GameSession = {
        userId: 'test-user',
        ladderId: 'test-ladder',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockImplementation(() => Promise.resolve(session));
      mockRedisManager.setSession.mockImplementation((updatedSession: GameSession) => {
        session = updatedSession;
        return Promise.resolve(true);
      });

      // Request definition hint directly (level 3)
      const response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0,
          hintLevel: 3
        });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        level: 3,
        type: HintType.DEFINITION,
        text: 'Flying mammal',
        pointsDeducted: SCORING_CONSTANTS.HINT_PENALTY
      });

      // Verify session tracks this as first hint used
      expect(session.guesses[0].hintsUsed).toBe(1);
    });
  });

  describe('Multi-Word Hint Tracking', () => {
    it('should track hints independently for different words', async () => {
      let session: GameSession = {
        userId: 'test-user',
        ladderId: 'test-ladder',
        guesses: [],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockImplementation(() => Promise.resolve(session));
      mockRedisManager.setSession.mockImplementation((updatedSession: GameSession) => {
        session = updatedSession;
        return Promise.resolve(true);
      });

      // Request hint for word 0
      const hint1Response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(hint1Response.status).toBe(200);
      expect(hint1Response.body.level).toBe(1);

      // Request hint for word 2
      const hint2Response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 2
        });

      expect(hint2Response.status).toBe(200);
      expect(hint2Response.body.level).toBe(1);
      expect(hint2Response.body.text).toBe('B'); // First letter of BED

      // Verify both words have independent hint tracking
      expect(session.guesses).toHaveLength(2);
      expect(session.guesses.find(g => g.index === 0)?.hintsUsed).toBe(1);
      expect(session.guesses.find(g => g.index === 2)?.hintsUsed).toBe(1);

      // Request second hint for word 0
      const hint3Response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(hint3Response.status).toBe(200);
      expect(hint3Response.body.level).toBe(2);

      // Verify word 0 has 2 hints, word 2 still has 1
      expect(session.guesses.find(g => g.index === 0)?.hintsUsed).toBe(2);
      expect(session.guesses.find(g => g.index === 2)?.hintsUsed).toBe(1);
    });
  });

  describe('Hint Integration with Game Flow', () => {
    it('should work with existing guess attempts', async () => {
      // Start with a session that has some guess attempts but no correct answers
      let session: GameSession = {
        userId: 'test-user',
        ladderId: 'test-ladder',
        guesses: [{
          index: 0,
          word: '',
          correct: false,
          attempts: 2,
          hintsUsed: 0
        }],
        totalScore: 0,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockImplementation(() => Promise.resolve(session));
      mockRedisManager.setSession.mockImplementation((updatedSession: GameSession) => {
        session = updatedSession;
        return Promise.resolve(true);
      });

      // Request hint
      const response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(response.status).toBe(200);
      expect(response.body.level).toBe(1);

      // Verify existing attempts are preserved
      expect(session.guesses[0].attempts).toBe(2);
      expect(session.guesses[0].hintsUsed).toBe(1);
      expect(session.guesses[0].correct).toBe(false);
    });

    it('should prevent hints for already solved words', async () => {
      const session: GameSession = {
        userId: 'test-user',
        ladderId: 'test-ladder',
        guesses: [{
          index: 0,
          word: 'BAT',
          correct: true,
          attempts: 1,
          hintsUsed: 0
        }],
        totalScore: 100,
        startedAt: Date.now()
      };

      mockRedisManager.getSession.mockResolvedValue(session);

      const response = await request(app)
        .post('/api/hint')
        .send({
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('WORD_ALREADY_SOLVED');
    });
  });

  describe('Hint Content Validation', () => {
    it('should provide correct hint content for all word positions', async () => {
      mockRedisManager.getSession.mockResolvedValue(null);
      mockRedisManager.setSession.mockResolvedValue(true);

      // Test hints for different positions
      const testCases = [
        { index: 0, expectedLetter: 'B', expectedDefinition: 'Flying mammal' },
        { index: 1, expectedLetter: 'B', expectedDefinition: 'Not good' },
        { index: 2, expectedLetter: 'B', expectedDefinition: 'Place to sleep' },
        { index: 9, expectedLetter: 'L', expectedDefinition: 'Piece of wood' }
      ];

      for (const testCase of testCases) {
        // Test first letter hint
        const letterResponse = await request(app)
          .post('/api/hint')
          .send({
            userId: 'test-user',
            ladderId: 'test-ladder',
            index: testCase.index,
            hintLevel: 1
          });

        expect(letterResponse.status).toBe(200);
        expect(letterResponse.body.type).toBe(HintType.FIRST_LETTER);
        expect(letterResponse.body.text).toBe(testCase.expectedLetter);

        // Test length hint
        const lengthResponse = await request(app)
          .post('/api/hint')
          .send({
            userId: 'test-user',
            ladderId: 'test-ladder',
            index: testCase.index,
            hintLevel: 2
          });

        expect(lengthResponse.status).toBe(200);
        expect(lengthResponse.body.type).toBe(HintType.LENGTH);
        expect(lengthResponse.body.text).toBe('3 letters');

        // Test definition hint
        const definitionResponse = await request(app)
          .post('/api/hint')
          .send({
            userId: 'test-user',
            ladderId: 'test-ladder',
            index: testCase.index,
            hintLevel: 3
          });

        expect(definitionResponse.status).toBe(200);
        expect(definitionResponse.body.type).toBe(HintType.DEFINITION);
        expect(definitionResponse.body.text).toBe(testCase.expectedDefinition);
      }
    });
  });

  describe('Point Deduction Consistency', () => {
    it('should always deduct correct points for hints', async () => {
      mockRedisManager.getSession.mockResolvedValue(null);
      mockRedisManager.setSession.mockResolvedValue(true);

      const hintTypes = [1, 2, 3];

      for (const hintLevel of hintTypes) {
        const response = await request(app)
          .post('/api/hint')
          .send({
            userId: 'test-user',
            ladderId: 'test-ladder',
            index: 0,
            hintLevel
          });

        expect(response.status).toBe(200);
        expect(response.body.pointsDeducted).toBe(SCORING_CONSTANTS.HINT_PENALTY);
      }
    });
  });
});