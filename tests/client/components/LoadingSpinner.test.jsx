import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import LoadingSpinner from '../../../src/client/components/LoadingSpinner';

describe('LoadingSpinner Component', () => {
  test('renders with default message', () => {
    render(<LoadingSpinner />);
    
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(document.querySelector('.loading-spinner')).toBeInTheDocument();
  });

  test('renders with custom message', () => {
    render(<LoadingSpinner message="Loading game data..." />);
    
    expect(screen.getByText('Loading game data...')).toBeInTheDocument();
  });

  test('renders without message when showMessage is false', () => {
    render(<LoadingSpinner message="Test message" showMessage={false} />);
    
    expect(screen.queryByText('Test message')).not.toBeInTheDocument();
  });

  test('applies correct size class', () => {
    const { container } = render(<LoadingSpinner size="large" />);
    
    expect(container.querySelector('.spinner-large')).toBeInTheDocument();
  });

  test('renders spinner circles', () => {
    const { container } = render(<LoadingSpinner />);
    
    const circles = container.querySelectorAll('.spinner-circle');
    expect(circles).toHaveLength(4);
  });
});