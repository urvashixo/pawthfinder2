import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ScoreBreakdown from '../../../src/client/components/ScoreBreakdown';

describe('ScoreBreakdown', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  const mockGuesses = [
    { index: 0, word: 'word1', correct: true, attempts: 1, hintsUsed: 0 }, // 100 points
    { index: 1, word: 'word2', correct: true, attempts: 2, hintsUsed: 1 }, // 80 - 20 = 60 points
    { index: 2, word: 'word3', correct: true, attempts: 4, hintsUsed: 0 }  // 60 points
  ];

  it('should render game completion message and final score', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={1} onClose={mockOnClose} />);
    
    expect(screen.getByText('Game Complete! 🎉')).toBeInTheDocument();
    expect(screen.getByText('210')).toBeInTheDocument(); // Total score (100 + 60 + 60 - 10)
    expect(screen.getByText('Final Score')).toBeInTheDocument();
  });

  it('should show performance summary stats', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={2} onClose={mockOnClose} />);
    
    expect(screen.getByText('3')).toBeInTheDocument(); // Words completed
    expect(screen.getByText('7')).toBeInTheDocument(); // Total attempts (1+2+4)
    expect(screen.getByText('1')).toBeInTheDocument(); // Hints used
    expect(screen.getByText('2')).toBeInTheDocument(); // Wrong guesses
  });

  it('should show detailed word breakdown', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    expect(screen.getByText('Word Scores')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('word1')).toBeInTheDocument();
    expect(screen.getByText('1 try')).toBeInTheDocument();
    expect(screen.getByText('2 tries, 1 hint')).toBeInTheDocument();
    expect(screen.getByText('4 tries')).toBeInTheDocument();
  });

  it('should show word score calculations', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    // First word: 100 points (1 try, no hints)
    expect(screen.getByText('+100')).toBeInTheDocument();
    
    // Second word: 80 - 20 = 60 points (2 tries, 1 hint)
    expect(screen.getByText('+80')).toBeInTheDocument();
    expect(screen.getByText('-20')).toBeInTheDocument();
    
    // Third word: 60 points (4 tries, no hints)
    expect(screen.getByText('+60')).toBeInTheDocument();
  });

  it('should show penalties section when there are incorrect guesses', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={3} onClose={mockOnClose} />);
    
    expect(screen.getByText('Penalties')).toBeInTheDocument();
    expect(screen.getByText('3 incorrect guesses')).toBeInTheDocument();
    expect(screen.getByText('-30')).toBeInTheDocument();
  });

  it('should show completion bonus for completed game', () => {
    const completedGuesses = [];
    for (let i = 0; i < 10; i++) {
      completedGuesses.push({
        index: i,
        word: `word${i}`,
        correct: true,
        attempts: 2,
        hintsUsed: 0
      });
    }

    render(<ScoreBreakdown guesses={completedGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    expect(screen.getByText('Bonuses')).toBeInTheDocument();
    expect(screen.getByText('Completed all words')).toBeInTheDocument();
    expect(screen.getByText('+500')).toBeInTheDocument();
  });

  it('should show perfect game bonus and achievement', () => {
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

    render(<ScoreBreakdown guesses={perfectGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    expect(screen.getByText('Perfect Game! No hints, no mistakes')).toBeInTheDocument();
    expect(screen.getByText('+1000')).toBeInTheDocument();
    expect(screen.getByText('Perfect Game')).toBeInTheDocument();
    expect(screen.getByText('🏆')).toBeInTheDocument();
  });

  it('should show various achievement badges', () => {
    const achievementGuesses = [];
    for (let i = 0; i < 10; i++) {
      achievementGuesses.push({
        index: i,
        word: `word${i}`,
        correct: true,
        attempts: 1,
        hintsUsed: 0
      });
    }

    render(<ScoreBreakdown guesses={achievementGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    expect(screen.getByText('Perfect Game')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('No Hints')).toBeInTheDocument();
    expect(screen.getByText('All First Try')).toBeInTheDocument();
  });

  it('should call onClose when close button is clicked', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    const closeButton = screen.getByLabelText('Close');
    fireEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when play again button is clicked', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    const playAgainButton = screen.getByText('Play Again');
    fireEvent.click(playAgainButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should handle empty guesses array', () => {
    render(<ScoreBreakdown guesses={[]} incorrectGuesses={0} onClose={mockOnClose} />);
    
    expect(screen.getByText('0')).toBeInTheDocument(); // Final score
    expect(screen.getByText('Game Complete! 🎉')).toBeInTheDocument();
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

    render(<ScoreBreakdown guesses={perfectGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    // Perfect game score: (100 * 10) + 500 + 1000 = 2500
    expect(screen.getByText('2,500')).toBeInTheDocument();
  });

  it('should show word subtotal correctly', () => {
    render(<ScoreBreakdown guesses={mockGuesses} incorrectGuesses={0} onClose={mockOnClose} />);
    
    // Word subtotal: 100 + 60 + 60 = 220
    expect(screen.getByText('Word Subtotal: 220 points')).toBeInTheDocument();
  });

  it('should handle singular vs plural labels correctly', () => {
    const singleGuess = [
      { index: 0, word: 'word1', correct: true, attempts: 1, hintsUsed: 1 }
    ];

    render(<ScoreBreakdown guesses={singleGuess} incorrectGuesses={1} onClose={mockOnClose} />);
    
    expect(screen.getByText('1 try, 1 hint')).toBeInTheDocument();
    expect(screen.getByText('1 incorrect guess')).toBeInTheDocument();
  });
});