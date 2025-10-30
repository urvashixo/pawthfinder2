import React from 'react';
import { getGameStats, SCORING_CONSTANTS } from '../../shared/scoring';
import './ScoreDisplay.css';

const ScoreDisplay = ({ guesses = [], incorrectGuesses = 0, showBreakdown = false }) => {
  const stats = getGameStats(guesses, incorrectGuesses);
  
  // Calculate individual word scores for breakdown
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
    <div className="score-display">
      <div className="score-header">
        <div className="current-score">
          <span className="score-label">Score</span>
          <span className="score-value">{stats.totalScore.toLocaleString()}</span>
        </div>
        
        <div className="score-stats">
          <div className="stat">
            <span className="stat-value">{stats.wordsCompleted}</span>
            <span className="stat-label">Words</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.totalAttempts}</span>
            <span className="stat-label">Guesses</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.totalHintsUsed}</span>
            <span className="stat-label">Hints</span>
          </div>
        </div>
      </div>

      {showBreakdown && (
        <div className="score-breakdown">
          <h4>Score Breakdown</h4>
          
          {/* Word Scores */}
          {wordScores.length > 0 && (
            <div className="breakdown-section">
              <div className="section-header">Word Scores</div>
              {wordScores.map((word, index) => (
                <div key={word.index} className="score-item">
                  <span className="item-label">
                    Word {word.index + 1} ({word.attempts} {word.attempts === 1 ? 'try' : 'tries'})
                  </span>
                  <div className="item-calculation">
                    <span className="base-score">+{word.baseScore}</span>
                    {word.hintPenalty > 0 && (
                      <span className="penalty">-{word.hintPenalty} hints</span>
                    )}
                    <span className="final-score">= {word.finalScore}</span>
                  </div>
                </div>
              ))}
              <div className="subtotal">
                <span>Word Subtotal: {baseWordScore}</span>
              </div>
            </div>
          )}

          {/* Penalties */}
          {incorrectGuesses > 0 && (
            <div className="breakdown-section">
              <div className="section-header">Penalties</div>
              <div className="score-item penalty-item">
                <span className="item-label">
                  {incorrectGuesses} incorrect {incorrectGuesses === 1 ? 'guess' : 'guesses'}
                </span>
                <span className="penalty">-{incorrectPenalty}</span>
              </div>
            </div>
          )}

          {/* Bonuses */}
          {(stats.hasCompletionBonus || stats.isPerfect) && (
            <div className="breakdown-section">
              <div className="section-header">Bonuses</div>
              {stats.hasCompletionBonus && (
                <div className="score-item bonus-item">
                  <span className="item-label">Completion Bonus</span>
                  <span className="bonus">+{SCORING_CONSTANTS.COMPLETION_BONUS}</span>
                </div>
              )}
              {stats.isPerfect && (
                <div className="score-item bonus-item perfect">
                  <span className="item-label">Perfect Game! 🎉</span>
                  <span className="bonus">+{SCORING_CONSTANTS.PERFECT_GAME_BONUS}</span>
                </div>
              )}
            </div>
          )}

          {/* Total */}
          <div className="breakdown-total">
            <span className="total-label">Total Score</span>
            <span className="total-value">{stats.totalScore.toLocaleString()}</span>
          </div>
        </div>
      )}

      {/* Scoring Guide */}
      <div className="scoring-guide">
        <div className="guide-header">Scoring Guide</div>
        <div className="guide-content">
          <div className="guide-row">
            <span>1st try:</span>
            <span className="points">100 pts</span>
          </div>
          <div className="guide-row">
            <span>2nd-3rd try:</span>
            <span className="points">80 pts</span>
          </div>
          <div className="guide-row">
            <span>4+ tries:</span>
            <span className="points">60 pts</span>
          </div>
          <div className="guide-row penalty">
            <span>Each hint:</span>
            <span className="points">-20 pts</span>
          </div>
          <div className="guide-row penalty">
            <span>Wrong guess:</span>
            <span className="points">-10 pts</span>
          </div>
          <div className="guide-row bonus">
            <span>Complete all:</span>
            <span className="points">+500 pts</span>
          </div>
          <div className="guide-row bonus">
            <span>Perfect game:</span>
            <span className="points">+1000 pts</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScoreDisplay;