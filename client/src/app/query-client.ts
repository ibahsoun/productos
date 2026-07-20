import { QueryClient } from '@tanstack/react-query';

/**
 * Central QueryClient config. While the app runs on mock data, retries are off
 * (a "miss" is a code bug, not a flaky network) and staleTime is short so edits
 * during development feel live.
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  });
}
