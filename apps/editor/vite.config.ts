import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // @thaw/engine is consumed as TypeScript source, not a built bundle. Excluding
  // it from dep pre-bundling keeps edits to the engine hot-reloading in the editor.
  optimizeDeps: { exclude: ['@thaw/engine'] },
  server: { port: 5173 },
});
