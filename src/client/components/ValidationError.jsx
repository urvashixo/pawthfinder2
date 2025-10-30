import React from 'react';

const ValidationError = ({ 
  error, 
  field = null, 
  className = '',
  showIcon = true 
}) => {
  if (!error) {
    return null;
  }

  const getErrorMessage = () => {
    if (typeof error === 'string') {
      return error;
    }
    
    if (error.message) {
      return error.message;
    }
    
    if (field && error[field]) {
      return error[field];
    }
    
    return 'Invalid input';
  };

  return (
    <div className={`validation-error ${className}`} role="alert">
      {showIcon && <span className="validation-error-icon">⚠️</span>}
      <span className="validation-error-message">
        {getErrorMessage()}
      </span>
    </div>
  );
};

export default ValidationError;