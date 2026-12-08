import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/** A fresh, retry-free query client per test, as a render `wrapper`. */
export function queryWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return { client, wrapper: Wrapper };
}
