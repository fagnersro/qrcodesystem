import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { StoreContent } from '../StoreContent';

// Mock the EquipmentList component to avoid Supabase dependencies
jest.mock('../EquipmentList', () => ({
  EquipmentList: ({ storeId }: { storeId: string }) => (
    <div data-testid="equipment-list">
      Equipment List for store: {storeId}
    </div>
  ),
}));

// Mock the MaintenanceHistory component to avoid Supabase dependencies
jest.mock('../MaintenanceHistory', () => ({
  MaintenanceHistory: ({ storeId }: { storeId: string }) => (
    <div data-testid="maintenance-history">
      Maintenance History for store: {storeId}
    </div>
  ),
}));

// Mock the ScheduleList component to avoid Supabase dependencies
jest.mock('../ScheduleList', () => ({
  ScheduleList: ({ storeId }: { storeId: string }) => (
    <div data-testid="schedule-list">
      Schedule List for store: {storeId}
    </div>
  ),
}));

const mockStore = {
  id: 'store-123',
  name: 'Loja Teste',
  address: 'Rua Teste, 123',
  qr_code: 'qr-123',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  equipment_count: 5,
};

describe('StoreContent Integration', () => {
  it('renders EquipmentList component with correct storeId', () => {
    render(<StoreContent store={mockStore} />);

    expect(screen.getByTestId('equipment-list')).toBeInTheDocument();
    expect(screen.getByText('Equipment List for store: store-123')).toBeInTheDocument();
  });

  it('renders StoreSummary component', () => {
    render(<StoreContent store={mockStore} />);

    expect(screen.getByText('Resumo da Loja')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Equipamentos')).toBeInTheDocument();
  });

  it('renders MaintenanceHistory component with correct storeId', () => {
    render(<StoreContent store={mockStore} />);

    expect(screen.getByTestId('maintenance-history')).toBeInTheDocument();
    expect(screen.getByText('Maintenance History for store: store-123')).toBeInTheDocument();
  });

  it('renders ScheduleList component with correct storeId', () => {
    render(<StoreContent store={mockStore} />);

    expect(screen.getByTestId('schedule-list')).toBeInTheDocument();
    expect(screen.getByText('Schedule List for store: store-123')).toBeInTheDocument();
  });
});