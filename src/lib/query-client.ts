import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-client';

/**
 * One per app shell (never module-level), so signing out drops every cached row. Data stays
 * fresh 5 min; returning to the app refetches what is on screen, which is how one founder sees
 * the other's changes. Mutations invalidate everything (see useFormAction).
 */
export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        refetchOnWindowFocus: true,
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 1,
      },
    },
  });
}
