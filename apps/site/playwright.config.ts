import { defineConfig, devices } from '@playwright/test';

/** Smoke tests against the built site (pnpm build first). */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4322' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // --ignore-lock keeps the server in the foreground so Playwright can manage it.
    command: 'pnpm exec astro preview --port 4322 --ignore-lock',
    url: 'http://localhost:4322/en/',
    reuseExistingServer: !process.env.CI,
  },
});
