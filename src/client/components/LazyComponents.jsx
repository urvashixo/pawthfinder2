/**
 * Lazy-loaded components for code splitting and bundle optimization
 * Components are loaded on-demand to reduce initial bundle size
 */

import React, { lazy, Suspense } from 'react';
import LoadingSpinner from './LoadingSpinner';

// Lazy load heavy components
const LazyLeaderboard = lazy(() => import('./Leaderboard'));
const LazyGameBoard = lazy(() => import('./GameBoard'));

// Error boundary for lazy components
class LazyComponentErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Lazy component loading error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="lazy-component-error">
          <h3>Failed to load component</h3>
          <p>Please refresh the page to try again.</p>
          <button onClick={() => window.location.reload()}>
            Refresh Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Wrapper component for lazy loading with error boundary and loading state
const LazyWrapper = ({ children, fallback = <LoadingSpinner /> }) => (
  <LazyComponentErrorBoundary>
    <Suspense fallback={fallback}>
      {children}
    </Suspense>
  </LazyComponentErrorBoundary>
);

// Lazy-loaded Leaderboard component
export const Leaderboard = (props) => (
  <LazyWrapper fallback={<LoadingSpinner message="Loading leaderboard..." />}>
    <LazyLeaderboard {...props} />
  </LazyWrapper>
);

// Lazy-loaded GameBoard component
export const GameBoard = (props) => (
  <LazyWrapper fallback={<LoadingSpinner message="Loading game..." />}>
    <LazyGameBoard {...props} />
  </LazyWrapper>
);

// Preload components for better UX
export const preloadComponents = () => {
  // Preload components after initial render
  setTimeout(() => {
    import('./Leaderboard');
    import('./GameBoard');
  }, 1000);
};

export default {
  Leaderboard,
  GameBoard,
  preloadComponents
};