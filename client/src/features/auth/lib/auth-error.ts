import { AxiosError } from 'axios';

/** Turn an API/network failure into a human message for the auth forms. */
export function authErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    if (!err.response) {
      return 'Cannot reach the server. Is the API running?';
    }
    const data = err.response.data as { message?: string | string[] } | undefined;
    const message = data?.message;
    if (Array.isArray(message)) return message[0] ?? fallback;
    if (typeof message === 'string') return message;
  }
  return fallback;
}
