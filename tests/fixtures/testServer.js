/**
 * Test Server Setup for Integration Testing
 * Creates a test server instance with mock data
 */

import express from 'express';
import { createServer } from 'http';
import { testLadders, testSessions, testLeaderboard } from './testData';

// Mock Redis for testing
const mockRedis = {
  data: new Map(),
  
  async get(key) {
    return this.data.get(key) || null;
  },
  
  async set(key, value, options = {}) {
    this.data.set(key, value);
    if (options.EX) {
      // Simulate expiration (simplified)
      setTimeout(() => {
        this.data.delete(key);
      }, options.EX * 1000);
    }
    return 'OK';
  },
  
  async hget(key, field) {
    const hash = this.data.get(key);
    return hash ? hash[field] : null;
  },
  
  async hset(key, field, value) {
    let hash = this.data.get(key);
    if (!hash) {
      hash = {};
      this.data.set(key, hash);
    }
    hash[field] = value;
    return 1;
  },
  
  async zadd(key, score, member) {
    let sortedSet = this.data.get(key);
    if (!sortedSet) {
      sortedSet = [];
      this.data.set(key, sortedSet);
    }
    
    // Remove existing member
    const existingIndex = sortedSet.findIndex(item => item.member === member);
    if (existingIndex !== -1) {
      sortedSet.splice(existingIndex, 1);
    }
    
    // Add new member
    sortedSet.push({ score, member });
    sortedSet.sort((a, b) => b.score - a.score);
    
    return 1;
  },
  
  async zrevrange(key, start, stop, options = {}) {
    const sortedSet = this.data.get(key) || [];
    const slice = sortedSet.slice(start, stop + 1);
    
    if (options.WITHSCORES) {
      return slice.flatMap(item => [item.member, item.score]);
    }
    
    return slice.map(item => item.member);
  },
  
  clear() {
    this.data.clear();
  }
};

export async function createTestServer() {
  const app = express();
  app.use(express.json());

  // Initialize test data
  mockRedis.clear();
  
  // Store test ladders
  Object.values(testLadders).forEach(ladder => {
    mockRedis.set(`ladder:${ladder.id}`, JSON.stringify(ladder));
  });

  // API Routes
  app.get('/api/ladder/:id', async (req, res) => {
    try {
      const ladder = await mockRedis.get(`ladder:${req.params.id}`);
      if (!ladder) {
        return res.status(404).json({ error: 'Ladder not found' });
      }
      res.json(JSON.parse(ladder));
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/session/:userId', async (req, res) => {
    try {
      const session = await mockRedis.get(`session:${req.params.userId}`);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      res.json(JSON.parse(session));
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/session', async (req, res) => {
    try {
      const { userId, ladderId } = req.body;
      
      // Check if session already exists
      const existingSession = await mockRedis.get(`session:${userId}`);
      if (existingSession) {
        return res.json(JSON.parse(existingSession));
      }
      
      // Create new session
      const newSession = {
        userId,
        ladderId,
        guesses: [],
        totalScore: 0,
        startedAt: Date.now(),
        completedAt: null
      };
      
      await mockRedis.set(`session:${userId}`, JSON.stringify(newSession));
      res.json(newSession);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/guess', async (req, res) => {
    try {
      const { userId, ladderId, index, word } = req.body;
      
      // Get ladder
      const ladderData = await mockRedis.get(`ladder:${ladderId}`);
      if (!ladderData) {
        return res.status(404).json({ error: 'Ladder not found' });
      }
      
      const ladder = JSON.parse(ladderData);
      const correctWord = ladder.words[index];
      const isCorrect = word.toLowerCase() === correctWord.toLowerCase();
      
      // Get session
      const sessionData = await mockRedis.get(`session:${userId}`);
      if (!sessionData) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = JSON.parse(sessionData);
      
      // Update session
      let existingGuess = session.guesses.find(g => g.index === index);
      if (existingGuess) {
        existingGuess.attempts += 1;
        if (isCorrect) {
          existingGuess.word = word;
          existingGuess.correct = true;
        }
      } else {
        existingGuess = {
          index,
          word: isCorrect ? word : '',
          correct: isCorrect,
          attempts: 1,
          hintsUsed: 0
        };
        session.guesses.push(existingGuess);
      }
      
      // Calculate score
      let score = isCorrect ? 100 : -10;
      if (isCorrect && existingGuess.attempts > 1) {
        score = existingGuess.attempts <= 3 ? 80 : 60;
      }
      
      session.totalScore += score;
      
      // Save session
      await mockRedis.set(`session:${userId}`, JSON.stringify(session));
      
      res.json({
        correct: isCorrect,
        similarity: isCorrect ? 1.0 : Math.random() * 0.8,
        score,
        attempts: existingGuess.attempts
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/hint', async (req, res) => {
    try {
      const { userId, ladderId, index, hintLevel } = req.body;
      
      if (hintLevel < 1 || hintLevel > 3) {
        return res.status(400).json({ error: 'Invalid hint level' });
      }
      
      // Get ladder
      const ladderData = await mockRedis.get(`ladder:${ladderId}`);
      if (!ladderData) {
        return res.status(404).json({ error: 'Ladder not found' });
      }
      
      const ladder = JSON.parse(ladderData);
      const hint = ladder.hints[index];
      
      let hintText, hintType;
      switch (hintLevel) {
        case 1:
          hintText = hint.firstLetter;
          hintType = 'firstLetter';
          break;
        case 2:
          hintText = `${hint.length} letters`;
          hintType = 'length';
          break;
        case 3:
          hintText = hint.definition;
          hintType = 'definition';
          break;
      }
      
      // Update session
      const sessionData = await mockRedis.get(`session:${userId}`);
      if (sessionData) {
        const session = JSON.parse(sessionData);
        let guess = session.guesses.find(g => g.index === index);
        if (guess) {
          guess.hintsUsed += 1;
        } else {
          session.guesses.push({
            index,
            word: '',
            correct: false,
            attempts: 0,
            hintsUsed: 1
          });
        }
        
        session.totalScore -= 20; // Hint penalty
        await mockRedis.set(`session:${userId}`, JSON.stringify(session));
      }
      
      res.json({
        level: hintLevel,
        type: hintType,
        text: hintText,
        pointsDeducted: 20
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/leaderboard', async (req, res) => {
    try {
      const leaderboardData = await mockRedis.zrevrange('leaderboard', 0, 9, { WITHSCORES: true });
      const leaderboard = [];
      
      for (let i = 0; i < leaderboardData.length; i += 2) {
        const member = leaderboardData[i];
        const score = leaderboardData[i + 1];
        const [userId, timestamp] = member.split(':');
        
        leaderboard.push({
          userId,
          score: parseInt(score),
          rank: Math.floor(i / 2) + 1,
          completedAt: parseInt(timestamp)
        });
      }
      
      res.json(leaderboard);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/leaderboard', async (req, res) => {
    try {
      const { userId, score, perfectGame, hintsUsed, totalAttempts } = req.body;
      const timestamp = Date.now();
      const member = `${userId}:${timestamp}`;
      
      await mockRedis.zadd('leaderboard', score, member);
      
      // Get rank
      const leaderboardData = await mockRedis.zrevrange('leaderboard', 0, -1);
      const rank = leaderboardData.indexOf(member) + 1;
      
      const entry = {
        userId,
        score,
        rank,
        completedAt: timestamp,
        perfectGame,
        hintsUsed,
        totalAttempts
      };
      
      res.json(entry);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Error handling middleware
  app.use((error, req, res, next) => {
    console.error('Test server error:', error);
    res.status(500).json({ error: 'Internal server error' });
  });

  // Create HTTP server
  const server = createServer(app);
  
  // Start server on random port
  await new Promise((resolve) => {
    server.listen(0, () => {
      console.log(`Test server running on port ${server.address().port}`);
      resolve();
    });
  });

  return { server, app, mockRedis };
}