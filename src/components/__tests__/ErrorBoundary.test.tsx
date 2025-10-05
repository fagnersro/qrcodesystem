import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ErrorBoundary, useErrorHandler } from '../ErrorBoundary';

// Mock the Button component
jest.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, variant, className, ...props }: any) => (
    <button 
      onClick={onClick} 
      className={`${variant || 'default'} ${className || ''}`}
      {...props}
    >
      {children}
    </button>
  ),
}));

// Component that throws an error for testing
const ThrowError = ({ shouldThrow = false }: { shouldThrow?: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test error message');
  }
  return <div>No error</div>;
};

// Component that throws an error on render
const AlwaysThrowError = () => {
  throw new Error('Always throws error');
};

describe('ErrorBoundary', () => {
  const originalConsoleError = console.error;
  
  beforeEach(() => {
    // Mock console.error to avoid noise in test output
    console.error = jest.fn();
  });

  afterEach(() => {
    console.error = originalConsoleError;
  });

  describe('Normal Operation', () => {
    it('should render children when no error occurs', () => {
      render(
        <ErrorBoundary>
          <div>Test content</div>
        </ErrorBoundary>
      );

      expect(screen.getByText('Test content')).toBeInTheDocument();
    });

    it('should not interfere with normal component rendering', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>
      );

      expect(screen.getByText('No error')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should catch and display error when child component throws', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Algo deu errado')).toBeInTheDocument();
      expect(screen.getByText(/Ocorreu um erro inesperado/)).toBeInTheDocument();
      expect(screen.getByText('Tentar Novamente')).toBeInTheDocument();
      expect(screen.getByText('Recarregar Página')).toBeInTheDocument();
    });

    it('should log error to console when error is caught', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      expect(console.error).toHaveBeenCalledWith(
        'ErrorBoundary caught an error:',
        expect.any(Error),
        expect.any(Object)
      );
    });

    it('should display custom fallback when provided', () => {
      const customFallback = <div>Custom error message</div>;

      render(
        <ErrorBoundary fallback={customFallback}>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Custom error message')).toBeInTheDocument();
      expect(screen.queryByText('Algo deu errado')).not.toBeInTheDocument();
    });
  });

  describe('Error Recovery', () => {
    it('should recover when retry button is clicked', () => {
      const { rerender } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Error should be displayed
      expect(screen.getByText('Algo deu errado')).toBeInTheDocument();

      // Click retry button
      fireEvent.click(screen.getByText('Tentar Novamente'));

      // Re-render with no error
      rerender(
        <ErrorBoundary>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>
      );

      expect(screen.getByText('No error')).toBeInTheDocument();
      expect(screen.queryByText('Algo deu errado')).not.toBeInTheDocument();
    });

    it('should reload page when reload button is clicked', () => {
      const mockReload = jest.fn();
      Object.defineProperty(window, 'location', {
        value: { reload: mockReload },
        writable: true,
      });

      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      fireEvent.click(screen.getByText('Recarregar Página'));

      expect(mockReload).toHaveBeenCalled();
    });
  });

  describe('Development Mode', () => {
    const originalEnv = process.env.NODE_ENV;

    afterEach(() => {
      process.env.NODE_ENV = originalEnv;
    });

    it('should show error details in development mode', () => {
      process.env.NODE_ENV = 'development';

      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Detalhes do erro (desenvolvimento)')).toBeInTheDocument();
      
      // Click to expand details
      fireEvent.click(screen.getByText('Detalhes do erro (desenvolvimento)'));
      
      expect(screen.getByText(/Always throws error/)).toBeInTheDocument();
    });

    it('should not show error details in production mode', () => {
      process.env.NODE_ENV = 'production';

      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      expect(screen.queryByText('Detalhes do erro (desenvolvimento)')).not.toBeInTheDocument();
    });
  });

  describe('Component State Management', () => {
    it('should maintain error state until retry is clicked', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      // Error should persist
      expect(screen.getByText('Algo deu errado')).toBeInTheDocument();
      
      // Re-render should still show error
      expect(screen.getByText('Algo deu errado')).toBeInTheDocument();
    });

    it('should reset error state when retry is clicked', () => {
      const TestComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
        if (shouldThrow) throw new Error('Test error');
        return <div>Success</div>;
      };

      let shouldThrow = true;
      const { rerender } = render(
        <ErrorBoundary>
          <TestComponent shouldThrow={shouldThrow} />
        </ErrorBoundary>
      );

      // Error should be displayed
      expect(screen.getByText('Algo deu errado')).toBeInTheDocument();

      // Change prop and click retry
      shouldThrow = false;
      fireEvent.click(screen.getByText('Tentar Novamente'));

      rerender(
        <ErrorBoundary>
          <TestComponent shouldThrow={shouldThrow} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Success')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper button roles and attributes', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      const retryButton = screen.getByRole('button', { name: /tentar novamente/i });
      const reloadButton = screen.getByRole('button', { name: /recarregar página/i });

      expect(retryButton).toBeInTheDocument();
      expect(reloadButton).toBeInTheDocument();
    });

    it('should have proper heading structure', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      const heading = screen.getByRole('heading', { level: 2 });
      expect(heading).toHaveTextContent('Algo deu errado');
    });

    it('should provide clear error description', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText(/Ocorreu um erro inesperado/)).toBeInTheDocument();
    });
  });

  describe('Styling and Layout', () => {
    it('should apply correct CSS classes for layout', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      const container = screen.getByText('Algo deu errado').closest('div');
      expect(container).toHaveClass('flex', 'flex-col', 'items-center', 'justify-center');
    });

    it('should apply correct button styling', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowError />
        </ErrorBoundary>
      );

      const retryButton = screen.getByText('Tentar Novamente');
      const reloadButton = screen.getByText('Recarregar Página');

      expect(retryButton).toHaveClass('w-full');
      expect(reloadButton).toHaveClass('outline', 'w-full');
    });
  });

  describe('Error Information', () => {
    it('should capture error information correctly', () => {
      const TestErrorBoundary = class extends ErrorBoundary {
        componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
          super.componentDidCatch(error, errorInfo);
          // Verify error information is captured
          expect(error.message).toBe('Always throws error');
          expect(errorInfo.componentStack).toBeDefined();
        }
      };

      render(
        <TestErrorBoundary>
          <AlwaysThrowError />
        </TestErrorBoundary>
      );
    });
  });
});

describe('useErrorHandler', () => {
  it('should log error when called', () => {
    const errorHandler = useErrorHandler();
    const testError = new Error('Test error');
    const testErrorInfo = { componentStack: 'Test stack' };

    errorHandler(testError, testErrorInfo);

    expect(console.error).toHaveBeenCalledWith(
      'Error caught by useErrorHandler:',
      testError,
      testErrorInfo
    );
  });

  it('should handle error without errorInfo', () => {
    const errorHandler = useErrorHandler();
    const testError = new Error('Test error');

    errorHandler(testError);

    expect(console.error).toHaveBeenCalledWith(
      'Error caught by useErrorHandler:',
      testError,
      undefined
    );
  });

  it('should be callable multiple times', () => {
    const errorHandler = useErrorHandler();
    const error1 = new Error('Error 1');
    const error2 = new Error('Error 2');

    errorHandler(error1);
    errorHandler(error2);

    expect(console.error).toHaveBeenCalledTimes(2);
  });
});