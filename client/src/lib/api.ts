import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';
import type { AuthResponse } from '@/types';

const API_URL = import.meta.env.VITE_API_URL as string;

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // send/receive httpOnly refresh cookie
});

// Attach access token from memory on every request.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Coalesce concurrent 401s into a single in-flight /auth/refresh, then retry the
// original request. `refreshing` is non-null only while a refresh is in flight, so
// simultaneous 401s share one refresh; a 401 arriving after a refresh completes
// triggers a new refresh (expected).
let refreshing: Promise<string | null> | null = null;

async function doRefresh(): Promise<string | null> {
  try {
    const res = await axios.post<AuthResponse>(`${API_URL}/auth/refresh`, {}, { withCredentials: true });
    const token = res.data.accessToken;
    useAuthStore.getState().setAuth(token, res.data.user);
    return token;
  } catch {
    useAuthStore.getState().clear();
    return null;
  } finally {
    refreshing = null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retried?: boolean };
    const isAuthCall = original.url?.includes('/auth/');
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshing = refreshing ?? doRefresh();
      const token = await refreshing;
      if (token) {
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);
