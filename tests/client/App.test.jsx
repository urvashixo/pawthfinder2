import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from '../../src/client/App';

// Mock the API client
jest.mock('../../src/client/utils/apiClient', () => ({
  apiClient: {
    get: jest.fn()
  }
}));

import { apiClient } from '../../src/client/utils/apiClient';

describe('App Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders loading spinner initially', () => {
    // Mock API call to never resolve
    apiClient.get.mockImplementation(() => new Promise(() => {}));
    
    render(<App />);
    
    expect(screen.getByText('Loading Pawthfinder...')).toBeInTheDocument();
  });

  test('renders game header and title', async () => {
    // Mock successful API response
    apiClient.get.mockResolvedValue({
      data: {
        id: 'test-ladder',
        startWord: 'cat',
        endWord: 'dog',
        words: ['cot', 'dot'],
        hints: [
          { firstLetter: 'c', length: 3, definition: 'Small bed' },
          { firstLetter: 'd', length: 3, definition: 'Small spot' }
        ],
        difficulty: 'easy',
        createdAt: Date.now()
      }
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('🐾 Pawthfinder')).toBeInTheDocument();
      expect(screen.getByText('Connect the words through the ladder!')).toBeInTheDocument();
    });
  });

  test('displays game data when loaded successfully', async () => {
    const mockGameData = {
      id: 'test-ladder',
      startWord: 'cat',
      endWord: 'dog',
      words: ['cot', 'dot'],
      hints: [
        { firstLetter: 'c', length: 3, definition: 'Small bed' },
        { firstLetter: 'd', length: 3, definition: 'Small spot' }
      ],
      difficulty: 'easy',
      createdAt: Date.now()
    };

    apiClient.get.mockResolvedValue({
      data: mockGameData
    });

    render(<App />);

    await waitFor(() => {
      // Check that the GameBoard is rendered with the correct start and end words
      expect(screen.getByText('cat')).toBeInTheDocument();
      expect(screen.getByText('dog')).toBeInTheDocument();
      expect(screen.getByText('Start')).toBeInTheDocument();
      expect(screen.getByText('End')).toBeInTheDocument();
      expect(screen.getByText('Score:')).toBeInTheDocument();
    });
  });

  test('displays error message when API call fails', async () => {
    apiClient.get.mockRejectedValue(new Error('Network error'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Failed to initialize game. Please try again.')).toBeInTheDocument();
    });
  });

  test('calls API endpoint on initialization', async () => {
    apiClient.get.mockResolvedValue({
      data: { 
        id: 'test-ladder',
        startWord: 'cat', 
        endWord: 'dog',
        words: ['cot', 'dot'],
        hints: [
          { firstLetter: 'c', length: 3, definition: 'Small bed' },
          { firstLetter: 'd', length: 3, definition: 'Small spot' }
        ],
        difficulty: 'easy',
        createdAt: Date.now()
      }
    });

    render(<App />);

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith('/api/ladder');
    });
  });
});