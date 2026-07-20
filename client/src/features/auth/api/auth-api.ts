import { apiClient } from '@/lib/api-client';
import type { AuthResult, CurrentUser, LoginInput, RegisterInput } from '../types';

export async function loginRequest(input: LoginInput): Promise<AuthResult> {
  const { data } = await apiClient.post<AuthResult>('/auth/login', input);
  return data;
}

export async function registerRequest(input: RegisterInput): Promise<AuthResult> {
  const { data } = await apiClient.post<AuthResult>('/auth/register', input);
  return data;
}

/** Fetch the signed-in user. 401s here flow through the api-client refresh path. */
export async function fetchMe(): Promise<CurrentUser> {
  const { data } = await apiClient.get<CurrentUser>('/auth/me');
  return data;
}
