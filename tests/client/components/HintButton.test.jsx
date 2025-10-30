import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HintButton from '../../../src/client/components/HintButton';
import { apiClient } from '../../../src/client/utils/apiClient';

// Mock the API client
jest.mock('../../../src/client/utils/apiClient');

describe('HintButton', () => {
  const defaultProps = {
    index: 0,
    userId: 'test-user',
    ladderId: 'test-ladder',
    hintsUsed: 0,
    isCorrect: false,
    disabled: false,
    onHintReceived: jest.fn(),
    onError: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders hint button with correct initial state', () => {
      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button', { name: /request hint for word 1/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Hint');
      expect(button).not.toBeDisabled();
    });

    it('shows hint usage indicators when hints have been used', () => {
      render(<HintButton {...defaultProps} hintsUsed={2} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveTextContent('Hint (2/3)');
      
      // Check for hint indicators
      const indicators = document.querySelectorAll('.hint-dot');
      expect(indicators).toHaveLength(3);
      expect(indicators[0]).toHaveClass('hint-dot-used');
      expect(indicators[1]).toHaveClass('hint-dot-used');
      expect(indicators[2]).toHaveClass('hint-dot-unused');
    });

    it('disables button when maximum hints reached', () => {
      render(<HintButton {...defaultProps} hintsUsed={3} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent('Max Hints');
    });

    it('disables button when word is correct', () => {
      render(<HintButton {...defaultProps} isCorrect={true} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('title', 'Word already solved');
    });

    it('disables button when disabled prop is true', () => {
      render(<HintButton {...defaultProps} disabled={true} />);
      
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('title', 'Hints disabled');
    });
  });

  describe('Hint Request', () => {
    it('makes API call when hint button is clicked', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      expect(apiClient.post).toHaveBeenCalledWith('/api/hint', {
        userId: 'test-user',
        ladderId: 'test-ladder',
        index: 0,
        hintLevel: 1
      });
    });

    it('shows loading state during API call', async () => {
      let resolvePromise;
      const promise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      apiClient.post.mockReturnValue(promise);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      expect(button).toHaveTextContent('...');
      expect(button).toBeDisabled();

      // Resolve the promise
      resolvePromise({
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      });

      await waitFor(() => {
        expect(button).not.toHaveTextContent('...');
      });
    });

    it('calls onHintReceived callback with hint data', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);
      const onHintReceived = jest.fn();

      render(<HintButton {...defaultProps} onHintReceived={onHintReceived} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(onHintReceived).toHaveBeenCalledWith({
          index: 0,
          hint: {
            level: 1,
            type: 'first_letter',
            text: 'C',
            pointsDeducted: 20,
            typeLabel: 'First Letter'
          },
          newHintsUsed: 1
        });
      });
    });
  });

  describe('Hint Modal', () => {
    it('shows hint modal after successful hint request', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('First Letter Hint')).toBeInTheDocument();
        expect(screen.getByText('C')).toBeInTheDocument();
        expect(screen.getByText('-20 points deducted')).toBeInTheDocument();
        expect(screen.getByText('Hint 1 of 3')).toBeInTheDocument();
      });
    });

    it('shows different hint types correctly', async () => {
      const testCases = [
        {
          response: { level: 1, type: 'first_letter', text: 'C', pointsDeducted: 20 },
          expectedTitle: 'First Letter Hint'
        },
        {
          response: { level: 2, type: 'length', text: '5 letters', pointsDeducted: 20 },
          expectedTitle: 'Word Length Hint'
        },
        {
          response: { level: 3, type: 'definition', text: 'A feline animal', pointsDeducted: 20 },
          expectedTitle: 'Definition Hint'
        }
      ];

      for (const testCase of testCases) {
        apiClient.post.mockResolvedValue({ data: testCase.response });
        
        const { unmount } = render(<HintButton {...defaultProps} />);
        
        const button = screen.getByRole('button');
        await userEvent.click(button);

        await waitFor(() => {
          expect(screen.getByText(testCase.expectedTitle)).toBeInTheDocument();
          expect(screen.getByText(testCase.response.text)).toBeInTheDocument();
        });

        unmount();
      }
    });

    it('closes modal when close button is clicked', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('First Letter Hint')).toBeInTheDocument();
      });

      const closeButton = screen.getByRole('button', { name: /close hint/i });
      await userEvent.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByText('First Letter Hint')).not.toBeInTheDocument();
      });
    });

    it('closes modal when overlay is clicked', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('First Letter Hint')).toBeInTheDocument();
      });

      const overlay = document.querySelector('.hint-modal-overlay');
      fireEvent.click(overlay);

      await waitFor(() => {
        expect(screen.queryByText('First Letter Hint')).not.toBeInTheDocument();
      });
    });

    it('does not close modal when modal content is clicked', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('First Letter Hint')).toBeInTheDocument();
      });

      const modal = document.querySelector('.hint-modal');
      fireEvent.click(modal);

      // Modal should still be open
      expect(screen.getByText('First Letter Hint')).toBeInTheDocument();
    });

    it('closes modal when "Got it!" button is clicked', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('First Letter Hint')).toBeInTheDocument();
      });

      const gotItButton = screen.getByText('Got it!');
      await userEvent.click(gotItButton);

      await waitFor(() => {
        expect(screen.queryByText('First Letter Hint')).not.toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('shows error modal when API call fails', async () => {
      const mockError = new Error('Network error');
      mockError.isNetworkError = () => true;
      apiClient.post.mockRejectedValue(mockError);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Error')).toBeInTheDocument();
        expect(screen.getByText('Network error. Please check your connection.')).toBeInTheDocument();
      });
    });

    it('calls onError callback when provided', async () => {
      const mockError = new Error('API error');
      mockError.isNetworkError = () => false;
      mockError.isClientError = () => true;
      apiClient.post.mockRejectedValue(mockError);
      const onError = jest.fn();

      render(<HintButton {...defaultProps} onError={onError} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(mockError);
      });
    });

    it('handles different error types correctly', async () => {
      const errorTypes = [
        {
          error: { isNetworkError: () => true, isClientError: () => false, isServerError: () => false },
          expectedMessage: 'Network error. Please check your connection.'
        },
        {
          error: { isNetworkError: () => false, isClientError: () => true, isServerError: () => false, message: 'Invalid request' },
          expectedMessage: 'Invalid request'
        },
        {
          error: { isNetworkError: () => false, isClientError: () => false, isServerError: () => true },
          expectedMessage: 'Server error. Please try again.'
        },
        {
          error: { isNetworkError: () => false, isClientError: () => false, isServerError: () => false },
          expectedMessage: 'Failed to get hint'
        }
      ];

      for (const { error, expectedMessage } of errorTypes) {
        apiClient.post.mockRejectedValue(error);
        
        const { unmount } = render(<HintButton {...defaultProps} />);
        
        const button = screen.getByRole('button');
        await userEvent.click(button);

        await waitFor(() => {
          expect(screen.getByText(expectedMessage)).toBeInTheDocument();
        });

        unmount();
      }
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels', () => {
      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button', { name: /request hint for word 1/i });
      expect(button).toBeInTheDocument();
    });

    it('has proper title attributes for different states', () => {
      const { rerender } = render(<HintButton {...defaultProps} />);
      
      let button = screen.getByRole('button');
      expect(button).toHaveAttribute('title', 'Get First Letter hint (-20 points)');

      rerender(<HintButton {...defaultProps} hintsUsed={1} />);
      button = screen.getByRole('button');
      expect(button).toHaveAttribute('title', 'Get Word Length hint (-20 points)');

      rerender(<HintButton {...defaultProps} hintsUsed={2} />);
      button = screen.getByRole('button');
      expect(button).toHaveAttribute('title', 'Get Definition hint (-20 points)');

      rerender(<HintButton {...defaultProps} hintsUsed={3} />);
      button = screen.getByRole('button');
      expect(button).toHaveAttribute('title', 'Maximum hints used');

      rerender(<HintButton {...defaultProps} isCorrect={true} />);
      button = screen.getByRole('button');
      expect(button).toHaveAttribute('title', 'Word already solved');

      rerender(<HintButton {...defaultProps} disabled={true} />);
      button = screen.getByRole('button');
      expect(button).toHaveAttribute('title', 'Hints disabled');
    });

    it('has proper modal accessibility attributes', async () => {
      const mockResponse = {
        data: {
          level: 1,
          type: 'first_letter',
          text: 'C',
          pointsDeducted: 20
        }
      };
      apiClient.post.mockResolvedValue(mockResponse);

      render(<HintButton {...defaultProps} />);
      
      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        const closeButton = screen.getByRole('button', { name: /close hint/i });
        expect(closeButton).toBeInTheDocument();
      });
    });
  });

  describe('Progressive Hint Levels', () => {
    it('requests correct hint level based on hints used', async () => {
      const testCases = [
        { hintsUsed: 0, expectedLevel: 1 },
        { hintsUsed: 1, expectedLevel: 2 },
        { hintsUsed: 2, expectedLevel: 3 }
      ];

      for (const { hintsUsed, expectedLevel } of testCases) {
        apiClient.post.mockResolvedValue({
          data: {
            level: expectedLevel,
            type: 'test',
            text: 'test',
            pointsDeducted: 20
          }
        });

        const { unmount } = render(<HintButton {...defaultProps} hintsUsed={hintsUsed} />);
        
        const button = screen.getByRole('button');
        await userEvent.click(button);

        expect(apiClient.post).toHaveBeenCalledWith('/api/hint', {
          userId: 'test-user',
          ladderId: 'test-ladder',
          index: 0,
          hintLevel: expectedLevel
        });

        unmount();
        jest.clearAllMocks();
      }
    });
  });

  describe('Visual States', () => {
    it('applies correct CSS classes based on state', () => {
      const { rerender } = render(<HintButton {...defaultProps} />);
      
      let button = screen.getByRole('button');
      expect(button).toHaveClass('hint-button');
      expect(button).not.toHaveClass('hint-button-used');
      expect(button).not.toHaveClass('hint-button-disabled');

      rerender(<HintButton {...defaultProps} hintsUsed={1} />);
      button = screen.getByRole('button');
      expect(button).toHaveClass('hint-button-used');

      rerender(<HintButton {...defaultProps} hintsUsed={3} />);
      button = screen.getByRole('button');
      expect(button).toHaveClass('hint-button-disabled');
    });
  });
});