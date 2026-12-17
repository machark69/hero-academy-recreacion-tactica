import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: { provider: 'v8', include: ['src/engine/**', 'src/ai/**'], exclude: ['src/ai/worker.ts'], reporter: ['text', 'text-summary'] },
    testTimeout: 60000,
  },
});
