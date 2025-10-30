import React, { useState, useRef, useEffect, memo, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { apiClient } from '../utils/apiClient';
import { isValidWord, normalizeWord, sanitizeUserInput } from '../../shared/validation';
import './GuessInput.css';

const GuessInput = memo(({ 
  index, 
  userId, 
  ladderId, 
  currentGuess, 
  isCorrect, 
  isLoading, 
  onGuessSubmit, 
  onError,
  disabled = false,
  autoFocus = false 
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [similarity, setSimilarity] = useState(null);
  const inputRef = useRef(null);

  // Auto-focus when component mounts or autoFocus changes
  useEffect(() => {
    if (autoFocus && inputRef.current && !disabled && !isCorrect) {
      inputRef.current.focus();
    }
  }, [autoFocus, disabled, isCorrect]);

  // Clear input when guess is correct
  useEffect(() => {
    if (isCorrect) {
      setInputValue('');
      setSimilarity(null);
      setValidationError('');
    }
  }, [isCorrect]);

  // Memoize validation function to prevent recreation on every render
  const validateInput = useCallback((value) => {
    const sanitized = sanitizeUserInput(value);
    
    if (!sanitized) {
      return 'Please enter a word';
    }
    
    if (!isValidWord(sanitized)) {
      if (sanitized.length < 2) {
        return 'Word must be at least 2 letters';
      }
      if (sanitized.length > 20) {
        return 'Word must be 20 letters or less';
      }
      return 'Please enter only letters';
    }
    
    return '';
  }, []);

  const handleInputChange = useCallback((e) => {
    const value = e.target.value;
    setInputValue(value);
    
    // Clear previous similarity feedback
    setSimilarity(null);
    
    // Real-time validation - only show errors for non-empty inputs
    if (value.trim()) {
      const error = validateInput(value);
      setValidationError(error);
    } else {
      setValidationError('');
    }
  }, [validateInput]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    if (isSubmitting || disabled || isCorrect) {
      return;
    }

    const sanitizedWord = sanitizeUserInput(inputValue);
    const normalizedWord = normalizeWord(sanitizedWord);
    
    // Final validation before submission
    const error = validateInput(inputValue);
    if (error) {
      setValidationError(error);
      inputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setValidationError('');

    try {
      // Call parent callback with guess
      if (onGuessSubmit) {
        await onGuessSubmit(index, normalizedWord);
      }

      // Clear input if guess was successful (parent will update props)
      setInputValue('');
      setSimilarity(null);

    } catch (error) {
      console.error('Error submitting guess:', error);
      
      let errorMessage = 'Failed to submit guess';
      if (error && typeof error.isNetworkError === 'function' && error.isNetworkError()) {
        errorMessage = 'Network error. Please check your connection.';
      } else if (error && typeof error.isClientError === 'function' && error.isClientError()) {
        errorMessage = error.message || 'Invalid guess';
      } else if (error && typeof error.isServerError === 'function' && error.isServerError()) {
        errorMessage = 'Server error. Please try again.';
      } else if (error && error.message) {
        errorMessage = error.message;
      }
      
      setValidationError(errorMessage);
      
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, disabled, isCorrect, inputValue, validateInput, onGuessSubmit, index, onError]);

  const handleKeyDown = useCallback((e) => {
    // Submit on Enter
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
    
    // Clear input on Escape
    if (e.key === 'Escape') {
      setInputValue('');
      setValidationError('');
      setSimilarity(null);
    }
  }, [handleSubmit]);

  // Memoize input classes to prevent recalculation
  const inputClasses = useMemo(() => {
    let classes = 'guess-input-field';
    
    if (isCorrect) {
      classes += ' guess-input-correct';
    } else if (validationError) {
      classes += ' guess-input-error';
    } else if (similarity !== null) {
      if (similarity >= 0.8) {
        classes += ' guess-input-close';
      } else if (similarity >= 0.5) {
        classes += ' guess-input-warm';
      } else {
        classes += ' guess-input-cold';
      }
    }
    
    if (isSubmitting || isLoading) {
      classes += ' guess-input-loading';
    }
    
    if (disabled) {
      classes += ' guess-input-disabled';
    }
    
    return classes;
  }, [isCorrect, validationError, similarity, isSubmitting, isLoading, disabled]);

  // Memoize similarity feedback
  const similarityFeedback = useMemo(() => {
    if (similarity === null || isCorrect) return null;
    
    if (similarity >= 0.8) {
      return { text: 'Very close!', level: 'hot' };
    } else if (similarity >= 0.6) {
      return { text: 'Close', level: 'warm' };
    } else if (similarity >= 0.4) {
      return { text: 'Getting warmer', level: 'lukewarm' };
    } else if (similarity >= 0.2) {
      return { text: 'Cold', level: 'cold' };
    } else {
      return { text: 'Very cold', level: 'freezing' };
    }
  }, [similarity, isCorrect]);

  return (
    <div className="guess-input-container">
      <form onSubmit={handleSubmit} className="guess-input-form">
        <div className="guess-input-wrapper">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            className={inputClasses}
            placeholder={isCorrect ? currentGuess : `Word ${index + 1}...`}
            disabled={disabled || isCorrect || isSubmitting || isLoading}
            maxLength={20}
            autoComplete="off"
            spellCheck="false"
            aria-label={`Enter guess for word ${index + 1}`}
            aria-describedby={
              validationError ? `error-${index}` : 
              similarityFeedback ? `similarity-${index}` : undefined
            }
          />
          
          <button
            type="submit"
            className="guess-submit-button"
            disabled={
              disabled || 
              isCorrect || 
              isSubmitting || 
              isLoading || 
              !inputValue.trim() || 
              !!validationError
            }
            aria-label="Submit guess"
          >
            {isSubmitting || isLoading ? (
              <span className="loading-spinner" aria-hidden="true">⟳</span>
            ) : (
              '→'
            )}
          </button>
        </div>
        
        {/* Error message */}
        {validationError && (
          <div 
            id={`error-${index}`}
            className="guess-input-error-message"
            role="alert"
            aria-live="polite"
          >
            {validationError}
          </div>
        )}
        
        {/* Similarity feedback */}
        {similarityFeedback && !validationError && (
          <div 
            id={`similarity-${index}`}
            className={`guess-input-similarity similarity-${similarityFeedback.level}`}
            aria-live="polite"
          >
            {similarityFeedback.text}
          </div>
        )}
      </form>
    </div>
  );
});

GuessInput.propTypes = {
  index: PropTypes.number.isRequired,
  userId: PropTypes.string.isRequired,
  ladderId: PropTypes.string.isRequired,
  currentGuess: PropTypes.string,
  isCorrect: PropTypes.bool,
  isLoading: PropTypes.bool,
  onGuessSubmit: PropTypes.func.isRequired,
  onError: PropTypes.func,
  disabled: PropTypes.bool,
  autoFocus: PropTypes.bool
};

GuessInput.displayName = 'GuessInput';

export default GuessInput;