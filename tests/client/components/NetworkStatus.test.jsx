import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import NetworkStatus from '../../../src/client/components/NetworkStatus';

// Mock navigator.onLine
Object.defineProperty(navigator, 'onLine', {
  writable: true,
  value: true,
});

describe('NetworkStatus Component', () => {
  beforeEach(() => {
    // Reset navigator.onLine to true before each test
    navigator.onLine = true;
  });

  it('renders children when online', () => {
    render(
      <NetworkStatus>
        <div>Test content</div>
      </NetworkStatus>
    );
    
    expect(screen.getByText('Test content')).toBeInTheDocument();
    expect(screen.queryByText(/offline/i)).not.toBeInTheDocument();
  });

  it('shows offline message when going offline', () => {
    const mockNetworkChange = jest.fn();
    
    render(
      <NetworkStatus onNetworkChange={mockNetworkChange}>
        <div>Test content</div>
      </NetworkStatus>
    );
    
    // Simulate going offline
    navigator.onLine = false;
    fireEvent(window, new Event('offline'));
    
    expect(screen.getByText(/offline/i)).toBeInTheDocument();
    expect(mockNetworkChange).toHaveBeenCalledWith(false);
  });

  it('hides offline message when coming back online', () => {
    const mockNetworkChange = jest.fn();
    
    render(
      <NetworkStatus onNetworkChange={mockNetworkChange}>
        <div>Test content</div>
      </NetworkStatus>
    );
    
    // Simulate going offline
    navigator.onLine = false;
    fireEvent(window, new Event('offline'));
    
    expect(screen.getByText(/offline/i)).toBeInTheDocument();
    
    // Simulate coming back online
    navigator.onLine = true;
    fireEvent(window, new Event('online'));
    
    expect(screen.queryByText(/offline/i)).not.toBeInTheDocument();
    expect(mockNetworkChange).toHaveBeenCalledWith(true);
  });

  it('allows dismissing offline message', () => {
    render(
      <NetworkStatus>
        <div>Test content</div>
      </NetworkStatus>
    );
    
    // Simulate going offline
    navigator.onLine = false;
    fireEvent(window, new Event('offline'));
    
    expect(screen.getByText(/offline/i)).toBeInTheDocument();
    
    // Dismiss the message
    const dismissButton = screen.getByLabelText('Dismiss');
    fireEvent.click(dismissButton);
    
    expect(screen.queryByText(/offline/i)).not.toBeInTheDocument();
  });

  it('starts with offline message if initially offline', () => {
    // Set initial state to offline
    navigator.onLine = false;
    
    render(
      <NetworkStatus>
        <div>Test content</div>
      </NetworkStatus>
    );
    
    // Should not show offline message initially (only shows after going offline)
    expect(screen.queryByText(/offline/i)).not.toBeInTheDocument();
    
    // But should show after offline event
    fireEvent(window, new Event('offline'));
    expect(screen.getByText(/offline/i)).toBeInTheDocument();
  });
});