import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';
import catalogHandler from './api/catalog.js';

export default defineConfig(({ mode, command }) => {
  // Local development exercises the same API without writing to GitHub.
  if (command === 'serve') {
    Object.assign(process.env, loadEnv(mode, process.cwd(), 'ADMIN_PASSWORD'));
    process.env.CATALOG_LOCAL_FILE = resolve('.local/catalogo-datos.json');
  }
  return {
    plugins: [react(), tailwindcss(), {
      name: 'cocoricco-local-api',
      configureServer(server) {
        server.middlewares.use('/api/catalog', catalogHandler);
      },
      configurePreviewServer(server) {
        server.middlewares.use('/api/catalog', catalogHandler);
      }
    }],
    server: { port: 3002, host: true }
  };
});
