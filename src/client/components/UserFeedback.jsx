import React from 'react';
import { ApiError } from '../utils/apiClient';

const UserFeedback = ({ 
  type = 'info', 
  message, 
  error = null,
  onRetry = null,
  onDismiss = null,
  onRefresh = null,
  autoHide = false,
  duration = 5000,
  showDetails = false 
}) => {
  const [isVisible, setIsVisible] = React.useState(true);
  const [showErrorDetails, setShowErrorDetails] = React.useState(false);

  React.useEffect(() => {
    if (autoHide && duration > 0 && type !== 'error') {
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onDismiss) onDismiss();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [autoHide, duration, onDismiss, type]);

  if (!isVisible) {
    return null;
  }

  const getIcon = (displayType) => {
    switch (displayType) {
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'offline':
        return '📡';
      case 'info':
      default:
        return 'ℹ️';
    }
  };

  const getDisplayMessage = () => {
    if (error instanceof ApiError) {
      return error.getUserMessage();
    }
    return message;
  };

  const getErrorType = () => {
    if (error instanceof ApiError) {
      if (error.isOfflineError()) return 'offline';
      if (error.isTimeoutError()) return 'warning';
      if (error.isNetworkError()) return 'error';
      if (error.isServerError()) return 'error';
    }
    return type;
  };

  const canRetry = () => {
    if (error instanceof ApiError) {
      return error.isRetryable();
    }
    return !!onRetry;
  };

  const handleDismiss = () => {
    setIsVisible(false);
    if (onDismiss) onDismiss();
  };

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    }
  };

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      window.location.reload();
    }
  };

  const toggleErrorDetails = () => {
    setShowErrorDetails(!showErrorDetails);
  };

  const displayType = getErrorType();
  const displayMessage = getDisplayMessage();

  return (
    <div className={`user-feedback user-feedback-${displayType}`}>
      <div className="feedback-content">
        <span className="feedback-icon">{getIcon(displayType)}</span>
        <div className="feedback-text">
          <span className="feedback-message">{displayMessage}</span>
          
          {error instanceof ApiError && error.isOfflineError() && (
            <div className="feedback-subtitle">
              Check your internet connection and try again.
            </div>
          )}
          
          {showDetails && error && (
            <button 
              onClick={toggleErrorDetails}
              className="btn btn-link btn-sm"
            >
              {showErrorDetails ? 'Hide Details' : 'Show Details'}
            </button>
          )}
        </div>
      </div>
      
      <div className="feedback-actions">
        {canRetry() && (
          <button 
            onClick={handleRetry}
            className="btn btn-sm btn-primary"
          >
            Try Again
          </button>
        )}
        
        {error instanceof ApiError && error.isNetworkError() && (
          <button 
            onClick={handleRefresh}
            className="btn btn-sm btn-secondary"
          >
            Refresh Page
          </button>
        )}
        
        {onDismiss && (
          <button 
            onClick={handleDismiss}
            className="btn btn-sm btn-ghost"
            aria-label="Dismiss"
          >
            ×
          </button>
        )}
      </div>

      {showErrorDetails && error && (
        <details className="error-details">
          <summary>Technical Details</summary>
          <div className="error-details-content">
            {error instanceof ApiError && (
              <>
                <p><strong>Error Code:</strong> {error.code || 'Unknown'}</p>
                <p><strong>Status:</strong> {error.status || 'N/A'}</p>
                {error.details && (
                  <p><strong>Details:</strong> {JSON.stringify(error.details, null, 2)}</p>
                )}
              </>
            )}
            {error.stack && process.env.NODE_ENV === 'development' && (
              <pre className="error-stack">{error.stack}</pre>
            )}
          </div>
        </details>
      )}
    </div>
  );
};

export default UserFeedback;