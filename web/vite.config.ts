import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const here = dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Load env vars from the SHARED root .env (one folder up) so VITE_API_URL
  // lives next to all the other config.
  envDir: resolve(here, '..'),
  server: {
    port: 5173,
    strictPort: true,
  },
});
