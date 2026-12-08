import { AppShell } from '@/components/layout/app-shell';

// Must not read cookies or the session (ADR 0002): that would make every screen dynamic again.
// tests/unit/static-shell.test.ts enforces it.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
