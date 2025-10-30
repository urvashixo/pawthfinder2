import React from 'react';
import { render, screen } from '@testing-library/react';
import ScoreDisplay from '../../../src/client/components/ScoreDisplay';

describe('ScoreDisplay', () => {
  const mockGuesses = [
    { index: 0, word: 'word1', correct: true, attempts: 1, hintsUsed: 0 }, // 100 points
    { index: 1, word: 'word2', correct: true, attempts: 2, hintsUsed: 1 }, // 80 - 20 = 60 points
    { index: 2, word: 'word3', correct: true, attempts: 4, hintsUsed: 0 }  // 60 points
  ];

  it('should render current score and stats', () => {
    render(<ScoreDisplay guesses={mockGuesses} incorrectGuesses={1} />);
    
    // Should show total score (100 + 60 + 60 - 10 = 210)
    expect(screen.getByText('210')).toBeInTheDocument();
    
    // Should show stats
    expect(screen.getByText('3')).toBeInTheDocument(); // words completed
    expect(screen.getByText('7')).toBeInTheDocument(); // total attempts (1+2+4)
    expect(screen.getByText('1')).toBeInTheDocument(); // total hints used
  });

  it('should show scoring guide', () => {
    render(<ScoreDisplay guesses={[]} />);
    
    expect(screen.getByText('Scoring Guide')).toBeInTheDocument();
    expect(screen.getByText('1st try:')).toBeInTheDocument();
    expect(screen.getByText('100 pts')).toBeInTheDocument();
    expect(screen.getByText('Each hint:')).toBeInTheDocument();
    expect(screen.getByText('-20 pts')).toBeInTheDocument();
  });

  it('should show detailed breakdown when showBreakdown is true', () => {
    render(<ScoreDisplay guesses={mockGuesses} incorrectGuesses={1} showBreakdown={true} />);
    
    expect(screen.getByText('Score Breakdown')).toBeInTheDocument();
    expect(screen.getByText('Word Scores')).toBeInTheDocument();
    expect(screen.getByText('Word 1 (1 try)')).toBeInTheDocument();
    expect(screen.getByText('Word 2 (2 tries)')).toBeInTheDocument();
    expect(screen.getByText('Penalties')).toBeInTheDocument();
    expect(screen.getByText('1 incorrect guess')).toBeInTheDocument();
  });

  it('should show completion bonus for completed game', () => {
    const completedGuesses = [];
    for (let i = 0; i < 10; i++) {
      completedGuesses.push({
        index: i,
        word: `word${i}`,
        correct: true,
        attempts: 1,
        hintsUsed: 0
      });
    }

    render(<ScoreDisplay guesses={completedGuesses} showBreakdown={true} />);
    
    expect(screen.getByText('Bonuses')).toBeInTheDocument();
    expect(screen.getByText('Completion Bonus')).toBeInTheDocument();
    expect(screen.getByText('+500')).toBeInTheDocument();
  });

  it('should show perfect game bonus', () => {
    const perfectGuesses = [];
    for (let i = 0; i < 10; i++) {
      perfectGuesses.push({
        index: i,
        word: `word${i}`,
        correct: true,
        attempts: 1,
        hintsUsed: 0
      });
    }

    render(<ScoreDisplay guesses={perfectGuesses} incorrectGuesses={0} showBreakdown={true} />);
    
    expect(screen.getByText('Perfect Game! 🎉')).toBeInTheDocument();
    expect(screen.getByText('+1000')).toBeInTheDocument();
  });

  it('should handle empty guesses array', () => {
    render(<ScoreDisplay guesses={[]} incorrectGuesses={0} />);
    
    expect(screen.getByText('0')).toBeInTheDocument(); // score
    expect(screen.getByText('Scoring Guide')).toBeInTheDocument();
  });

  it('should show word calculation details in breakdown', () => {
    const guessWithHints = [
      { index: 0, word: 'word1', correct: true, attempts: 1, hintsUsed: 2 } // 100 - 40 = 60
    ];

    render(<ScoreDisplay guesses={guessWithHints} showBreakdown={true} />);
    
    expect(screen.getByText('+100')).toBeInTheDocument(); // base score
    expect(screen.getByText('-40 hints')).toBeInTheDocument(); // hint penalty
    expect(screen.getByText('= 60')).toBeInTheDocument(); // final score
  });

  it('should format large scores with commas', () => {
    const perfectGuesses = [];
    for (let i = 0; i < 10; i++) {
      perfectGuesses.push({
        index: i,
        word: `word${i}`,
        correct: true,
        attempts: 1,
        hintsUsed: 0
      });
    }

    render(<ScoreDisplay guesses={perfectGuesses} incorrectGuesses={0} />);
    
    // Perfect game score: (100 * 10) + 500 + 1000 = 2500
    expect(screen.getByText('2,500')).toBeInTheDocument();
  });

  it('should show correct attempt labels (singular/plural)', () => {
    const mixedGuesses = [
      { index: 0, word: 'word1', correct: true, attempts: 1, hintsUsed: 0 },
      { index: 1, word: 'word2', correct: true, attempts: 3, hintsUsed: 0 }
    ];

    render(<ScoreDisplay guesses={mixedGuesses} showBreakdown={true} />);
    
    expect(screen.getByText('Word 1 (1 try)')).toBeInTheDocument();
    expect(screen.getByText('Word 2 (3 tries)')).toBeInTheDocument();
  });
});