import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { useSearchParams, useRouter } from 'next/navigation';
import Dashboard from '../page';
import Sidebar from '../components/Sidebar';
import { DashboardProvider } from '../context/DashboardContext';

// Mock Next.js navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

// Mock the QRScannerContainer component
jest.mock('@/components/qr-scanner', () => ({
  QRScannerContainer: () => <div data-testid="qr-scanner-container">QR Scanner Container</div>,
}));

// Mock other dashboard sections
jest.mock('../sections/Start/Start', () => () => <div data-testid="start-section">Start Section</div>);
jest.mock('../sections/Register', () => () => <div data-testid="register-section">Register Section</div>);
jest.mock('../sections/Reports', () => () => <div data-testid="reports-section">Reports Section</div>);
jest.mock('../sections/Appointments', () => () => <div data-testid="appointments-section">Appointments Section</div>);
jest.mock('../sections/Settings', () => () => <div data-testid="settings-section">Settings Section</div>);

describe('Dashboard QR Scanner Integration', () => {
  const mockPush = jest.fn();
  const mockReplace = jest.fn();
  const mockSearchParams = new URLSearchParams();

  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      replace: mockReplace,
    });

    (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockSearchParams.delete('tab');
  });

  const renderDashboardWithSidebar = () => {
    return render(
      <DashboardProvider>
        <div className="flex">
          <Sidebar />
          <Dashboard />
        </div>
      </DashboardProvider>
    );
  };

  it('should show QR Scanner section when qr-scanner tab is selected', () => {
    mockSearchParams.set('tab', 'qr-scanner');
    
    renderDashboardWithSidebar();

    expect(screen.getByRole('heading', { name: 'QR Scanner' })).toBeInTheDocument();
    expect(screen.getByTestId('qr-scanner-container')).toBeInTheDocument();
  });

  it('should have QR Scanner link in sidebar', () => {
    renderDashboardWithSidebar();

    expect(screen.getByText('QR Scanner')).toBeInTheDocument();
  });

  it('should navigate to QR Scanner section when clicking sidebar link', () => {
    renderDashboardWithSidebar();

    const qrScannerLink = screen.getByText('QR Scanner');
    fireEvent.click(qrScannerLink);

    expect(mockReplace).toHaveBeenCalledWith('?tab=qr-scanner');
  });

  it('should show start section by default', () => {
    renderDashboardWithSidebar();

    expect(screen.getByTestId('start-section')).toBeInTheDocument();
  });

  it('should switch between sections correctly', () => {
    const { rerender } = renderDashboardWithSidebar();

    // Initially shows start section
    expect(screen.getByTestId('start-section')).toBeInTheDocument();

    // Switch to QR Scanner
    mockSearchParams.set('tab', 'qr-scanner');
    rerender(
      <DashboardProvider>
        <div className="flex">
          <Sidebar />
          <Dashboard />
        </div>
      </DashboardProvider>
    );

    expect(screen.getByRole('heading', { name: 'QR Scanner' })).toBeInTheDocument();
    expect(screen.queryByTestId('start-section')).not.toBeInTheDocument();
  });
});