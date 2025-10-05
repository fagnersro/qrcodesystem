/**
 * Integration test setup and utilities
 * Provides common mocks and test helpers for integration tests
 */

import '@testing-library/jest-dom';

// Mock Next.js Image component
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={props.alt} />;
  },
}));

// Mock Next.js Link component
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() { }
  observe() { }
  unobserve() { }
  disconnect() { }
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() { }
  observe() { }
  unobserve() { }
  disconnect() { }
};

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock scrollTo
Object.defineProperty(window, 'scrollTo', {
  writable: true,
  value: jest.fn(),
});

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock sessionStorage
const sessionStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'sessionStorage', {
  value: sessionStorageMock,
});

// Mock fetch
global.fetch = jest.fn();

// Mock crypto for UUID generation
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: jest.fn(() => 'mock-uuid-1234'),
    getRandomValues: jest.fn((arr) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    }),
  },
});

// Test utilities
export const createMockStore = (overrides = {}) => ({
  id: 'store-123',
  name: 'Test Store',
  address: '123 Test Street',
  qr_code: 'store-123',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockEquipment = (overrides = {}) => ({
  id: 'equipment-123',
  store_id: 'store-123',
  name: 'Test Equipment',
  model: 'Model-X',
  serial_number: 'SN123456',
  status: 'active',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockMaintenance = (overrides = {}) => ({
  id: 'maintenance-123',
  equipment_id: 'equipment-123',
  service_type: 'Preventive',
  technician_name: 'John Doe',
  status: 'completed',
  description: 'Regular maintenance check',
  service_date: '2024-01-15T10:00:00Z',
  created_at: '2024-01-15T10:00:00Z',
  ...overrides,
});

export const createMockSchedule = (overrides = {}) => ({
  id: 'schedule-123',
  equipment_id: 'equipment-123',
  service_type: 'Inspection',
  technician_assigned: 'Jane Smith',
  scheduled_date: '2024-02-01T14:00:00Z',
  status: 'scheduled',
  notes: 'Monthly inspection',
  created_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockPhoto = (overrides = {}) => ({
  id: 'photo-123',
  maintenance_id: 'maintenance-123',
  photo_url: 'https://example.com/photo.jpg',
  photo_name: 'photo.jpg',
  created_at: '2024-01-15T10:00:00Z',
  ...overrides,
});

// Viewport utilities
export const setMobileViewport = () => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 375,
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 667,
  });
  window.dispatchEvent(new Event('resize'));
};

export const setTabletViewport = () => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 768,
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 1024,
  });
  window.dispatchEvent(new Event('resize'));
};

export const setDesktopViewport = () => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 1024,
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 768,
  });
  window.dispatchEvent(new Event('resize'));
};

// Network simulation utilities
export const simulateNetworkError = () => {
  return Promise.reject(new Error('Network Error'));
};

export const simulateSlowNetwork = (delay = 5000) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        data: createMockStore(),
        error: null,
      });
    }, delay);
  });
};

// Camera simulation utilities
export const mockCameraSuccess = () => {
  Object.defineProperty(navigator, 'mediaDevices', {
    writable: true,
    value: {
      getUserMedia: jest.fn(() => Promise.resolve({
        getTracks: () => [{ stop: jest.fn() }],
      })),
    },
  });
};

export const mockCameraFailure = (error = 'Permission denied') => {
  Object.defineProperty(navigator, 'mediaDevices', {
    writable: true,
    value: {
      getUserMedia: jest.fn(() => Promise.reject(new Error(error))),
    },
  });
};

// File utilities
export const createMockFile = (name = 'test.jpg', type = 'image/jpeg', size = 1024) => {
  const content = 'x'.repeat(size);
  return new File([content], name, { type });
};

// Wait utilities
export const waitForLoadingToFinish = async () => {
  const { waitForElementToBeRemoved, screen } = await import('@testing-library/react');

  try {
    await waitForElementToBeRemoved(() => screen.queryByTestId('loading-skeleton'), {
      timeout: 5000,
    });
  } catch (error) {
    // Loading skeleton might not be present, which is fine
  }
};

// Cleanup utilities
export const cleanupMocks = () => {
  jest.clearAllMocks();
  localStorageMock.clear();
  sessionStorageMock.clear();

  // Reset viewport to default
  setDesktopViewport();

  // Reset camera mocks
  mockCameraSuccess();
};