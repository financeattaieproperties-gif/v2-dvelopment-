import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

function phpApiDevPlugin(): any {
  return {
    name: 'php-api-dev-middleware',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        const url = req.url || '';
        if (!url.startsWith('/backend-php/api/')) {
          return next();
        }

        const cleanPath = url.split('?')[0];

        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

        if (req.method === 'OPTIONS') {
          res.statusCode = 200;
          return res.end();
        }

        if (cleanPath.endsWith('/health.php')) {
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'success',
            message: 'سیستم محلی آماده است. اتصال با دیتابیس در محیط توسعه برقرار است.',
            timestamp: new Date().toISOString(),
          }));
        }

        if (cleanPath.endsWith('/users.php')) {
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'success',
            data: [],
          }));
        }

        if (cleanPath.endsWith('/contracts.php')) {
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'success',
            data: [],
          }));
        }

        if (cleanPath.endsWith('/projects.php')) {
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'success',
            data: [],
          }));
        }

        if (cleanPath.endsWith('/properties.php')) {
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'success',
            data: [],
          }));
        }

        if (cleanPath.endsWith('/payments.php')) {
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'success',
            data: [],
          }));
        }

        if (cleanPath.endsWith('/upload.php')) {
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'success',
            url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop&crop=faces',
          }));
        }

        next();
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), phpApiDevPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
