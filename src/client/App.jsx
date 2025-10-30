import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import UserFeedback from './components/UserFeedback';
import NetworkStatus from './components/NetworkStatus';
import PerformanceDebugPanel from './components/PerformanceDebugPanel';
import ScoreBreakdown from './components/ScoreBreakdown';
import { GameBoard, Leaderboard, preloadComponents } from './components/LazyComponents';
import { apiClient, ApiError } from './utils/apiClient';
import { performanceMonitor } from './utils/performance';
import { CACHE_TTL } from './utils/cache';
import { 
  trackAttempt, 
  trackHintUsage, 
  getCurrentScore, 
  isGameCompleted,
  getGameStats 
} from '../shared/scoring';
import './styles/App.css';
import './styles/ErrorHandling.css';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gameData, setGameData] = useState(null);
  const [session, setSession] = useState(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [incorrectGuesses, setIncorrectGuesses] = useState(0);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);
  const [submittingGuess, setSubmittingGuess] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [retryCount, setRetryCount] = useState(0);

  // Generate new user ID for each session (no persistence)
  const getUserId = useCallback(() => {
    // Generate a completely new user ID each time to ensure no session persistence
    return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}_${performance.now()}`;
  }, []);

  useEffect(() => {
    const timer = performanceMonitor.startTiming('app-initialization');
    
    initializeGame().finally(() => {
      timer?.end();
    });
    
    // Preload lazy components after initial render
    preloadComponents();
  }, []);

  const initializeGame = async () => {
    try {
      setIsLoading(true);
      setError(null);
      setGameCompleted(false);
      setRetryCount(0);
      
      // Clear any cached session data to ensure fresh start
      apiClient.clearCache();
      
      // Clear any browser storage that might persist data
      try {
        localStorage.removeItem('pawthfinder_user_id');
        localStorage.removeItem('pawthfinder_session');
        sessionStorage.clear();
      } catch (e) {
        console.warn('Could not clear storage:', e);
      }
      
      const userId = getUserId();
      
      // Load ladder data with retry but no caching to ensure fresh data
      const ladderResponse = await apiClient.getWithRetry('/api/ladder', {}, 3, {
        useCache: false // Don't cache to ensure fresh start
      });
      const ladder = ladderResponse.data.ladder || ladderResponse.data;
      setGameData(ladder);
      
      // Always create a new session - don't restore previous sessions
      await createNewSession(userId, ladder.id);
    } catch (err) {
      console.error('Game initialization error:', err);
      setError(err instanceof ApiError ? err : new ApiError(0, 'Failed to initialize game. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const createNewSession = async (userId, ladderId) => {
    const newSession = {
      userId,
      ladderId,
      guesses: [],
      totalScore: 0,
      startedAt: Date.now()
    };
    
    // Don't save session to server - keep it client-side only
    setSession(newSession);
    setIncorrectGuesses(0);
  };

  const handleGuess = useCallback(async (index, word) => {
    if (!session || !gameData || submittingGuess) return;
    
    const timer = performanceMonitor.startTiming('guess-submission');
    setSubmittingGuess(true);
    
    try {
      // Check guess locally against the ladder data
      const targetWord = gameData.words[index];
      const correct = word.toLowerCase().trim() === targetWord.toLowerCase().trim();
      
      // Check for synonyms or similar words (basic implementation)
      const isSynonym = !correct && word.toLowerCase().trim().length === targetWord.length && 
                       word.toLowerCase().trim() !== targetWord.toLowerCase().trim();
      
      // Update session with new guess
      const updatedGuesses = trackAttempt(session.guesses, index, word, correct);
      
      if (!correct) {
        setIncorrectGuesses(prev => prev + 1);
      }
      
      // Calculate new total score
      const newTotalScore = getCurrentScore({ ...session, guesses: updatedGuesses }, 
        incorrectGuesses + (correct ? 0 : 1));
      
      const updatedSession = {
        ...session,
        guesses: updatedGuesses,
        totalScore: newTotalScore
      };
      
      // Check if game is completed
      const completed = isGameCompleted(updatedGuesses);
      if (completed && !gameCompleted) {
        updatedSession.completedAt = Date.now();
        setGameCompleted(true);
        setShowScoreBreakdown(true);
        
        // Submit score to leaderboard only when game is completed
        try {
          const gameStats = getGameStats(updatedGuesses, incorrectGuesses + (correct ? 0 : 1));
          await apiClient.post('/api/leaderboard', {
            userId: session.userId,
            score: gameStats.totalScore,
            completedAt: updatedSession.completedAt,
            perfectGame: gameStats.isPerfect,
            hintsUsed: gameStats.totalHintsUsed,
            totalAttempts: gameStats.totalAttempts
          });
        } catch (leaderboardError) {
          console.warn('Could not submit score to leaderboard:', leaderboardError);
        }
      }
      
      setSession(updatedSession);
      
    } catch (error) {
      console.error('Guess submission error:', error);
      throw error; // Let the component handle the error
    } finally {
      setSubmittingGuess(false);
      timer?.end();
    }
  }, [session, gameData, submittingGuess, incorrectGuesses, gameCompleted]);

  const handleHint = useCallback(async (index, level) => {
    if (!session || !gameData) return;
    
    const timer = performanceMonitor.startTiming('hint-request');
    
    try {
      // Generate hint locally from the ladder data
      const targetWord = gameData.words[index];
      let hint = '';
      
      // Simple hint generation based on level
      if (level === 1) {
        hint = `${targetWord.length} letters`;
      } else if (level === 2) {
        hint = `Starts with "${targetWord[0].toUpperCase()}"`;
      } else if (level === 3) {
        hint = `${targetWord.slice(0, Math.ceil(targetWord.length / 2))}...`;
      }
      
      // Show hint to user (you might want to display this in the UI)
      console.log(`Hint for word ${index + 1}: ${hint}`);
      
      // Update session with hint usage
      const updatedGuesses = trackHintUsage(session.guesses, index);
      const newTotalScore = getCurrentScore({ ...session, guesses: updatedGuesses }, incorrectGuesses);
      
      const updatedSession = {
        ...session,
        guesses: updatedGuesses,
        totalScore: newTotalScore
      };
      
      setSession(updatedSession);
      
    } catch (error) {
      console.error('Hint request error:', error);
      throw error; // Let the component handle the error
    } finally {
      timer?.end();
    }
  }, [session, gameData, incorrectGuesses]);

  const handleNewGame = useCallback(async () => {
    const timer = performanceMonitor.startTiming('new-game-creation');
    setIsLoading(true);
    
    try {
      // Clear relevant cache entries to ensure fresh data
      apiClient.clearCache();
      
      // Clear any browser storage that might persist data
      try {
        localStorage.removeItem('pawthfinder_user_id');
        localStorage.removeItem('pawthfinder_session');
        sessionStorage.clear();
      } catch (e) {
        console.warn('Could not clear storage:', e);
      }
      
      const userId = getUserId();
      
      // Fetch a NEW random ladder from Supabase (not the same one)
      const ladderResponse = await apiClient.getWithRetry('/api/ladder', {}, 3, {
        useCache: false // Don't cache to ensure we get a random ladder
      });
      const newLadder = ladderResponse.data.ladder || ladderResponse.data;
      
      // Update game data with the new ladder
      setGameData(newLadder);
      
      // Create new session with the new ladder
      await createNewSession(userId, newLadder.id);
      setGameCompleted(false);
      setShowScoreBreakdown(false);
      setIncorrectGuesses(0);
      
    } catch (error) {
      console.error('New game creation error:', error);
      setError('Failed to start new game. Please try again.');
    } finally {
      setIsLoading(false);
      timer?.end();
    }
  }, [getUserId]);

  const handleCloseScoreBreakdown = useCallback(() => {
    setShowScoreBreakdown(false);
  }, []);

  const handleRetry = useCallback(() => {
    setRetryCount(prev => prev + 1);
    initializeGame();
  }, []);

  const handleError = useCallback((error) => {
    performanceMonitor.trackInteraction('error', 'app-error');
    
    if (error instanceof ApiError) {
      setError(error);
    } else {
      setError(new ApiError(0, typeof error === 'string' ? error : 'An unexpected error occurred'));
    }
  }, []);

  const handleNetworkChange = useCallback((online) => {
    setIsOnline(online);
    performanceMonitor.trackInteraction('network-change', online ? 'online' : 'offline');
    
    if (online && error && error.isOfflineError()) {
      // Clear offline errors when coming back online
      setError(null);
    }
  }, [error]);

  const handleRefresh = useCallback(() => {
    performanceMonitor.trackInteraction('refresh', 'page-reload');
    window.location.reload();
  }, []);

  // Memoize navigation handlers to prevent unnecessary re-renders
  const handleGameView = useCallback(() => {
    performanceMonitor.trackInteraction('navigation', 'game-view');
    setShowLeaderboard(false);
  }, []);

  const handleLeaderboardView = useCallback(() => {
    performanceMonitor.trackInteraction('navigation', 'leaderboard-view');
    setShowLeaderboard(true);
  }, []);

  if (isLoading) {
    return (
      <div className="app">
        <LoadingSpinner message="Loading Pawthfinder..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="app">
        <UserFeedback 
          type="error" 
          error={error}
          onRetry={handleRetry}
          onRefresh={handleRefresh}
          showDetails={process.env.NODE_ENV === 'development'}
        />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <NetworkStatus onNetworkChange={handleNetworkChange}>
        <div className="app">
          <header className="app-header">
            <h1>🐾 Pawthfinder</h1>
            <p>Connect the words through the ladder!</p>
            <nav className="app-nav">
              <button 
                className={`nav-button ${!showLeaderboard ? 'active' : ''}`}
                onClick={handleGameView}
              >
                Game
              </button>
              <button 
                className={`nav-button ${showLeaderboard ? 'active' : ''}`}
                onClick={handleLeaderboardView}
              >
                Leaderboard
              </button>
              {gameCompleted && (
                <button 
                  className="nav-button new-game-button"
                  onClick={handleNewGame}
                  disabled={isLoading}
                >
                  New Game
                </button>
              )}
            </nav>
          </header>
          
          <main className="app-main">
            {showLeaderboard ? (
              <Leaderboard 
                currentUserId={session?.userId}
                onError={handleError}
              />
            ) : (
              gameData && session ? (
                <GameBoard 
                  ladder={gameData}
                  session={session}
                  isLoading={submittingGuess}
                  onGuess={handleGuess}
                  onHint={handleHint}
                  onError={handleError}
                  gameCompleted={gameCompleted}
                  onNewGame={handleNewGame}
                />
              ) : (
                <UserFeedback 
                  type="info" 
                  message="No game data available" 
                  onRetry={handleRetry}
                />
              )
            )}
          </main>
        </div>
        
        {/* Score Breakdown Modal */}
        {showScoreBreakdown && session && (
          <ScoreBreakdown 
            guesses={session.guesses}
            incorrectGuesses={incorrectGuesses}
            onClose={handleCloseScoreBreakdown}
          />
        )}
        
        {/* Performance Debug Panel (development only) */}
        <PerformanceDebugPanel />
      </NetworkStatus>
    </ErrorBoundary>
  );
}

export default App;