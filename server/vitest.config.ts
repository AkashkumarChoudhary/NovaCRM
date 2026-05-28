import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
    fileParallelism: false, // shared test DB — run serially
    hookTimeout: 30000,
    testTimeout: 30000,
  },
});
