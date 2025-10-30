import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GuessInput from '../../../src/client/components/GuessInput';
import { apiClient } from '../../../src/client/utils/apiClient';

// Mock the API client
jest.mock('../../../src/client/utils/apiClient');

describe('GuessInput Component', () => {
  const defaultProps = {
    index: 0,
    userId: 'test-user',
    ladderId: 'test-ladder',
    onGuessSubmit: jest.fn(),
    onError: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders input field with correct placeholder', () => {
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('placeholder', 'Word 1...');
    });

    it('renders submit button', () => {
      render(<GuessInput {...defaultProps} />);
      
      const button = screen.getByRole('button', { name: /submit guess/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('→');
    });

    it('shows current guess as placeholder when correct', () => {
      render(
        <GuessInput 
          {...defaultProps} 
          currentGuess="test" 
          isCorrect={true} 
        />
      );
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('placeholder', 'test');
    });

    it('disables input when correct', () => {
      render(
        <GuessInput 
          {...defaultProps} 
          isCorrect={true} 
        />
      );
      
      const input = screen.getByRole('textbox');
      const button = screen.getByRole('button');
      
      expect(input).toBeDisabled();
      expect(button).toBeDisabled();
    });

    it('shows loading state', () => {
      render(<GuessInput {...defaultProps} isLoading={true} />);
      
      const input = screen.getByRole('textbox');
      const button = screen.getByRole('button');
      
      expect(input).toBeDisabled();
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent('⟳');
    });
  });

  describe('Input Validation', () => {
    it('shows error for empty input on submit', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      
      // Try to submit empty input by pressing Enter
      await user.click(input);
      await user.keyboard('{Enter}');
      
      expect(screen.getByText('Please enter a word')).toBeInTheDocument();
    });

    it('shows error for short words', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'a');
      
      expect(screen.getByText('Word must be at least 2 letters')).toBeInTheDocument();
    });

    it('shows error for long words', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      // Type exactly 20 characters (maxLength), then try to submit to trigger validation
      await user.type(input, 'a'.repeat(20));
      
      // Manually set a longer value to test validation logic
      fireEvent.change(input, { target: { value: 'a'.repeat(21) } });
      
      expect(screen.getByText('Word must be 20 letters or less')).toBeInTheDocument();
    });

    it('shows error for non-alphabetic characters that result in invalid words', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      // Type only non-alphabetic characters which will result in empty sanitized input
      await user.type(input, '123!@#');
      
      expect(screen.getByText('Please enter a word')).toBeInTheDocument();
    });

    it('accepts valid words', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'valid');
      
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('sanitizes input by removing non-letters', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'te$t@123');
      
      expect(input.value).toBe('te$t@123'); // Input shows what user typed
      // But validation should work on sanitized version (which would be "tet" - valid)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('Guess Submission', () => {
    it('submits valid guess successfully', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          correct: true,
          similarity: 1.0,
          score: 100,
          attempts: 1
        }
      };
      
      apiClient.post.mockResolvedValue(mockResponse);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      const button = screen.getByRole('button');
      
      await user.type(input, 'test');
      await user.click(button);
      
      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/api/guess', {
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0,
          word: 'test'
        });
      });
      
      expect(defaultProps.onGuessSubmit).toHaveBeenCalledWith({
        index: 0,
        word: 'test',
        correct: true,
        similarity: 1.0,
        score: 100,
        attempts: 1
      });
    });

    it('handles incorrect guess with similarity feedback', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          correct: false,
          similarity: 0.7,
          score: 80,
          attempts: 2
        }
      };
      
      apiClient.post.mockResolvedValue(mockResponse);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'wrong');
      await user.click(screen.getByRole('button'));
      
      await waitFor(() => {
        expect(screen.getByText('Close')).toBeInTheDocument();
      });
      
      expect(defaultProps.onGuessSubmit).toHaveBeenCalledWith({
        index: 0,
        word: 'wrong',
        correct: false,
        similarity: 0.7,
        score: 80,
        attempts: 2
      });
    });

    it('submits on Enter key press', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          correct: true,
          similarity: 1.0,
          score: 100,
          attempts: 1
        }
      };
      
      apiClient.post.mockResolvedValue(mockResponse);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'test');
      await user.keyboard('{Enter}');
      
      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalled();
      });
    });

    it('clears input on Escape key press', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'test');
      expect(input.value).toBe('test');
      
      await user.keyboard('{Escape}');
      expect(input.value).toBe('');
    });

    it('prevents submission with validation errors', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      const button = screen.getByRole('button');
      
      await user.type(input, 'a'); // Too short
      await user.click(button);
      
      expect(apiClient.post).not.toHaveBeenCalled();
      expect(screen.getByText('Word must be at least 2 letters')).toBeInTheDocument();
    });

    it('prevents double submission', async () => {
      const user = userEvent.setup();
      // Mock a slow API response
      apiClient.post.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({
          data: { correct: true, similarity: 1.0, score: 100, attempts: 1 }
        }), 100))
      );
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      const button = screen.getByRole('button');
      
      await user.type(input, 'test');
      await user.click(button);
      await user.click(button); // Second click should be ignored
      
      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Error Handling', () => {
    it('handles network errors', async () => {
      const user = userEvent.setup();
      const networkError = new Error('Network error');
      networkError.isNetworkError = () => true;
      
      apiClient.post.mockRejectedValue(networkError);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'test');
      await user.click(screen.getByRole('button'));
      
      await waitFor(() => {
        expect(screen.getByText('Network error. Please check your connection.')).toBeInTheDocument();
      });
      
      expect(defaultProps.onError).toHaveBeenCalledWith(networkError);
    });

    it('handles client errors', async () => {
      const user = userEvent.setup();
      const clientError = new Error('Invalid word');
      clientError.isNetworkError = () => false;
      clientError.isClientError = () => true;
      clientError.isServerError = () => false;
      clientError.message = 'Word not in dictionary';
      
      apiClient.post.mockRejectedValue(clientError);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'test');
      await user.click(screen.getByRole('button'));
      
      await waitFor(() => {
        expect(screen.getByText('Word not in dictionary')).toBeInTheDocument();
      });
    });

    it('handles server errors', async () => {
      const user = userEvent.setup();
      const serverError = new Error('Server error');
      serverError.isNetworkError = () => false;
      serverError.isClientError = () => false;
      serverError.isServerError = () => true;
      
      apiClient.post.mockRejectedValue(serverError);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'test');
      await user.click(screen.getByRole('button'));
      
      await waitFor(() => {
        expect(screen.getByText('Server error. Please try again.')).toBeInTheDocument();
      });
    });
  });

  describe('Similarity Feedback', () => {
    const testCases = [
      { similarity: 0.9, expectedText: 'Very close!', expectedClass: 'similarity-hot' },
      { similarity: 0.7, expectedText: 'Close', expectedClass: 'similarity-warm' },
      { similarity: 0.5, expectedText: 'Getting warmer', expectedClass: 'similarity-lukewarm' },
      { similarity: 0.3, expectedText: 'Cold', expectedClass: 'similarity-cold' },
      { similarity: 0.1, expectedText: 'Very cold', expectedClass: 'similarity-freezing' }
    ];

    testCases.forEach(({ similarity, expectedText, expectedClass }) => {
      it(`shows correct feedback for similarity ${similarity}`, async () => {
        const user = userEvent.setup();
        const mockResponse = {
          data: {
            correct: false,
            similarity,
            score: 60,
            attempts: 3
          }
        };
        
        apiClient.post.mockResolvedValue(mockResponse);
        
        render(<GuessInput {...defaultProps} />);
        
        const input = screen.getByRole('textbox');
        await user.type(input, 'test');
        await user.click(screen.getByRole('button'));
        
        await waitFor(() => {
          const feedback = screen.getByText(expectedText);
          expect(feedback).toBeInTheDocument();
          expect(feedback).toHaveClass(expectedClass);
        });
      });
    });

    it('clears similarity feedback on new input', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          correct: false,
          similarity: 0.7,
          score: 60,
          attempts: 2
        }
      };
      
      apiClient.post.mockResolvedValue(mockResponse);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'test');
      await user.click(screen.getByRole('button'));
      
      await waitFor(() => {
        expect(screen.getByText('Close')).toBeInTheDocument();
      });
      
      // Type new input
      await user.clear(input);
      await user.type(input, 'new');
      
      expect(screen.queryByText('Close')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels', () => {
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      const button = screen.getByRole('button');
      
      expect(input).toHaveAttribute('aria-label', 'Enter guess for word 1');
      expect(button).toHaveAttribute('aria-label', 'Submit guess');
    });

    it('associates error messages with input', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'a');
      
      const errorMessage = screen.getByRole('alert');
      expect(input).toHaveAttribute('aria-describedby', `error-${defaultProps.index}`);
      expect(errorMessage).toHaveAttribute('id', `error-${defaultProps.index}`);
    });

    it('associates similarity feedback with input', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          correct: false,
          similarity: 0.7,
          score: 60,
          attempts: 2
        }
      };
      
      apiClient.post.mockResolvedValue(mockResponse);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'test');
      await user.click(screen.getByRole('button'));
      
      await waitFor(() => {
        const feedback = screen.getByText('Close');
        expect(input).toHaveAttribute('aria-describedby', `similarity-${defaultProps.index}`);
        expect(feedback).toHaveAttribute('id', `similarity-${defaultProps.index}`);
      });
    });

    it('has live regions for dynamic content', async () => {
      const user = userEvent.setup();
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'a');
      
      const errorMessage = screen.getByRole('alert');
      expect(errorMessage).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('Auto Focus', () => {
    it('focuses input when autoFocus is true', () => {
      render(<GuessInput {...defaultProps} autoFocus={true} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveFocus();
    });

    it('does not focus when disabled', () => {
      render(<GuessInput {...defaultProps} autoFocus={true} disabled={true} />);
      
      const input = screen.getByRole('textbox');
      expect(input).not.toHaveFocus();
    });

    it('does not focus when already correct', () => {
      render(<GuessInput {...defaultProps} autoFocus={true} isCorrect={true} />);
      
      const input = screen.getByRole('textbox');
      expect(input).not.toHaveFocus();
    });
  });

  describe('Input Clearing', () => {
    it('clears input when guess becomes correct', () => {
      const { rerender } = render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      fireEvent.change(input, { target: { value: 'test' } });
      expect(input.value).toBe('test');
      
      // Simulate guess becoming correct
      rerender(<GuessInput {...defaultProps} isCorrect={true} />);
      expect(input.value).toBe('');
    });

    it('selects all text after incorrect guess for easy replacement', async () => {
      const user = userEvent.setup();
      const mockResponse = {
        data: {
          correct: false,
          similarity: 0.5,
          score: 60,
          attempts: 2
        }
      };
      
      apiClient.post.mockResolvedValue(mockResponse);
      
      render(<GuessInput {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'wrong');
      await user.click(screen.getByRole('button'));
      
      await waitFor(() => {
        expect(input.selectionStart).toBe(0);
        expect(input.selectionEnd).toBe(5); // Length of 'wrong'
      });
    });
  });
});