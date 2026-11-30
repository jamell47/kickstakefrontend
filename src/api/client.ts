/**
 * Axios client — attaches JWT, centralizes API base URL & error handling.
 */
import axios, { AxiosError } from 'axios';

type AuthTokenGetter = () => string | null;
type AuthLogoutFn = () => void;

let getAuthToken: AuthTokenGetter = () => null;
let authLogout: AuthLogoutFn = () => {};

export function configureAuthInterceptors(getToken: AuthTokenGetter, logout: AuthLogoutFn) {
  getAuthToken = getToken;
  authLogout = logout;
}

/**
 * Base URL resolution:
 *  - EXPO_PUBLIC_API_URL env override (e.g. for a local backend on your LAN)
 *  - Defaults to the production backend on Render
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://adminkickstake.onrender.com';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 25000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      authLogout();
    }
    return Promise.reject(error);
  }
);

/** Extract a human-friendly message from an Axios error */
export function extractError(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; details?: Record<string, string> } | undefined;
    if (data?.details) {
      return Object.values(data.details)[0] ?? data.message ?? fallback;
    }
    return data?.message ?? fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

