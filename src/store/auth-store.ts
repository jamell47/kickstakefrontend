/**
 * Zustand auth store — persisted token + user session.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, extractError } from '@/api/client';
import type { AuthResponse, User } from '@/api/types';

interface AuthState {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (identifier: string, password: string) => Promise<boolean>;
  register: (data: { username: string; email: string; password: string; phone?: string }) => Promise<boolean>;
  fetchMe: () => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isLoading: false,
      error: null,

      login: async (identifier, password) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post<AuthResponse>('/api/auth/login', { identifier, password });
          set({ token: data.token, user: data.user, isLoading: false });
          return true;
        } catch (e) {
          set({ isLoading: false, error: extractError(e, 'Login failed') });
          return false;
        }
      },

      register: async ({ username, email, password, phone }) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post<AuthResponse>('/api/auth/register', {
            username,
            email,
            password,
            phone: phone || undefined,
          });
          set({ token: data.token, user: data.user, isLoading: false });
          return true;
        } catch (e) {
          set({ isLoading: false, error: extractError(e, 'Registration failed') });
          return false;
        }
      },

      fetchMe: async () => {
        const { token } = get();
        if (!token) return;
        try {
          const { data } = await api.get<{ user: User }>('/api/auth/me');
          set({ user: data.user });
        } catch {
          // handled by interceptor (401 → logout)
        }
      },

      logout: () => set({ token: null, user: null, error: null }),
      setUser: (user) => set({ user }),
      clearError: () => set({ error: null }),
    }),
    {
      name: 'kickstake-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);

