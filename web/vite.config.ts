import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export default defineConfig({
  root: projectRoot,
  appType: 'spa',
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    outDir: resolve(projectRoot, 'web/dist'),
    emptyOutDir: true,
  },
});
