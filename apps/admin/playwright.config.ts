import { defineConfig, devices } from '@playwright/test';
import { localEnv } from '@sx/db/testing';

const PORT = 5175;
const env = localEnv();

/**
 * Smoke tests against the production build of the admin, served by `vite preview` with the same
 * security headers as Vercel (Content Security Policy included), and the local Supabase stack
 * (pnpm db:start first).
 */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 60_000,
  use: { baseURL: `http://localhost:${String(PORT)}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // --bypass-lock: the tests get their own server even while `pnpm dev` runs on 5173.
    command: `pnpm exec vite build && pnpm exec vite preview --port ${String(PORT)} --strictPort --bypass-lock`,
    url: `http://localhost:${String(PORT)}/login`,
    reuseExistingServer: false,
    env: { VITE_SUPABASE_URL: env.url, VITE_SUPABASE_ANON_KEY: env.anonKey },
  },
});
