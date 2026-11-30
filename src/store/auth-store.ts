/**
 * Zustand auth store — persisted token + user session.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, extractError, configureAuthInterceptors } from '@/api/client';
import type { AuthResponse, User } from '@/api/types';
import { notifyApi, usersApi } from '@/api';

interface AuthState {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  /** Whether Zustand has rehydrated from AsyncStorage */
  isHydrated: boolean;
  login: (identifier: string, password: string) => Promise<boolean>;
  register: (data: { username: string; email: string; password: string; phone?: string }) => Promise<boolean>;
  fetchMe: () => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  clearError: () => void;
  updateNotificationSettings: (enabled: boolean) => Promise<boolean>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isLoading: false,
      error: null,
      isHydrated: false,

      login: async (identifier, password) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post<AuthResponse>('/api/auth/login', { identifier, password });
          if (__DEV__) console.log('[AUTH] Login successful, user:', data.user.username);
          set({ token: data.token, user: data.user, isLoading: false });
          return true;
        } catch (e) {
          if (__DEV__) console.warn('[AUTH] Login failed:', extractError(e));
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
          if (__DEV__) console.log('[AUTH] Register successful, user:', data.user.username);
          set({ token: data.token, user: data.user, isLoading: false });
          return true;
        } catch (e) {
          if (__DEV__) console.warn('[AUTH] Register failed:', extractError(e));
          set({ isLoading: false, error: extractError(e, 'Registration failed') });
          return false;
        }
      },

      fetchMe: async () => {
        const { token } = get();
        if (!token) {
          if (__DEV__) console.log('[AUTH] fetchMe: no token, skipping');
          return;
        }
        try {
          const { data } = await api.get<{ user: User }>('/api/auth/me');
          if (__DEV__) console.log('[AUTH] fetchMe successful, user:', data.user.username);
          set({ user: data.user });
        } catch (e) {
          if (__DEV__) console.warn('[AUTH] fetchMe failed:', extractError(e));
          // handled by interceptor (401 → logout)
        }
      },

      logout: () => {
        if (__DEV__) console.log('[AUTH] Logout');
        notifyApi.unregisterPushTokens().catch(() => {});
        set({ token: null, user: null, error: null });
      },
      setUser: (user) => set({ user }),
      clearError: () => set({ error: null }),
      updateNotificationSettings: async (enabled) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await usersApi.updateNotificationSettings(enabled);
          set({ user: { ...get().user, notificationsEnabled: data.notificationsEnabled } as User, isLoading: false });
          return true;
        } catch (e) {
          set({ isLoading: false, error: extractError(e, 'Failed to update notification settings') });
          return false;
        }
      },
    }),
    {
      name: 'kickstake-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ token: state.token, user: state.user }),
      onRehydrateStorage: () => (state) => {
        if (__DEV__) console.log('[AUTH] Hydration complete, token exists:', !!state?.token);
        useAuthStore.setState({ isHydrated: true });
      },
    }
  )
);

configureAuthInterceptors(
  () => useAuthStore.getState().token,
  () => useAuthStore.getState().logout()
);

/** Selector to check if user is authenticated */
export const selectIsAuthenticated = (state: AuthState) => !!state.token && !!state.user;

