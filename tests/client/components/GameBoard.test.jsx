import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import GameBoard from '../../../src/client/components/GameBoard';

// Mock data
const mockLadder = {
  id: 'test-ladder-1',
  startWord: 'CAT',
  endWord: 'DOG',
  words: ['BAT', 'BAD', 'BED', 'BEG', 'BIG', 'DIG', 'DOT', 'COT', 'COG', 'LOG'],
  hints: [
    { firstLetter: 'B', length: 3, definition: 'Flying mammal' },
    { firstLetter: 'B', length: 3, definition: 'Not good' },
    { firstLetter: 'B', length: 3, definition: 'Place to sleep' },
    { firstLetter: 'B', length: 3, definition: 'To ask for money' },
    { firstLetter: 'B', length: 3, definition: 'Large in size' },
    { firstLetter: 'D', length: 3, definition: 'To excavate' },
    { firstLetter: 'D', length: 3, definition: 'Small spot' },
    { firstLetter: 'C', length: 3, definition: 'Small bed' },
    { firstLetter: 'C', length: 3, definition: 'Gear wheel' },
    { firstLetter: 'L', length: 3, definition: 'Piece of wood' }
  ],
  difficulty: 'medium',
  createdAt: Date.now()
};

const mockSession = {
  userId: 'test-user',
  ladderId: 'test-ladder-1',
  guesses: [
    { index: 0, word: 'BAT', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 1, word: 'BAD', correct: true, attempts: 2, hintsUsed: 1 },
    { index: 2, word: 'WRONG', correct: false, attempts: 3, hintsUsed: 0 }
  ],
  totalScore: 160,
  startedAt: Date.now() - 300000,
  completedAt: undefined
};

const mockCompletedSession = {
  ...mockSession,
  guesses: [
    { index: 0, word: 'BAT', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 1, word: 'BAD', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 2, word: 'BED', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 3, word: 'BEG', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 4, word: 'BIG', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 5, word: 'DIG', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 6, word: 'DOT', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 7, word: 'COT', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 8, word: 'COG', correct: true, attempts: 1, hintsUsed: 0 },
    { index: 9, word: 'LOG', correct: true, attempts: 1, hintsUsed: 0 }
  ],
  totalScore: 1500,
  completedAt: Date.now()
};

describe('GameBoard Component', () => {
  describe('Rendering', () => {
    test('renders without crashing', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      expect(screen.getByText('CAT')).toBeInTheDocument();
      expect(screen.getByText('DOG')).toBeInTheDocument();
    });

    test('renders placeholder when no ladder provided', () => {
      render(<GameBoard ladder={null} session={null} />);
      expect(screen.getByText('No ladder data available')).toBeInTheDocument();
    });

    test('renders start and end words correctly', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      expect(screen.getByText('Start')).toBeInTheDocument();
      expect(screen.getByText('End')).toBeInTheDocument();
      expect(screen.getByText('CAT')).toBeInTheDocument();
      expect(screen.getByText('DOG')).toBeInTheDocument();
    });

    test('renders correct number of word slots', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      // Should have 10 intermediate word slots (numbers 1-10)
      const wordSlots = document.querySelectorAll('.word-slot-number');
      expect(wordSlots).toHaveLength(10);
    });
  });

  describe('Score and Progress Display', () => {
    test('displays current score correctly', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      expect(screen.getByText('Score:')).toBeInTheDocument();
      expect(screen.getByText('160')).toBeInTheDocument();
    });

    test('displays zero score when no session provided', () => {
      render(<GameBoard ladder={mockLadder} session={null} />);
      
      expect(screen.getByText('Score:')).toBeInTheDocument();
      expect(screen.getByText('0')).toBeInTheDocument();
    });

    test('displays progress correctly', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      // 2 correct guesses out of 10 words
      expect(screen.getByText('2 / 10 words')).toBeInTheDocument();
    });

    test('calculates progress percentage correctly', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const progressFill = document.querySelector('.progress-fill');
      expect(progressFill).toHaveStyle('width: 20%'); // 2/10 = 20%
    });
  });

  describe('Word Slot Display', () => {
    test('displays correct guesses with proper styling', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const batWord = screen.getByText('BAT');
      expect(batWord).toBeInTheDocument();
      expect(batWord.closest('.word-slot')).toHaveClass('word-slot-correct');
    });

    test('displays incorrect guesses with proper styling', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const wrongWord = screen.getByText('WRONG');
      expect(wrongWord).toBeInTheDocument();
      expect(wrongWord.closest('.word-slot')).toHaveClass('word-slot-incorrect');
    });

    test('displays GuessInput for empty slots', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      // Should have GuessInput components for empty slots
      const guessInputs = screen.getAllByRole('textbox');
      expect(guessInputs.length).toBeGreaterThan(0);
      
      // Check that they have the correct placeholders
      const firstEmptyInput = guessInputs[0];
      expect(firstEmptyInput).toHaveAttribute('placeholder', expect.stringContaining('Word'));
    });

    test('displays attempt counts correctly', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      expect(screen.getByText('1 try')).toBeInTheDocument();
      
      // Use more flexible text matching for multi-word text
      const attemptCounts = document.querySelectorAll('.attempt-count');
      const attemptTexts = Array.from(attemptCounts).map(el => el.textContent.trim());
      
      expect(attemptTexts).toContain('1 try');
      expect(attemptTexts).toContain('2 tries');
      expect(attemptTexts).toContain('3 tries');
    });

    test('displays hint indicators correctly', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const hintIndicator = screen.getByText('💡1');
      expect(hintIndicator).toBeInTheDocument();
      expect(hintIndicator).toHaveClass('hint-indicator');
    });

    test('displays correct indicators for correct guesses', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const correctIndicators = screen.getAllByText('✓');
      expect(correctIndicators).toHaveLength(2); // Two correct guesses
    });
  });

  describe('Game Completion', () => {
    test('displays completion message when all words are correct', () => {
      render(<GameBoard ladder={mockLadder} session={mockCompletedSession} />);
      
      expect(screen.getByText('🎉 Congratulations!')).toBeInTheDocument();
      expect(screen.getByText('You completed the word ladder!')).toBeInTheDocument();
      expect(screen.getByText('Final Score:')).toBeInTheDocument();
      expect(screen.getAllByText('1500')).toHaveLength(2); // Score display and final score
    });

    test('does not display completion message for incomplete game', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      expect(screen.queryByText('🎉 Congratulations!')).not.toBeInTheDocument();
    });

    test('shows 100% progress when game is completed', () => {
      render(<GameBoard ladder={mockLadder} session={mockCompletedSession} />);
      
      expect(screen.getByText('10 / 10 words')).toBeInTheDocument();
      const progressFill = document.querySelector('.progress-fill');
      expect(progressFill).toHaveStyle('width: 100%');
    });
  });

  describe('Loading State', () => {
    test('applies loading class when isLoading is true', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} isLoading={true} />);
      
      const wordSlots = document.querySelectorAll('.word-slot');
      wordSlots.forEach(slot => {
        expect(slot).toHaveClass('word-slot-loading');
      });
    });

    test('does not apply loading class when isLoading is false', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} isLoading={false} />);
      
      const wordSlots = document.querySelectorAll('.word-slot');
      wordSlots.forEach(slot => {
        expect(slot).not.toHaveClass('word-slot-loading');
      });
    });
  });

  describe('Edge Cases', () => {
    test('handles empty guesses array', () => {
      const emptySession = {
        ...mockSession,
        guesses: [],
        totalScore: 0
      };
      
      render(<GameBoard ladder={mockLadder} session={emptySession} />);
      
      expect(screen.getByText('0 / 10 words')).toBeInTheDocument();
      expect(screen.getByText('0')).toBeInTheDocument(); // Score
    });

    test('handles session with no guesses property', () => {
      const sessionWithoutGuesses = {
        userId: 'test-user',
        ladderId: 'test-ladder-1',
        totalScore: 0,
        startedAt: Date.now()
      };
      
      render(<GameBoard ladder={mockLadder} session={sessionWithoutGuesses} />);
      
      expect(screen.getByText('0 / 10 words')).toBeInTheDocument();
    });

    test('handles ladder with empty words array', () => {
      const emptyLadder = {
        ...mockLadder,
        words: []
      };
      
      render(<GameBoard ladder={emptyLadder} session={mockSession} />);
      
      expect(screen.getByText('2 / 0 words')).toBeInTheDocument();
    });

    test('handles multiple hints used for single word', () => {
      const sessionWithMultipleHints = {
        ...mockSession,
        guesses: [
          { index: 0, word: 'BAT', correct: true, attempts: 1, hintsUsed: 3 }
        ]
      };
      
      render(<GameBoard ladder={mockLadder} session={sessionWithMultipleHints} />);
      
      const hintIndicator = screen.getByText('💡3');
      expect(hintIndicator).toBeInTheDocument();
      expect(hintIndicator).toHaveAttribute('title', '3 hints used');
    });
  });

  describe('Accessibility', () => {
    test('provides proper titles for hint indicators', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const hintIndicator = screen.getByText('💡1');
      expect(hintIndicator).toHaveAttribute('title', '1 hint used');
    });

    test('provides proper titles for attempt counts', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const attemptCounts = document.querySelectorAll('.attempt-count');
      const singleAttempt = Array.from(attemptCounts).find(el => el.textContent.includes('1 try'));
      const multipleAttempts = Array.from(attemptCounts).find(el => el.textContent.includes('2 tries'));
      
      expect(singleAttempt).toHaveAttribute('title', '1 attempt');
      expect(multipleAttempts).toHaveAttribute('title', '2 attempts');
    });

    test('provides proper title for correct indicator', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      const correctIndicators = screen.getAllByText('✓');
      correctIndicators.forEach(indicator => {
        expect(indicator).toHaveAttribute('title', 'Correct!');
      });
    });
  });

  describe('Responsive Design', () => {
    test('renders all responsive classes correctly', () => {
      render(<GameBoard ladder={mockLadder} session={mockSession} />);
      
      expect(document.querySelector('.game-board')).toBeInTheDocument();
      expect(document.querySelector('.intermediate-words')).toBeInTheDocument();
      expect(document.querySelector('.word-ladder')).toBeInTheDocument();
    });
  });
});