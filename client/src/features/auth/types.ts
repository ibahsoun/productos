/** The authenticated user, as returned by GET /auth/me and login/register. */
export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: string;
  /** Tenant the user belongs to; API queries are scoped to it (4.3). */
  workspaceId: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** Login / register response shape from the API. */
export interface AuthResult extends AuthTokens {
  user: CurrentUser;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  name: string;
  password: string;
}
