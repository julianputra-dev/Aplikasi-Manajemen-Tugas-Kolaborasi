import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../api/client';
import type { LoginPayload, RegisterPayload, User } from '../types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Provider autentikasi global yang memeriksa sesi aktif lewat `GET /api/auth/me`
 * saat aplikasi pertama kali dimuat dan mengelola state login, register, serta logout.
 */
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      try {
        const currentUser = await fetchCurrentUser();
        if (isMounted) {
          setUser(currentUser);
        }
      } catch {
        // Jika 401 atau belum login, biarkan user null tanpa melempar error ke UI
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const response = await loginUser(payload);
    setUser(response.data);
    return response.data;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const response = await registerUser(payload);
    setUser(response.data);
    return response.data;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutUser();
    } finally {
      // Bersihkan state user dan seluruh cache TanStack Query agar data akun lama tidak tertinggal
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
};

/**
 * Hook untuk mengakses state autentikasi dan aksi login/register/logout di seluruh komponen.
 */
export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return context;
};
