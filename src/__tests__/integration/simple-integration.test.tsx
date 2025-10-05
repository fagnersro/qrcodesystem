/**
 * Simple integration test to verify setup
 */

import { render, screen } from '@testing-library/react';
import { SWRProvider } from '@/providers/SWRProvider';

// Simple test component
const TestComponent = () => {
  return (
    <div data-testid="test-component">
      <h1>Test Component</h1>
      <p>This is a test</p>
    </div>
  );
};

describe('Simple Integration Test', () => {
  it('should render test component with providers', () => {
    render(
      <SWRProvider>
        <TestComponent />
      </SWRProvider>
    );

    expect(screen.getByTestId('test-component')).toBeInTheDocument();
    expect(screen.getByText('Test Component')).toBeInTheDocument();
    expect(screen.getByText('This is a test')).toBeInTheDocument();
  });
});