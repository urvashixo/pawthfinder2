/**
 * Mock API Client for Testing
 * Provides controllable mock responses for API calls
 */

export const mockApiClient = {
  // Internal state
  _state: {
    ladder: null,
    session: null,
    leaderboard: [],
    currentPlayer: null,
    networkError: false,
    serverError: false,
    responses: {}
  },

  // Reset all state
  reset() {
    this._state = {
      ladder: null,
      session: null,
      leaderboard: [],
      currentPlayer: null,
      networkError: false,
      serverError: false,
      responses: {}
    };
  },

  // Configuration methods
  setLadder(ladder) {
    this._state.ladder = ladder;
  },

  setSession(session) {
    this._state.session = session;
  },

  setLeaderboard(leaderboard) {
    this._state.leaderboard = leaderboard;
  },

  setCurrentPlayer(userId) {
    this._state.currentPlayer = userId;
  },

  setNetworkError(enabled) {
    this._state.networkError = enabled;
  },

  setServerError(enabled) {
    this._state.serverError = enabled;
  },

  setCustomResponse(endpoint, response) {
    this._state.responses[endpoint] = response;
  },

  // Helper to simulate network delay
  async _delay(ms = 100) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  // Helper to check for errors
  _checkErrors() {
    if (this._state.networkError) {
      throw new Error('Network request failed');
    }
    if (this._state.serverError) {
      throw new Error('Internal server error');
    }
  },

  // API Methods
  async fetchLadder(ladderId) {
    await this._delay();
    this._checkErrors();

    if (this._state.responses.ladder) {
      return this._state.responses.ladder;
    }

    if (!this._state.ladder || this._state.ladder.id !== ladderId) {
      throw new Error('Ladder not found');
    }

    return this._state.ladder;
  },

  async fetchSession(userId) {
    await this._delay();
    this._checkErrors();

    if (this._state.responses.session) {
      return this._state.responses.session;
    }

    if (!this._state.session || this._state.session.userId !== userId) {
      return null; // No existing session
    }

    return this._state.session;
  },

  async saveSession(sessionData) {
    await this._delay();
    this._checkErrors();

    if (this._state.responses.saveSession) {
      return this._state.responses.saveSession;
    }

    this._state.session = { ...this._state.session, ...sessionData };
    return this._state.session;
  },

  async submitGuess(guessData) {
    await this._delay();
    this._checkErrors();

    if (this._state.responses.guess) {
      return this._state.responses.guess;
    }

    const { ladderId, index, word } = guessData;
    const ladder = this._state.ladder;

    if (!ladder || ladder.id !== ladderId) {
      throw new Error('Ladder not found');
    }

    const correctWord = ladder.words[index];
    const isCorrect = word.toLowerCase() === correctWord.toLowerCase();

    // Update session state
    let existingGuess = null;
    if (this._state.session) {
      existingGuess = this._state.session.guesses.find(g => g.index === index);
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
        this._state.session.guesses.push(existingGuess);
      }
    }

    return {
      correct: isCorrect,
      similarity: isCorrect ? 1.0 : Math.random() * 0.8,
      score: isCorrect ? 100 : -10,
      attempts: existingGuess ? existingGuess.attempts : 1
    };
  },

  async requestHint(hintData) {
    await this._delay();
    this._checkErrors();

    if (this._state.responses.hint) {
      return this._state.responses.hint;
    }

    const { ladderId, index, hintLevel } = hintData;
    const ladder = this._state.ladder;

    if (!ladder || ladder.id !== ladderId) {
      throw new Error('Ladder not found');
    }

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
      default:
        throw new Error('Invalid hint level');
    }

    // Update session state
    if (this._state.session) {
      const guess = this._state.session.guesses.find(g => g.index === index);
      if (guess) {
        guess.hintsUsed += 1;
      } else {
        this._state.session.guesses.push({
          index,
          word: '',
          correct: false,
          attempts: 0,
          hintsUsed: 1
        });
      }
    }

    return {
      level: hintLevel,
      type: hintType,
      text: hintText,
      pointsDeducted: 20
    };
  },

  async fetchLeaderboard() {
    await this._delay();
    this._checkErrors();

    if (this._state.responses.leaderboard) {
      return this._state.responses.leaderboard;
    }

    return this._state.leaderboard;
  },

  async submitScore(scoreData) {
    await this._delay();
    this._checkErrors();

    if (this._state.responses.submitScore) {
      return this._state.responses.submitScore;
    }

    // Add to leaderboard
    const entry = {
      userId: this._state.currentPlayer || 'test-user',
      ...scoreData,
      completedAt: Date.now(),
      rank: 1 // Will be calculated properly in real implementation
    };

    this._state.leaderboard.unshift(entry);
    this._state.leaderboard.sort((a, b) => b.score - a.score);
    this._state.leaderboard.forEach((entry, index) => {
      entry.rank = index + 1;
    });

    return entry;
  }
};

// Jest mock functions
mockApiClient.fetchLadder = jest.fn(mockApiClient.fetchLadder);
mockApiClient.fetchSession = jest.fn(mockApiClient.fetchSession);
mockApiClient.saveSession = jest.fn(mockApiClient.saveSession);
mockApiClient.submitGuess = jest.fn(mockApiClient.submitGuess);
mockApiClient.requestHint = jest.fn(mockApiClient.requestHint);
mockApiClient.fetchLeaderboard = jest.fn(mockApiClient.fetchLeaderboard);
mockApiClient.submitScore = jest.fn(mockApiClient.submitScore);