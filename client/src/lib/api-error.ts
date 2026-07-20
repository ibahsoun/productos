import { AxiosError } from 'axios';

/**
 * Turn any thrown value into a human-readable message. NestJS errors arrive as
 * `{ message: string | string[], error, statusCode }`, so we unwrap that first
 * (validation errors come back as an array of field messages).
 */
export function getApiErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { message?: unknown } | undefined;
    const message = data?.message;
    if (Array.isArray(message) && message.length > 0) return message.join('. ');
    if (typeof message === 'string' && message) return message;
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
