import { defineConfig, devices } from '@playwright/test';

// E2E against local Supabase (`npm run db:start` + `npm run db:reset`) and the dev server.
export default defineConfig({
  testDir: 'e2e',
  // Runs on its own servers, without Supabase: `npm run test:nav` (playwright.nav.config.ts).
  testIgnore: 'navigation.spec.ts',
  fullyParallel: false,
  workers: 1,
  use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure' },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
