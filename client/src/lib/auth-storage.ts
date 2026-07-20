/**
 * Token storage — the single place that reads/writes the JWT pair in localStorage.
 * The api-client and the auth provider both go through these helpers so there is
 * exactly one source of truth for "am I logged in".
 */

/** Access token key — kept as the original name the api-client already shipped with. */
export const AUTH_TOKEN_KEY = 'productos-token';
/** Refresh token key (added in 4.2). */
export const REFRESH_TOKEN_KEY = 'productos-refresh-token';

export function getAccessToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function hasSession(): boolean {
  return Boolean(getAccessToken());
}
