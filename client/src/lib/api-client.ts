import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import {
  AUTH_TOKEN_KEY,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from './auth-storage';

// Re-export so existing importers of AUTH_TOKEN_KEY keep working.
export { AUTH_TOKEN_KEY };

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/**
 * Shared axios instance. Every data hook calls through this once a module is wired to
 * the API. It attaches the JWT from localStorage and transparently recovers from an
 * expired access token: on a 401 it refreshes once, replays the original request, and
 * only gives up (clear tokens → redirect to /sign-in) if the refresh itself fails.
 */
export const apiClient = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the access token (if present) to every request.
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Requests whose own 401 must NOT trigger a refresh (they ARE the auth flow). */
function isAuthRoute(url?: string): boolean {
  return Boolean(url && /\/auth\/(login|register|refresh)$/.test(url));
}

/** Send the user to sign-in once the session is unrecoverable. */
function redirectToSignIn(): void {
  if (!window.location.pathname.startsWith('/sign-in')) {
    const from = window.location.pathname + window.location.search;
    window.location.assign(`/sign-in?from=${encodeURIComponent(from)}`);
  }
}

// In-flight refresh shared by every request that 401s concurrently — we refresh once.
let refreshPromise: Promise<string> | null = null;

/**
 * Refresh the access token (single-flight) and persist the new pair. Exported so the
 * SSE chat stream — which uses bare fetch, bypassing the axios interceptor — can reuse
 * the exact same refresh path on a 401.
 */
export async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error('No refresh token');
  // Bare axios (not apiClient) so this call skips the interceptors and can't recurse.
  const { data } = await axios.post<{ accessToken: string; refreshToken: string }>(
    `${baseURL}/auth/refresh`,
    { refreshToken },
    { headers: { 'Content-Type': 'application/json' } },
  );
  setTokens(data.accessToken, data.refreshToken);
  return data.accessToken;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    const shouldRefresh =
      error.response?.status === 401 &&
      original != null &&
      !original._retry &&
      !isAuthRoute(original.url);

    if (!shouldRefresh || !original) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const newToken = await refreshPromise;
      original.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(original);
    } catch (refreshError) {
      // Refresh failed → the session is dead. Clear and bounce to sign-in.
      clearTokens();
      redirectToSignIn();
      return Promise.reject(refreshError);
    }
  },
);
