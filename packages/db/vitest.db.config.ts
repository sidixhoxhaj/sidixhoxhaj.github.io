import { defineConfig } from 'vitest/config';

/** Tests against the local Supabase stack: run `pnpm db:start` first. */
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    testTimeout: 20_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
});
