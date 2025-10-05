import { 
  checkStoreAccess, 
  getUserStores, 
  grantStoreAccess, 
  revokeStoreAccess,
  checkMaintenanceUploadPermission 
} from '../auth';
import { supabase } from '../client';

// Mock Supabase client
jest.mock('../client', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(),
    },
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
          eq: jest.fn(() => ({
            single: jest.fn(),
          })),
        })),
        in: jest.fn(() => ({
          eq: jest.fn(() => ({})),
        })),
      })),
      upsert: jest.fn(() => ({})),
      delete: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({})),
        })),
      })),
    })),
  },
}));

const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('checkStoreAccess', () => {
    it('should return false when user is not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const result = await checkStoreAccess('store-123');
      
      expect(result).toEqual({ hasAccess: false });
    });

    it('should return true when user has required access', async () => {
      const mockUser = { id: 'user-123' };
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const mockFrom = jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValue({
                data: { role: 'admin' },
                error: null,
              }),
            })),
          })),
        })),
      }));

      mockSupabase.from.mockImplementation(mockFrom);

      const result = await checkStoreAccess('store-123', 'viewer');
      
      expect(result).toEqual({ hasAccess: true, userRole: 'admin' });
    });

    it('should return false when user has insufficient permissions', async () => {
      const mockUser = { id: 'user-123' };
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const mockFrom = jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValue({
                data: { role: 'viewer' },
                error: null,
              }),
            })),
          })),
        })),
      }));

      mockSupabase.from.mockImplementation(mockFrom);

      const result = await checkStoreAccess('store-123', 'admin');
      
      expect(result).toEqual({ hasAccess: false, userRole: 'viewer' });
    });

    it('should handle database errors gracefully', async () => {
      const mockUser = { id: 'user-123' };
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const mockFrom = jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { message: 'Database error' },
              }),
            })),
          })),
        })),
      }));

      mockSupabase.from.mockImplementation(mockFrom);

      const result = await checkStoreAccess('store-123');
      
      expect(result).toEqual({ hasAccess: false });
    });
  });

  describe('getUserStores', () => {
    it('should return empty array when user is not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const result = await getUserStores();
      
      expect(result).toEqual({ stores: [], error: 'User not authenticated' });
    });

    it('should return user stores when authenticated', async () => {
      const mockUser = { id: 'user-123' };
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const mockStoreAccess = [
        {
          role: 'admin',
          stores: { id: 'store-1', name: 'Store 1', address: 'Address 1' },
        },
        {
          role: 'viewer',
          stores: { id: 'store-2', name: 'Store 2', address: 'Address 2' },
        },
      ];

      const mockFrom = jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn().mockResolvedValue({
            data: mockStoreAccess,
            error: null,
          }),
        })),
      }));

      mockSupabase.from.mockImplementation(mockFrom);

      const result = await getUserStores();
      
      expect(result).toEqual({
        stores: [
          { id: 'store-1', name: 'Store 1', role: 'admin' },
          { id: 'store-2', name: 'Store 2', role: 'viewer' },
        ],
      });
    });
  });

  describe('checkMaintenanceUploadPermission', () => {
    it('should return false when user is not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const result = await checkMaintenanceUploadPermission('maintenance-123');
      
      expect(result).toEqual({ canUpload: false, error: 'User not authenticated' });
    });

    it('should return true when user has technician access', async () => {
      const mockUser = { id: 'user-123' };
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      // Mock maintenance query
      const mockMaintenanceFrom = jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn().mockResolvedValue({
              data: {
                id: 'maintenance-123',
                equipments: { store_id: 'store-123' },
              },
              error: null,
            }),
          })),
        })),
      }));

      // Mock store access query
      const mockAccessFrom = jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValue({
                data: { role: 'technician' },
                error: null,
              }),
            })),
          })),
        })),
      }));

      mockSupabase.from
        .mockImplementationOnce(mockMaintenanceFrom)
        .mockImplementationOnce(mockAccessFrom);

      const result = await checkMaintenanceUploadPermission('maintenance-123');
      
      expect(result).toEqual({ canUpload: true });
    });
  });
});