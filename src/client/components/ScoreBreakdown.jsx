import React from 'react';
import { getGameStats, SCORING_CONSTANTS } from '../../shared/scoring';
import './ScoreBreakdown.css';

const ScoreBreakdown = ({ guesses = [], incorrectGuesses = 0, onClose }) => {
  const stats = getGameStats(guesses, incorrectGuesses);
  
  // Calculate individual word scores for detailed breakdown
  const wordScores = guesses
    .filter(guess => guess.correct)
    .map(guess => {
      let baseScore = 0;
      if (guess.attempts === 1) {
        baseScore = SCORING_CONSTANTS.FIRST_TRY_POINTS;
      } else if (guess.attempts <= 3) {
        baseScore = SCORING_CONSTANTS.SECOND_THIRD_TRY_POINTS;
      } else {
        baseScore = SCORING_CONSTANTS.MULTIPLE_TRIES_POINTS;
      }
      
      const hintPenalty = guess.hintsUsed * SCORING_CONSTANTS.HINT_PENALTY;
      const finalScore = Math.max(baseScore - hintPenalty, 0);
      
      return {
        ...guess,
        baseScore,
        hintPenalty,
        finalScore
      };
    });

  const baseWordScore = wordScores.reduce((sum, word) => sum + word.finalScore, 0);
  const incorrectPenalty = incorrectGuesses * SCORING_CONSTANTS.INCORRECT_GUESS_PENALTY;

  return (
    <div className="score-breakdown-modal">
      <div className="score-breakdown-content">
        <div className="breakdown-header">
          <h2>Game Complete! 🎉</h2>
          <button className="close-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="final-score-display">
          <div className="final-score-value">{stats.totalScore.toLocaleString()}</div>
          <div className="final-score-label">Final Score</div>
        </div>

        <div className="breakdown-details">
          {/* Performance Summary */}
          <div className="performance-summary">
            <div className="summary-stat">
              <span className="stat-number">{stats.wordsCompleted}</span>
              <span className="stat-label">Words Completed</span>
            </div>
            <div className="summary-stat">
              <span className="stat-number">{stats.totalAttempts}</span>
              <span className="stat-label">Total Guesses</span>
            </div>
            <div className="summary-stat">
              <span className="stat-number">{stats.totalHintsUsed}</span>
              <span className="stat-label">Hints Used</span>
            </div>
            <div className="summary-stat">
              <span className="stat-number">{stats.incorrectGuesses}</span>
              <span className="stat-label">Wrong Guesses</span>
            </div>
          </div>

          {/* Word-by-Word Breakdown */}
          {wordScores.length > 0 && (
            <div className="word-breakdown">
              <h3>Word Scores</h3>
              <div className="word-list">
                {wordScores.map((word) => (
                  <div key={word.index} className="word-score-item">
                    <div className="word-info">
                      <span className="word-number">#{word.index + 1}</span>
                      <span className="word-text">{word.word}</span>
                      <span className="word-attempts">
                        {word.attempts} {word.attempts === 1 ? 'try' : 'tries'}
                        {word.hintsUsed > 0 && `, ${word.hintsUsed} hint${word.hintsUsed > 1 ? 's' : ''}`}
                      </span>
                    </div>
                    <div className="word-score-calc">
                      <span className="base-points">+{word.baseScore}</span>
                      {word.hintPenalty > 0 && (
                        <span className="penalty-points">-{word.hintPenalty}</span>
                      )}
                      <span className="final-points">{word.finalScore}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="word-subtotal">
                <span>Word Subtotal: {baseWordScore} points</span>
              </div>
            </div>
          )}

          {/* Penalties */}
          {incorrectGuesses > 0 && (
            <div className="penalty-section">
              <h3>Penalties</h3>
              <div className="penalty-item">
                <span className="penalty-description">
                  {incorrectGuesses} incorrect {incorrectGuesses === 1 ? 'guess' : 'guesses'}
                </span>
                <span className="penalty-points">-{incorrectPenalty}</span>
              </div>
            </div>
          )}

          {/* Bonuses */}
          {(stats.hasCompletionBonus || stats.isPerfect) && (
            <div className="bonus-section">
              <h3>Bonuses</h3>
              {stats.hasCompletionBonus && (
                <div className="bonus-item">
                  <span className="bonus-description">Completed all words</span>
                  <span className="bonus-points">+{SCORING_CONSTANTS.COMPLETION_BONUS}</span>
                </div>
              )}
              {stats.isPerfect && (
                <div className="bonus-item perfect-bonus">
                  <span className="bonus-description">Perfect Game! No hints, no mistakes</span>
                  <span className="bonus-points">+{SCORING_CONSTANTS.PERFECT_GAME_BONUS}</span>
                </div>
              )}
            </div>
          )}

          {/* Achievement Badges */}
          <div className="achievements">
            {stats.isPerfect && (
              <div className="achievement perfect">
                <span className="achievement-icon">🏆</span>
                <span className="achievement-text">Perfect Game</span>
              </div>
            )}
            {stats.hasCompletionBonus && (
              <div className="achievement completed">
                <span className="achievement-icon">✅</span>
                <span className="achievement-text">Completed</span>
              </div>
            )}
            {stats.totalHintsUsed === 0 && stats.wordsCompleted > 0 && (
              <div className="achievement no-hints">
                <span className="achievement-icon">🧠</span>
                <span className="achievement-text">No Hints</span>
              </div>
            )}
            {stats.totalAttempts === stats.wordsCompleted && (
              <div className="achievement first-try">
                <span className="achievement-icon">🎯</span>
                <span className="achievement-text">All First Try</span>
              </div>
            )}
          </div>
        </div>

        <div className="breakdown-footer">
          <button className="play-again-button" onClick={onClose}>
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScoreBreakdown;