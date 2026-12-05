import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const appRoot = fileURLToPath(new URL('.', import.meta.url));
const repository = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root: appRoot,
  base: '/customer/',
  publicDir: false,
  envDir: repository,
  plugins: [react()],
  server: {
    fs: { allow: [repository] },
    proxy: { '/customer-api': 'http://localhost:8888', '/api': 'http://localhost:8888' },
  },
  build: { outDir: '../../public/customer', emptyOutDir: true },
});
