import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';

export default defineConfig(() => {
  const testEnv = loadEnv('test', process.cwd(), '');
  return {
    test: {
      env: testEnv,
      environment: 'node',
      include: ['src/**/*.test.ts'],
      setupFiles: ['src/test/setup.ts'],
      fileParallelism: false,
      hookTimeout: 30000,
      testTimeout: 30000,
    },
  };
});
