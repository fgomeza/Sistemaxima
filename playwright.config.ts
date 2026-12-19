import { defineConfig, devices } from '@playwright/test';

// E2E. `npm run test:e2e` (scripts/db/e2e.mts) runs it on a throwaway Neon branch and sets
// E2E_PORT: the app then starts fresh on that port, never reusing a running `npm run dev`.
// Without E2E_PORT it runs against local Supabase (`npm run db:start` + `npm run db:reset`) on 3000.
const neonBranch = Boolean(process.env.E2E_PORT);
const port = Number(process.env.E2E_PORT ?? 3000);

export default defineConfig({
  testDir: 'e2e',
  // Runs on its own servers, without a database: `npm run test:nav` (playwright.nav.config.ts).
  testIgnore: 'navigation.spec.ts',
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: neonBranch ? `npx next dev -p ${port}` : 'npm run dev',
    url: `http://localhost:${port}/login`,
    reuseExistingServer: !neonBranch,
    timeout: 120_000,
  },
});
