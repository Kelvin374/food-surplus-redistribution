import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  clearStoredAuth,
  getStoredToken,
  isDemoModeEnabled,
  setDemoModeEnabled,
  setStoredToken,
} from '@/api/client';
import { authApi, usersApi } from '@/api/services';
import { resetDemoState } from '@/api/demoAdapter';
import { useToast } from '@/context/ToastContext';
import { LoginDto, RegisterDto, Role, User } from '@/types/api';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  demoMode: boolean;
  login: (dto: LoginDto) => Promise<User>;
  register: (dto: RegisterDto) => Promise<User>;
  demoLogin: (role: Role) => Promise<User>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  toggleDemoMode: (enabled: boolean) => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_EMAILS: Record<Role, string> = {
  [Role.DONOR]: 'donor@harvestbridge.org',
  [Role.RECEIVER]: 'receiver@harvestbridge.org',
  [Role.VOLUNTEER]: 'volunteer@harvestbridge.org',
  [Role.ADMIN]: 'admin@harvestbridge.org',
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem('hb_user');
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [demoMode, setDemoMode] = useState<boolean>(isDemoModeEnabled);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const persistUser = useCallback((u: User | null) => {
    setUser(u);
    if (u) {
      localStorage.setItem('hb_user', JSON.stringify(u));
    } else {
      localStorage.removeItem('hb_user');
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      persistUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await usersApi.getMe();
      persistUser(me);
    } catch {
      // If token expired or invalid, clear auth cleanly
      clearStoredAuth();
      persistUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [persistUser]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearStoredAuth();
      persistUser(null);
      queryClient.clear();
      showToast({
        variant: 'warning',
        title: 'Session Expired',
        message: 'Please sign in again to continue.',
      });
    };
    window.addEventListener('hb:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('hb:unauthorized', handleUnauthorized);
  }, [persistUser, queryClient, showToast]);

  const login = useCallback(
    async (dto: LoginDto): Promise<User> => {
      const res = await authApi.login(dto);
      setStoredToken(res.accessToken, res.expiresIn);
      persistUser(res.user);
      queryClient.invalidateQueries();
      return res.user;
    },
    [persistUser, queryClient],
  );

  const register = useCallback(
    async (dto: RegisterDto): Promise<User> => {
      const res = await authApi.register(dto);
      setStoredToken(res.accessToken, res.expiresIn);
      persistUser(res.user);
      queryClient.invalidateQueries();
      return res.user;
    },
    [persistUser, queryClient],
  );

  const demoLogin = useCallback(
    async (role: Role): Promise<User> => {
      setDemoModeEnabled(true);
      setDemoMode(true);
      const email = DEMO_EMAILS[role];
      const res = await authApi.login({ email, password: 'DemoPassword1!' });
      setStoredToken(res.accessToken, res.expiresIn);
      persistUser(res.user);
      queryClient.clear();
      return res.user;
    },
    [persistUser, queryClient],
  );

  const logout = useCallback(() => {
    clearStoredAuth();
    persistUser(null);
    queryClient.clear();
  }, [persistUser, queryClient]);

  const toggleDemoMode = useCallback(
    (enabled: boolean) => {
      setDemoModeEnabled(enabled);
      setDemoMode(enabled);
      clearStoredAuth();
      persistUser(null);
      if (enabled) {
        resetDemoState();
      }
      queryClient.clear();
    },
    [persistUser, queryClient],
  );

  const hasRole = useCallback(
    (...roles: Role[]) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && getStoredToken()),
        isLoading,
        demoMode,
        login,
        register,
        demoLogin,
        logout,
        refreshProfile,
        toggleDemoMode,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
