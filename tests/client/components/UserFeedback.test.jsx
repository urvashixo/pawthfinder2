import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import UserFeedback from '../../../src/client/components/UserFeedback';
import { ApiError } from '../../../src/client/utils/apiClient';

describe('UserFeedback Component', () => {
  it('renders basic info message', () => {
    render(
      <UserFeedback 
        type="info" 
        message="This is an info message" 
      />
    );
    
    expect(screen.getByText('This is an info message')).toBeInTheDocument();
    expect(screen.getByText('ℹ️')).toBeInTheDocument();
  });

  it('renders error message with retry button', () => {
    const mockRetry = jest.fn();
    
    render(
      <UserFeedback 
        type="error" 
        message="Something went wrong" 
        onRetry={mockRetry}
      />
    );
    
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('❌')).toBeInTheDocument();
    
    const retryButton = screen.getByText('Try Again');
    expect(retryButton).toBeInTheDocument();
    
    fireEvent.click(retryButton);
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it('handles ApiError objects correctly', () => {
    const apiError = new ApiError(404, 'Resource not found', 'NOT_FOUND');
    
    render(
      <UserFeedback 
        error={apiError}
      />
    );
    
    expect(screen.getByText('Resource not found')).toBeInTheDocument();
  });

  it('shows offline-specific message for offline errors', () => {
    const offlineError = new ApiError(0, 'Offline', 'OFFLINE_ERROR');
    
    render(
      <UserFeedback 
        error={offlineError}
      />
    );
    
    expect(screen.getByText('You appear to be offline. Please check your internet connection and try again.')).toBeInTheDocument();
    expect(screen.getByText('📡')).toBeInTheDocument();
    expect(screen.getByText('Check your internet connection and try again.')).toBeInTheDocument();
  });

  it('shows retry button for retryable errors', () => {
    const networkError = new ApiError(0, 'Network error', 'NETWORK_ERROR');
    const mockRetry = jest.fn();
    
    render(
      <UserFeedback 
        error={networkError}
        onRetry={mockRetry}
      />
    );
    
    const retryButton = screen.getByText('Try Again');
    expect(retryButton).toBeInTheDocument();
    
    fireEvent.click(retryButton);
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it('shows refresh button for network errors', () => {
    const networkError = new ApiError(0, 'Network error', 'NETWORK_ERROR');
    const mockRefresh = jest.fn();
    
    render(
      <UserFeedback 
        error={networkError}
        onRefresh={mockRefresh}
      />
    );
    
    const refreshButton = screen.getByText('Refresh Page');
    expect(refreshButton).toBeInTheDocument();
    
    fireEvent.click(refreshButton);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('auto-hides non-error messages', async () => {
    const mockDismiss = jest.fn();
    
    render(
      <UserFeedback 
        type="success" 
        message="Success message" 
        autoHide={true}
        duration={100}
        onDismiss={mockDismiss}
      />
    );
    
    expect(screen.getByText('Success message')).toBeInTheDocument();
    
    await waitFor(() => {
      expect(mockDismiss).toHaveBeenCalledTimes(1);
    }, { timeout: 200 });
  });

  it('does not auto-hide error messages', async () => {
    const mockDismiss = jest.fn();
    
    render(
      <UserFeedback 
        type="error" 
        message="Error message" 
        autoHide={true}
        duration={100}
        onDismiss={mockDismiss}
      />
    );
    
    expect(screen.getByText('Error message')).toBeInTheDocument();
    
    // Wait longer than duration to ensure it doesn't auto-hide
    await new Promise(resolve => setTimeout(resolve, 150));
    expect(mockDismiss).not.toHaveBeenCalled();
    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('shows error details when requested', () => {
    const apiError = new ApiError(500, 'Server error', 'SERVER_ERROR', { detail: 'test' });
    
    render(
      <UserFeedback 
        error={apiError}
        showDetails={true}
      />
    );
    
    const detailsButton = screen.getByText('Show Details');
    expect(detailsButton).toBeInTheDocument();
    
    fireEvent.click(detailsButton);
    
    expect(screen.getByText('Hide Details')).toBeInTheDocument();
    expect(screen.getByText('Technical Details')).toBeInTheDocument();
    expect(screen.getByText('SERVER_ERROR')).toBeInTheDocument();
    expect(screen.getByText('500')).toBeInTheDocument();
  });

  it('dismisses when dismiss button is clicked', () => {
    const mockDismiss = jest.fn();
    
    render(
      <UserFeedback 
        type="info" 
        message="Dismissible message" 
        onDismiss={mockDismiss}
      />
    );
    
    const dismissButton = screen.getByLabelText('Dismiss');
    expect(dismissButton).toBeInTheDocument();
    
    fireEvent.click(dismissButton);
    expect(mockDismiss).toHaveBeenCalledTimes(1);
  });

  it('applies correct CSS classes for different types', () => {
    const { rerender } = render(
      <UserFeedback type="success" message="Success" />
    );
    
    expect(screen.getByText('Success').closest('.user-feedback')).toHaveClass('user-feedback-success');
    
    rerender(<UserFeedback type="warning" message="Warning" />);
    expect(screen.getByText('Warning').closest('.user-feedback')).toHaveClass('user-feedback-warning');
    
    rerender(<UserFeedback type="error" message="Error" />);
    expect(screen.getByText('Error').closest('.user-feedback')).toHaveClass('user-feedback-error');
  });
});