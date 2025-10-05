import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ManualStoreInput from '../ManualStoreInput';

describe('ManualStoreInput', () => {
  const mockOnSubmit = jest.fn();
  const mockOnToggleScanner = jest.fn();

  const defaultProps = {
    onSubmit: mockOnSubmit,
    onToggleScanner: mockOnToggleScanner,
    isLoading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render input form with all elements', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      expect(screen.getByText('Inserir ID da Loja')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Digite o ID da loja')).toBeInTheDocument();
      expect(screen.getByText('Acessar Loja')).toBeInTheDocument();
      expect(screen.getByText('Voltar ao Scanner')).toBeInTheDocument();
    });

    it('should show loading state when isLoading is true', () => {
      render(<ManualStoreInput {...defaultProps} isLoading={true} />);
      
      expect(screen.getByText('Acessando...')).toBeInTheDocument();
      expect(screen.getByText('Acessar Loja')).toBeDisabled();
    });

    it('should disable submit button when input is empty', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const submitButton = screen.getByText('Acessar Loja');
      expect(submitButton).toBeDisabled();
    });

    it('should enable submit button when input has value', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.change(input, { target: { value: 'store-123' } });
      
      const submitButton = screen.getByText('Acessar Loja');
      expect(submitButton).not.toBeDisabled();
    });
  });

  describe('Input Handling', () => {
    it('should update input value when typing', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'test-store-id' } });
      
      expect(input.value).toBe('test-store-id');
    });

    it('should trim whitespace from input', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.change(input, { target: { value: '  store-123  ' } });
      
      const submitButton = screen.getByText('Acessar Loja');
      fireEvent.click(submitButton);
      
      expect(mockOnSubmit).toHaveBeenCalledWith('store-123');
    });

    it('should handle empty input after trimming', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.change(input, { target: { value: '   ' } });
      
      const submitButton = screen.getByText('Acessar Loja');
      expect(submitButton).toBeDisabled();
    });
  });

  describe('Form Submission', () => {
    it('should call onSubmit when form is submitted', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.change(input, { target: { value: 'store-123' } });
      
      const submitButton = screen.getByText('Acessar Loja');
      fireEvent.click(submitButton);
      
      expect(mockOnSubmit).toHaveBeenCalledWith('store-123');
    });

    it('should call onSubmit when Enter key is pressed', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.change(input, { target: { value: 'store-123' } });
      fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
      
      expect(mockOnSubmit).toHaveBeenCalledWith('store-123');
    });

    it('should not submit when input is empty', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
      
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('should not submit when loading', () => {
      render(<ManualStoreInput {...defaultProps} isLoading={true} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.change(input, { target: { value: 'store-123' } });
      fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
      
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('should clear input after successful submission', async () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'store-123' } });
      
      const submitButton = screen.getByText('Acessar Loja');
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(input.value).toBe('');
      });
    });
  });

  describe('Navigation', () => {
    it('should call onToggleScanner when back button is clicked', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const backButton = screen.getByText('Voltar ao Scanner');
      fireEvent.click(backButton);
      
      expect(mockOnToggleScanner).toHaveBeenCalled();
    });

    it('should not call onToggleScanner when loading', () => {
      render(<ManualStoreInput {...defaultProps} isLoading={true} />);
      
      const backButton = screen.getByText('Voltar ao Scanner');
      fireEvent.click(backButton);
      
      expect(mockOnToggleScanner).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have proper form labels and structure', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      expect(input).toHaveAttribute('type', 'text');
      expect(input).toHaveAttribute('required');
      
      const submitButton = screen.getByRole('button', { name: /acessar loja/i });
      expect(submitButton).toHaveAttribute('type', 'submit');
      
      const backButton = screen.getByRole('button', { name: /voltar ao scanner/i });
      expect(backButton).toHaveAttribute('type', 'button');
    });

    it('should provide helpful instructions', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      expect(screen.getByText(/digite o id da loja manualmente/i)).toBeInTheDocument();
    });

    it('should have proper ARIA attributes for loading state', () => {
      render(<ManualStoreInput {...defaultProps} isLoading={true} />);
      
      const submitButton = screen.getByText('Acessando...');
      expect(submitButton).toHaveAttribute('disabled');
    });
  });

  describe('Input Validation', () => {
    it('should handle UUID format validation', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      
      // Valid UUID format
      fireEvent.change(input, { target: { value: '123e4567-e89b-12d3-a456-426614174000' } });
      const submitButton = screen.getByText('Acessar Loja');
      expect(submitButton).not.toBeDisabled();
      
      fireEvent.click(submitButton);
      expect(mockOnSubmit).toHaveBeenCalledWith('123e4567-e89b-12d3-a456-426614174000');
    });

    it('should handle short ID format', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      
      // Short ID format
      fireEvent.change(input, { target: { value: 'store-1' } });
      const submitButton = screen.getByText('Acessar Loja');
      expect(submitButton).not.toBeDisabled();
      
      fireEvent.click(submitButton);
      expect(mockOnSubmit).toHaveBeenCalledWith('store-1');
    });

    it('should handle special characters in ID', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      
      // ID with special characters
      fireEvent.change(input, { target: { value: 'store_123-abc' } });
      const submitButton = screen.getByText('Acessar Loja');
      expect(submitButton).not.toBeDisabled();
      
      fireEvent.click(submitButton);
      expect(mockOnSubmit).toHaveBeenCalledWith('store_123-abc');
    });
  });

  describe('Error Handling', () => {
    it('should handle rapid successive submissions', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      fireEvent.change(input, { target: { value: 'store-123' } });
      
      const submitButton = screen.getByText('Acessar Loja');
      
      // Rapid clicks
      fireEvent.click(submitButton);
      fireEvent.click(submitButton);
      fireEvent.click(submitButton);
      
      // Should only be called once due to input clearing
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
    });

    it('should handle keyboard navigation', () => {
      render(<ManualStoreInput {...defaultProps} />);
      
      const input = screen.getByPlaceholderText('Digite o ID da loja');
      const submitButton = screen.getByText('Acessar Loja');
      const backButton = screen.getByText('Voltar ao Scanner');
      
      // Tab navigation should work
      input.focus();
      expect(document.activeElement).toBe(input);
      
      fireEvent.keyDown(input, { key: 'Tab' });
      // Note: jsdom doesn't handle focus changes automatically, 
      // but we can verify the elements are focusable
      expect(submitButton).toHaveAttribute('tabIndex');
      expect(backButton).toHaveAttribute('tabIndex');
    });
  });
});