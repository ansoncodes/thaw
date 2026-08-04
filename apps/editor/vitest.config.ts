import { defineConfig } from 'vitest/config';

// Deliberately not reusing vite.config.ts: these tests cover the pure modules
// (history, geometry) and need no React plugin or DOM.
export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.test.ts'],
  },
});
