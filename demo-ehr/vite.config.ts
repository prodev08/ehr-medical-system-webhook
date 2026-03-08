import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: __dirname,
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
  server: {
    host: true,
    port: 5174,
    strictPort: false,
    open: true,
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
      '/webhooks': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
});
