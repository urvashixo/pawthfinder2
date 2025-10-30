import React, { memo, useMemo, useCallback, useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import GuessInput from './GuessInput';
import HintButton from './HintButton';
import ScoreDisplay from './ScoreDisplay';
import CharacterDisplay from './CharacterDisplay';
import { isPotentialSynonym } from '../utils/wordSimilarity';
import './GameBoard.css';

const GameBoard = memo(({ 
  ladder, 
  session, 
  onGuess, 
  onHint, 
  onError,
  isLoading = false,
  gameCompleted = false,
  onNewGame
}) => {
  const [characterState, setCharacterState] = useState('neutral');
  const [lastGuessResult, setLastGuessResult] = useState(null);
  // Memoize expensive calculations
  const gameStats = useMemo(() => {
    if (!ladder || !session) {
      return {
        guessMap: {},
        correctGuesses: 0,
        totalWords: 0,
        progressPercentage: 0,
        currentIndex: 0,
        previousWord: null,
        currentWord: null
      };
    }

    const { words } = ladder;
    const guesses = session.guesses || [];
    
    // Create a map of guesses by index for quick lookup
    const guessMap = guesses.reduce((map, guess) => {
      map[guess.index] = guess;
      return map;
    }, {});

    // Calculate progress
    const correctGuesses = guesses.filter(g => g.correct).length;
    const totalWords = words.length;
    const progressPercentage = totalWords > 0 ? (correctGuesses / totalWords) * 100 : 0;

    // Find current position in the ladder
    let currentIndex = 0;
    for (let i = 0; i < words.length; i++) {
      const guess = guessMap[i];
      if (!guess || !guess.correct) {
        currentIndex = i;
        break;
      }
      if (i === words.length - 1) {
        currentIndex = words.length; // Game completed
      }
    }

    // Determine previous and current words
    let previousWord = null;
    let currentWord = null;

    if (currentIndex === 0) {
      // First word - previous is start word
      previousWord = ladder.startWord;
      currentWord = words[0];
    } else if (currentIndex < words.length) {
      // Middle of ladder - previous is the last correct guess
      const prevGuess = guessMap[currentIndex - 1];
      previousWord = prevGuess?.word || words[currentIndex - 1];
      currentWord = words[currentIndex];
    } else {
      // Game completed - show last word and end word
      const lastGuess = guessMap[words.length - 1];
      previousWord = lastGuess?.word || words[words.length - 1];
      currentWord = ladder.endWord;
    }

    return {
      guessMap,
      correctGuesses,
      totalWords,
      progressPercentage,
      currentIndex,
      previousWord,
      currentWord
    };
  }, [ladder, session?.guesses]);

  // Effect to handle character state changes based on guess results
  useEffect(() => {
    if (!session?.guesses || session.guesses.length === 0) {
      setCharacterState('neutral');
      return;
    }

    const lastGuess = session.guesses[session.guesses.length - 1];
    if (lastGuess && lastGuess !== lastGuessResult) {
      setLastGuessResult(lastGuess);
      
      if (lastGuess.correct) {
        // Check if it's a perfect guess (correct word, first try, no hints)
        if (lastGuess.attempts === 1 && lastGuess.hintsUsed === 0) {
          setCharacterState('happy');
        } else {
          // Correct but with hints or multiple attempts
          setCharacterState('happyish');
        }
      } else {
        // Incorrect guess - check if it might be a synonym
        const targetWord = ladder?.words?.[lastGuess.index];
        const guessedWord = lastGuess.word;
        
        // Use improved synonym detection
        const isSynonym = targetWord && guessedWord && 
                         isPotentialSynonym(guessedWord, targetWord);
        
        if (isSynonym) {
          setCharacterState('happyish');
        } else {
          setCharacterState('sad');
        }
      }
      
      // Auto-revert to neutral after 3 seconds
      const timer = setTimeout(() => {
        setCharacterState('neutral');
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [session?.guesses, lastGuessResult, ladder?.words]);

  // Memoize handlers to prevent unnecessary re-renders
  const handleGuess = useCallback(async (index, word) => {
    // Call the original onGuess handler
    if (onGuess) {
      await onGuess(index, word);
    }
  }, [onGuess]);

  const handleHint = useCallback((index, level) => {
    onHint?.(index, level);
  }, [onHint]);

  const handleError = useCallback((error) => {
    onError?.(error);
  }, [onError]);

  if (!ladder) {
    return (
      <div className="game-board">
        <div className="game-board-placeholder">
          <p>No ladder data available</p>
        </div>
      </div>
    );
  }

  const { startWord, endWord, words } = ladder;
  const totalScore = session?.totalScore || 0;
  const { guessMap, correctGuesses, totalWords, progressPercentage, currentIndex, previousWord, currentWord } = gameStats;

  // Memoize word slot rendering to prevent unnecessary re-renders
  const renderWordSlot = useCallback((index) => {
    const guess = guessMap[index];
    const isCorrect = guess?.correct;
    const hasGuess = guess?.word;
    const attempts = guess?.attempts || 0;
    const hintsUsed = guess?.hintsUsed || 0;

    let slotClass = 'word-slot';
    if (hasGuess) {
      slotClass += isCorrect ? ' word-slot-correct' : ' word-slot-incorrect';
    }
    if (isLoading) {
      slotClass += ' word-slot-loading';
    }

    return (
      <div key={index} className={slotClass}>
        <div className="word-slot-header">
          <span className="word-slot-number">{index + 1}</span>
          {hintsUsed > 0 && (
            <span className="hint-indicator" title={`${hintsUsed} hint${hintsUsed > 1 ? 's' : ''} used`}>
              💡{hintsUsed}
            </span>
          )}
        </div>
        
        <div className="word-slot-content">
          {hasGuess ? (
            <span className="word-display">{guess.word}</span>
          ) : (
            <GuessInput
              index={index}
              userId={session?.userId || 'anonymous'}
              ladderId={session?.ladderId || ladder?.id || 'default'}
              currentGuess={guess?.word}
              isCorrect={isCorrect}
              isLoading={isLoading}
              onGuessSubmit={handleGuess}
              onError={handleError}
              autoFocus={index === 0 && !hasGuess} // Auto-focus first empty slot
            />
          )}
        </div>
        
        {/* Hint Button */}
        <div className="word-slot-hint">
          <HintButton
            index={index}
            userId={session?.userId || 'anonymous'}
            ladderId={session?.ladderId || ladder?.id || 'default'}
            hintsUsed={hintsUsed}
            isCorrect={isCorrect}
            disabled={isLoading}
            onHintReceived={handleHint}
            onError={handleError}
          />
        </div>
        
        <div className="word-slot-footer">
          {attempts > 0 && (
            <span className="attempt-count" title={`${attempts} attempt${attempts > 1 ? 's' : ''}`}>
              {attempts} {attempts === 1 ? 'try' : 'tries'}
            </span>
          )}
          {isCorrect && (
            <span className="correct-indicator" title="Correct!">
              ✓
            </span>
          )}
        </div>
      </div>
    );
  }, [guessMap, isLoading, session?.userId, session?.ladderId, ladder?.id, handleGuess, handleHint, handleError]);

  return (
    <div className="game-board">
      {/* Character Display */}
      <CharacterDisplay gameState={characterState} />
      
      {/* Score Display */}
      <ScoreDisplay 
        guesses={session?.guesses || []} 
        incorrectGuesses={0} // TODO: Track incorrect guesses in session
        showBreakdown={gameCompleted}
      />
      
      {/* Progress Section */}
      <div className="progress-display">
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <span className="progress-text">
          {correctGuesses} / {totalWords} words
        </span>
      </div>

      {/* Compact Word Ladder Display - Only 3 words visible */}
      <div className="word-ladder-compact">
        {/* Previous Word */}
        <div className="word-position previous-word">
          <div className="position-label">Previous</div>
          <div className="position-word">{previousWord}</div>
        </div>

        {/* Arrow */}
        <div className="ladder-arrow">→</div>

        {/* Current Word to Guess */}
        <div className="word-position current-word">
          <div className="position-label">
            {gameCompleted ? 'Completed!' : `Word ${currentIndex + 1} of ${words.length}`}
          </div>
          <div className="position-content">
            {gameCompleted ? (
              <div className="position-word completed">✓ DONE</div>
            ) : (
              renderWordSlot(currentIndex)
            )}
          </div>
        </div>

        {/* Arrow */}
        <div className="ladder-arrow">→</div>

        {/* Final Target Word */}
        <div className="word-position final-word">
          <div className="position-label">Final Target</div>
          <div className="position-word">{endWord}</div>
        </div>
      </div>

      {/* Game Completion Message */}
      {gameCompleted && (
        <div className="completion-message">
          <div className="completion-content">
            <h3>🎉 Congratulations!</h3>
            <p>You completed the word ladder!</p>
            <p className="final-score">Final Score: <strong>{totalScore}</strong></p>
            {onNewGame && (
              <button 
                className="new-game-button"
                onClick={onNewGame}
                disabled={isLoading}
              >
                Play Again
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

GameBoard.propTypes = {
  ladder: PropTypes.shape({
    id: PropTypes.string.isRequired,
    startWord: PropTypes.string.isRequired,
    endWord: PropTypes.string.isRequired,
    words: PropTypes.arrayOf(PropTypes.string).isRequired,
    hints: PropTypes.array,
    difficulty: PropTypes.string,
    createdAt: PropTypes.number
  }),
  session: PropTypes.shape({
    userId: PropTypes.string.isRequired,
    ladderId: PropTypes.string.isRequired,
    guesses: PropTypes.arrayOf(PropTypes.shape({
      index: PropTypes.number.isRequired,
      word: PropTypes.string.isRequired,
      correct: PropTypes.bool.isRequired,
      attempts: PropTypes.number.isRequired,
      hintsUsed: PropTypes.number.isRequired
    })).isRequired,
    totalScore: PropTypes.number.isRequired,
    startedAt: PropTypes.number.isRequired,
    completedAt: PropTypes.number
  }),
  onGuess: PropTypes.func,
  onHint: PropTypes.func,
  onError: PropTypes.func,
  isLoading: PropTypes.bool,
  gameCompleted: PropTypes.bool,
  onNewGame: PropTypes.func
};

GameBoard.displayName = 'GameBoard';

export default GameBoard;