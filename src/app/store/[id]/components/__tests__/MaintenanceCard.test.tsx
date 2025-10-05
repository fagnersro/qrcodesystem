import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MaintenanceCard } from '../MaintenanceCard';
import { Maintenance } from '@/lib/supabase/types';

// Mock the utils functions
jest.mock('@/lib/utils', () => ({
  formatDate: jest.fn((date) => '15/01/2024'),
  formatDateTime: jest.fn((date) => '15/01/2024 10:30'),
}));

const mockMaintenance: Maintenance = {
  id: '1',
  equipment_id: 'eq-1',
  service_type: 'Manutenção Preventiva',
  technician_name: 'João Silva',
  status: 'completed',
  description: 'Limpeza e verificação geral do equipamento',
  service_date: '2024-01-15T10:00:00Z',
  created_at: '2024-01-15T10:30:00Z',
  photos: [
    {
      id: 'photo-1',
      maintenance_id: '1',
      photo_url: 'https://example.com/photo1.jpg',
      photo_name: 'Foto antes da manutenção',
      created_at: '2024-01-15T10:30:00Z',
    },
    {
      id: 'photo-2',
      maintenance_id: '1',
      photo_url: 'https://example.com/photo2.jpg',
      photo_name: 'Foto depois da manutenção',
      created_at: '2024-01-15T10:35:00Z',
    },
  ],
};

const mockOnImageClick = jest.fn();

describe('MaintenanceCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render maintenance information correctly', () => {
    render(
      <MaintenanceCard 
        maintenance={mockMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    expect(screen.getByText('15/01/2024')).toBeInTheDocument();
    expect(screen.getByText('Concluída')).toBeInTheDocument();
    expect(screen.getByText('Manutenção Preventiva')).toBeInTheDocument();
    expect(screen.getByText('João Silva')).toBeInTheDocument();
    expect(screen.getByText('Limpeza e verificação geral do equipamento')).toBeInTheDocument();
    expect(screen.getByText('Registrado em 15/01/2024 10:30')).toBeInTheDocument();
  });

  it('should render correct status colors and text', () => {
    const completedMaintenance = { ...mockMaintenance, status: 'completed' as const };
    const { rerender } = render(
      <MaintenanceCard 
        maintenance={completedMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    let statusElement = screen.getByText('Concluída');
    expect(statusElement).toHaveClass('bg-green-100', 'text-green-800');

    const inProgressMaintenance = { ...mockMaintenance, status: 'in_progress' as const };
    rerender(
      <MaintenanceCard 
        maintenance={inProgressMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    statusElement = screen.getByText('Em Andamento');
    expect(statusElement).toHaveClass('bg-yellow-100', 'text-yellow-800');

    const cancelledMaintenance = { ...mockMaintenance, status: 'cancelled' as const };
    rerender(
      <MaintenanceCard 
        maintenance={cancelledMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    statusElement = screen.getByText('Cancelada');
    expect(statusElement).toHaveClass('bg-red-100', 'text-red-800');
  });

  it('should render photo gallery when photos exist', () => {
    render(
      <MaintenanceCard 
        maintenance={mockMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    expect(screen.getByText('Fotos do Relatório (2)')).toBeInTheDocument();
    
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(2);
    
    expect(images[0]).toHaveAttribute('src', 'https://example.com/photo1.jpg');
    expect(images[0]).toHaveAttribute('alt', 'Foto antes da manutenção');
    expect(images[1]).toHaveAttribute('src', 'https://example.com/photo2.jpg');
    expect(images[1]).toHaveAttribute('alt', 'Foto depois da manutenção');
  });

  it('should not render photo gallery when no photos exist', () => {
    const maintenanceWithoutPhotos = { ...mockMaintenance, photos: [] };
    
    render(
      <MaintenanceCard 
        maintenance={maintenanceWithoutPhotos} 
        onImageClick={mockOnImageClick} 
      />
    );

    expect(screen.queryByText('Fotos do Relatório')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('should call onImageClick when photo thumbnail is clicked', () => {
    render(
      <MaintenanceCard 
        maintenance={mockMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    const photoButtons = screen.getAllByRole('button');
    
    fireEvent.click(photoButtons[0]);
    
    expect(mockOnImageClick).toHaveBeenCalledWith(
      'https://example.com/photo1.jpg',
      'Foto antes da manutenção',
      '1'
    );

    fireEvent.click(photoButtons[1]);
    
    expect(mockOnImageClick).toHaveBeenCalledWith(
      'https://example.com/photo2.jpg',
      'Foto depois da manutenção',
      '1'
    );
  });

  it('should not render description when it is empty', () => {
    const maintenanceWithoutDescription = { ...mockMaintenance, description: '' };
    
    render(
      <MaintenanceCard 
        maintenance={maintenanceWithoutDescription} 
        onImageClick={mockOnImageClick} 
      />
    );

    expect(screen.queryByText('Limpeza e verificação geral do equipamento')).not.toBeInTheDocument();
  });

  it('should handle null photos array gracefully', () => {
    const maintenanceWithNullPhotos = { ...mockMaintenance, photos: null as any };
    
    render(
      <MaintenanceCard 
        maintenance={maintenanceWithNullPhotos} 
        onImageClick={mockOnImageClick} 
      />
    );

    expect(screen.queryByText('Fotos do Relatório')).not.toBeInTheDocument();
  });

  it('should render service details in correct format', () => {
    render(
      <MaintenanceCard 
        maintenance={mockMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    expect(screen.getByText('Tipo de Serviço:')).toBeInTheDocument();
    expect(screen.getByText('Técnico:')).toBeInTheDocument();
  });

  it('should have proper accessibility attributes', () => {
    render(
      <MaintenanceCard 
        maintenance={mockMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    const images = screen.getAllByRole('img');
    images.forEach((img, index) => {
      expect(img).toHaveAttribute('alt');
      expect(img).toHaveAttribute('loading', 'lazy');
    });
  });

  it('should apply hover effects to photo thumbnails', () => {
    render(
      <MaintenanceCard 
        maintenance={mockMaintenance} 
        onImageClick={mockOnImageClick} 
      />
    );

    const photoButtons = screen.getAllByRole('button');
    
    photoButtons.forEach(button => {
      expect(button).toHaveClass('hover:border-gray-300');
      expect(button).toHaveClass('transition-colors');
    });
  });
});