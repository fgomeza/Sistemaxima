import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/** A query client per test, as a render `wrapper`: retry-free by default, or the one given. */
export function queryWrapper(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return { client, wrapper: Wrapper };
}
