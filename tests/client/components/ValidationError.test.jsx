import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ValidationError from '../../../src/client/components/ValidationError';

describe('ValidationError Component', () => {
  it('renders nothing when no error is provided', () => {
    const { container } = render(<ValidationError error={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders string error message', () => {
    render(<ValidationError error="This field is required" />);
    
    expect(screen.getByText('This field is required')).toBeInTheDocument();
    expect(screen.getByText('⚠️')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('renders error object with message property', () => {
    const error = { message: 'Invalid input format' };
    
    render(<ValidationError error={error} />);
    
    expect(screen.getByText('Invalid input format')).toBeInTheDocument();
  });

  it('renders field-specific error from error object', () => {
    const error = { 
      email: 'Invalid email format',
      password: 'Password too short'
    };
    
    render(<ValidationError error={error} field="email" />);
    
    expect(screen.getByText('Invalid email format')).toBeInTheDocument();
  });

  it('renders default message for invalid error format', () => {
    const error = { someOtherProperty: 'value' };
    
    render(<ValidationError error={error} />);
    
    expect(screen.getByText('Invalid input')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(
      <ValidationError 
        error="Test error" 
        className="custom-error-class" 
      />
    );
    
    const errorElement = screen.getByRole('alert');
    expect(errorElement).toHaveClass('validation-error');
    expect(errorElement).toHaveClass('custom-error-class');
  });

  it('hides icon when showIcon is false', () => {
    render(
      <ValidationError 
        error="Test error" 
        showIcon={false} 
      />
    );
    
    expect(screen.queryByText('⚠️')).not.toBeInTheDocument();
    expect(screen.getByText('Test error')).toBeInTheDocument();
  });

  it('shows icon by default', () => {
    render(<ValidationError error="Test error" />);
    
    expect(screen.getByText('⚠️')).toBeInTheDocument();
  });

  it('handles empty string error', () => {
    const { container } = render(<ValidationError error="" />);
    expect(container.firstChild).toBeNull();
  });

  it('handles undefined error', () => {
    const { container } = render(<ValidationError error={undefined} />);
    expect(container.firstChild).toBeNull();
  });
});