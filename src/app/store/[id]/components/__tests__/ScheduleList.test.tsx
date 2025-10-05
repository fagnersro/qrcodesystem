import { render, screen, waitFor } from '@testing-library/react';
import { ScheduleList } from '../ScheduleList';
import { getSchedulesByStoreId, getSchedulesNext24Hours, checkScheduleConflicts } from '@/lib/supabase/schedules';

// Mock the Supabase services
jest.mock('@/lib/supabase/schedules', () => ({
  getSchedulesByStoreId: jest.fn(),
  getSchedulesNext24Hours: jest.fn(),
  checkScheduleConflicts: jest.fn(),
}));

const mockGetSchedulesByStoreId = getSchedulesByStoreId as jest.MockedFunction<typeof getSchedulesByStoreId>;
const mockGetSchedulesNext24Hours = getSchedulesNext24Hours as jest.MockedFunction<typeof getSchedulesNext24Hours>;
const mockCheckScheduleConflicts = checkScheduleConflicts as jest.MockedFunction<typeof checkScheduleConflicts>;

const mockSchedules = [
  {
    id: '1',
    equipment_id: 'eq1',
    service_type: 'Manutenção Preventiva',
    technician_assigned: 'João Silva',
    scheduled_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
    status: 'scheduled' as const,
    notes: 'Verificar filtros',
    created_at: new Date().toISOString(),
    equipment: {
      id: 'eq1',
      store_id: 'store1',
      name: 'Ar Condicionado Central',
      model: 'LG Inverter 24000',
      serial_number: 'AC123456',
      status: 'active' as const,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
  {
    id: '2',
    equipment_id: 'eq2',
    service_type: 'Reparo',
    technician_assigned: 'Maria Santos',
    scheduled_date: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(), // 12 hours from now
    status: 'confirmed' as const,
    notes: '',
    created_at: new Date().toISOString(),
    equipment: {
      id: 'eq2',
      store_id: 'store1',
      name: 'Geladeira Comercial',
      model: 'Metalfrio VB99R',
      serial_number: 'GLD789012',
      status: 'maintenance' as const,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
];

describe('ScheduleList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    mockGetSchedulesByStoreId.mockImplementation(() => new Promise(() => {})); // Never resolves
    mockGetSchedulesNext24Hours.mockImplementation(() => new Promise(() => {}));
    mockCheckScheduleConflicts.mockImplementation(() => new Promise(() => {}));

    render(<ScheduleList storeId="store1" />);

    expect(screen.getByText('Agendamentos Futuros')).toBeInTheDocument();
    expect(screen.getAllByText('', { selector: '.animate-pulse' })).toHaveLength(3);
  });

  it('renders empty state when no schedules exist', async () => {
    mockGetSchedulesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: [],
        count: 0,
        page: 1,
        limit: 50,
        totalPages: 0,
      },
      error: null,
    });
    mockGetSchedulesNext24Hours.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Nenhum agendamento futuro')).toBeInTheDocument();
      expect(screen.getByText('Não há agendamentos programados para esta loja')).toBeInTheDocument();
    });
  });

  it('renders error state when API call fails', async () => {
    mockGetSchedulesByStoreId.mockResolvedValue({
      success: false,
      data: null,
      error: 'Database connection failed',
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Erro ao carregar agendamentos')).toBeInTheDocument();
      expect(screen.getByText('Database connection failed')).toBeInTheDocument();
      expect(screen.getByText('Tentar novamente')).toBeInTheDocument();
    });
  });

  it('renders schedules list correctly', async () => {
    mockGetSchedulesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockSchedules,
        count: 2,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
      error: null,
    });
    mockGetSchedulesNext24Hours.mockResolvedValue({
      success: true,
      data: [mockSchedules[1]], // Second schedule is within 24h
      error: null,
    });
    mockCheckScheduleConflicts.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Agendamentos Futuros')).toBeInTheDocument();
      expect(screen.getByText('(2)')).toBeInTheDocument();
      
      // Check first schedule
      expect(screen.getByText('Manutenção Preventiva')).toBeInTheDocument();
      expect(screen.getByText('João Silva')).toBeInTheDocument();
      expect(screen.getByText('Ar Condicionado Central - LG Inverter 24000')).toBeInTheDocument();
      expect(screen.getByText('Verificar filtros')).toBeInTheDocument();
      expect(screen.getByText('Agendado')).toBeInTheDocument();
      
      // Check second schedule
      expect(screen.getByText('Reparo')).toBeInTheDocument();
      expect(screen.getByText('Maria Santos')).toBeInTheDocument();
      expect(screen.getByText('Geladeira Comercial - Metalfrio VB99R')).toBeInTheDocument();
      expect(screen.getByText('Confirmado')).toBeInTheDocument();
    });
  });

  it('highlights upcoming schedules (within 24h)', async () => {
    mockGetSchedulesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: mockSchedules,
        count: 2,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
      error: null,
    });
    mockGetSchedulesNext24Hours.mockResolvedValue({
      success: true,
      data: [mockSchedules[1]], // Second schedule is within 24h
      error: null,
    });
    mockCheckScheduleConflicts.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Próximo')).toBeInTheDocument();
      expect(screen.getByText('Agendamento próximo')).toBeInTheDocument();
      expect(screen.getByText('Este agendamento está programado para as próximas 24 horas.')).toBeInTheDocument();
    });
  });

  it('shows conflict warnings when schedules conflict', async () => {
    mockGetSchedulesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: [mockSchedules[0]],
        count: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
      error: null,
    });
    mockGetSchedulesNext24Hours.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });
    // Mock conflict for first schedule
    mockCheckScheduleConflicts.mockResolvedValueOnce({
      success: true,
      data: [mockSchedules[1]], // Conflicting schedule
      error: null,
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Conflito de horário detectado')).toBeInTheDocument();
      expect(screen.getByText('Este técnico possui outros agendamentos próximos a este horário.')).toBeInTheDocument();
    });
  });

  it('displays different status icons and colors correctly', async () => {
    const schedulesWithDifferentStatuses = [
      { ...mockSchedules[0], status: 'scheduled' as const },
      { ...mockSchedules[1], status: 'confirmed' as const },
      { ...mockSchedules[0], id: '3', status: 'cancelled' as const },
    ];

    mockGetSchedulesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: schedulesWithDifferentStatuses,
        count: 3,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
      error: null,
    });
    mockGetSchedulesNext24Hours.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });
    mockCheckScheduleConflicts.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Agendado')).toBeInTheDocument();
      expect(screen.getByText('Confirmado')).toBeInTheDocument();
      expect(screen.getByText('Cancelado')).toBeInTheDocument();
    });
  });

  it('handles equipment information correctly', async () => {
    const scheduleWithoutEquipment = {
      ...mockSchedules[0],
      equipment: undefined,
    };

    mockGetSchedulesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: [scheduleWithoutEquipment],
        count: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
      error: null,
    });
    mockGetSchedulesNext24Hours.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });
    mockCheckScheduleConflicts.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Manutenção Preventiva')).toBeInTheDocument();
      expect(screen.getByText('João Silva')).toBeInTheDocument();
      // Equipment info should not be displayed
      expect(screen.queryByText('Ar Condicionado Central - LG Inverter 24000')).not.toBeInTheDocument();
    });
  });

  it('handles notes correctly', async () => {
    const scheduleWithoutNotes = {
      ...mockSchedules[0],
      notes: '',
    };

    mockGetSchedulesByStoreId.mockResolvedValue({
      success: true,
      data: {
        data: [scheduleWithoutNotes],
        count: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
      error: null,
    });
    mockGetSchedulesNext24Hours.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });
    mockCheckScheduleConflicts.mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });

    render(<ScheduleList storeId="store1" />);

    await waitFor(() => {
      expect(screen.getByText('Manutenção Preventiva')).toBeInTheDocument();
      // Notes section should not be displayed
      expect(screen.queryByText('Observações:')).not.toBeInTheDocument();
    });
  });
});