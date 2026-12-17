import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: { provider: 'v8', include: ['src/engine/**', 'src/ai/**'], exclude: ['src/ai/worker.ts'], reporter: ['text', 'text-summary'] },
    testTimeout: 60000,
  },
});
