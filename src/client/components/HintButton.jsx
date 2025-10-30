import React, { useState, memo, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { apiClient } from '../utils/apiClient';
import './HintButton.css';

const HintButton = memo(({ 
  index, 
  userId, 
  ladderId, 
  hintsUsed = 0,
  isCorrect = false,
  disabled = false,
  onHintReceived,
  onError 
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [showHintModal, setShowHintModal] = useState(false);
  const [currentHint, setCurrentHint] = useState(null);

  // Maximum hints per word
  const MAX_HINTS = 3;
  
  // Memoize computed values
  const hintState = useMemo(() => {
    const canRequestHint = hintsUsed < MAX_HINTS && !isCorrect && !disabled;
    const nextHintLevel = hintsUsed + 1;
    
    const getHintTypeLabel = (level) => {
      switch (level) {
        case 1: return 'First Letter';
        case 2: return 'Word Length';
        case 3: return 'Definition';
        default: return 'Hint';
      }
    };

    return {
      canRequestHint,
      nextHintLevel,
      nextHintTypeLabel: getHintTypeLabel(nextHintLevel)
    };
  }, [hintsUsed, isCorrect, disabled, MAX_HINTS]);

  const handleHintRequest = useCallback(async () => {
    if (!hintState.canRequestHint || isLoading) {
      return;
    }

    setIsLoading(true);

    try {
      // Call parent callback with hint request
      if (onHintReceived) {
        await onHintReceived(index, hintState.nextHintLevel);
      }

      // Show success feedback (parent will update props)
      setCurrentHint({
        level: hintState.nextHintLevel,
        type: hintState.nextHintTypeLabel,
        text: 'Hint received!',
        pointsDeducted: 20,
        typeLabel: hintState.nextHintTypeLabel
      });
      setShowHintModal(true);

    } catch (error) {
      console.error('Error requesting hint:', error);
      
      let errorMessage = 'Failed to get hint';
      if (error && typeof error.isNetworkError === 'function' && error.isNetworkError()) {
        errorMessage = 'Network error. Please check your connection.';
      } else if (error && typeof error.isClientError === 'function' && error.isClientError()) {
        errorMessage = error.message || 'Invalid hint request';
      } else if (error && typeof error.isServerError === 'function' && error.isServerError()) {
        errorMessage = 'Server error. Please try again.';
      } else if (error && error.message) {
        errorMessage = error.message;
      }

      // Always show error in modal for user feedback
      setCurrentHint({
        error: true,
        message: errorMessage
      });
      setShowHintModal(true);

      // Also call error handler if provided
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [hintState.canRequestHint, isLoading, onHintReceived, index, hintState.nextHintLevel, hintState.nextHintTypeLabel, onError]);

  const closeHintModal = useCallback(() => {
    setShowHintModal(false);
    setCurrentHint(null);
  }, []);

  // Memoize button text and classes
  const buttonText = useMemo(() => {
    if (isLoading) return '...';
    if (hintsUsed === 0) return 'Hint';
    if (hintsUsed >= MAX_HINTS) return 'Max Hints';
    return `Hint (${hintsUsed}/${MAX_HINTS})`;
  }, [isLoading, hintsUsed, MAX_HINTS]);

  const buttonClasses = useMemo(() => {
    let classes = 'hint-button';
    
    if (!hintState.canRequestHint) {
      classes += ' hint-button-disabled';
    } else if (hintsUsed > 0) {
      classes += ' hint-button-used';
    }
    
    if (isLoading) {
      classes += ' hint-button-loading';
    }
    
    return classes;
  }, [hintState.canRequestHint, hintsUsed, isLoading]);

  // Memoize hint indicators
  const hintIndicators = useMemo(() => {
    if (hintsUsed === 0) return null;

    return (
      <div className="hint-indicators">
        {Array.from({ length: MAX_HINTS }, (_, i) => (
          <span 
            key={i}
            className={`hint-dot ${i < hintsUsed ? 'hint-dot-used' : 'hint-dot-unused'}`}
            title={i < hintsUsed ? `Hint ${i + 1} used` : `Hint ${i + 1} available`}
          />
        ))}
      </div>
    );
  }, [hintsUsed, MAX_HINTS]);

  return (
    <>
      <div className="hint-button-container">
        <button
          type="button"
          className={buttonClasses}
          onClick={handleHintRequest}
          disabled={!hintState.canRequestHint || isLoading}
          title={
            isCorrect ? 'Word already solved' :
            hintsUsed >= MAX_HINTS ? 'Maximum hints used' :
            disabled ? 'Hints disabled' :
            `Get ${hintState.nextHintTypeLabel} hint (-20 points)`
          }
          aria-label={`Request hint for word ${index + 1}`}
        >
          <span className="hint-button-icon">💡</span>
          <span className="hint-button-text">{buttonText}</span>
        </button>
        
        {hintIndicators}
      </div>

      {/* Hint Modal */}
      {showHintModal && (
        <div className="hint-modal-overlay" onClick={closeHintModal}>
          <div className="hint-modal" onClick={(e) => e.stopPropagation()}>
            <div className="hint-modal-header">
              <h3 className="hint-modal-title">
                {currentHint?.error ? 'Error' : `${currentHint?.typeLabel} Hint`}
              </h3>
              <button 
                className="hint-modal-close"
                onClick={closeHintModal}
                aria-label="Close hint"
              >
                ×
              </button>
            </div>
            
            <div className="hint-modal-content">
              {currentHint?.error ? (
                <div className="hint-error">
                  <p>{currentHint.message}</p>
                </div>
              ) : (
                <>
                  <div className="hint-text">
                    {currentHint?.text}
                  </div>
                  
                  <div className="hint-penalty">
                    <span className="penalty-icon">⚠️</span>
                    <span className="penalty-text">
                      -{currentHint?.pointsDeducted} points deducted
                    </span>
                  </div>
                  
                  <div className="hint-progress">
                    <span className="hint-level">
                      Hint {currentHint?.level} of {MAX_HINTS}
                    </span>
                  </div>
                </>
              )}
            </div>
            
            <div className="hint-modal-footer">
              <button 
                className="hint-modal-button"
                onClick={closeHintModal}
              >
                {currentHint?.error ? 'OK' : 'Got it!'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});

HintButton.propTypes = {
  index: PropTypes.number.isRequired,
  userId: PropTypes.string.isRequired,
  ladderId: PropTypes.string.isRequired,
  hintsUsed: PropTypes.number,
  isCorrect: PropTypes.bool,
  disabled: PropTypes.bool,
  onHintReceived: PropTypes.func,
  onError: PropTypes.func
};

HintButton.displayName = 'HintButton';

export default HintButton;