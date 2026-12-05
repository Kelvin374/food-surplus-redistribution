
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { authService } from '../services/auth.service';
import { userService, type UpdateProfileData } from '../services/user.service';

import {
  clearTokens,
  getAccessToken,
  saveTokens,
} from '../services/api';

import type {
  LoginData,
  RegisterData,
  User,
} from '../types/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: UpdateProfileData) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      if (!getAccessToken()) {
        setLoading(false);
        return;
      }

      try {
        const currentUser = await authService.getMe();
        setUser(currentUser);
      } catch {
        clearTokens();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    void loadUser();
  }, []);

  const login = async (data: LoginData) => {
    const response = await authService.login(data);

    saveTokens(response.accessToken, response.refreshToken);
    setUser(response.user);
  };

  const register = async (data: RegisterData) => {
    const response = await authService.register(data);

    saveTokens(response.accessToken, response.refreshToken);
    setUser(response.user);
  };

  const updateProfile = async (data: UpdateProfileData) => {
    const updatedUser = await userService.updateProfile(data);
    setUser(updatedUser);
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem(
        'harvestbridge_refresh_token',
      );

      if (refreshToken) {
        await authService.logout(refreshToken);
      }
    } finally {
      clearTokens();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
