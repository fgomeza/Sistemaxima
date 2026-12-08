import { defineConfig, devices } from '@playwright/test';

// Navigation speed (docs/guias/navegacion-rapida-nextjs.md). Runs the app twice, the way it is
// developed (next dev) and the way Netlify serves it (next build + start), with no database:
// the /api answers are mocked in the test, and without Supabase env the proxy lets every request
// through (src/proxy.ts). Stop your own `next dev` first: Next runs one per folder.
const noSupabase = { NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' };

export default defineConfig({
  testDir: 'e2e',
  testMatch: 'navigation.spec.ts',
  fullyParallel: false,
  workers: 1,
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  projects: [
    { name: 'dev', use: { baseURL: 'http://localhost:3100' } },
    { name: 'prod', use: { baseURL: 'http://localhost:3101' } },
  ],
  webServer: [
    {
      command: 'npx next dev -p 3100',
      url: 'http://localhost:3100/version.json',
      env: noSupabase,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'npx next build && npx next start -p 3101',
      url: 'http://localhost:3101/version.json',
      env: noSupabase,
      reuseExistingServer: false,
      timeout: 300_000,
    },
  ],
});
