import { QueryClient } from '@tanstack/react-query';

// React Query caches server data for us and handles loading/refetching. These
// defaults keep things calm: don't spam refetches, keep data fresh for 10s.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },
  },
});
