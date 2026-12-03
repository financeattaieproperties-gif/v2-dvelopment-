import { defineConfig, loadEnv, type Plugin, type ViteDevServer, type PreviewServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';

// Prevent Vite CLI from exiting when stdin sends EOF in non-interactive container environments
process.env.CI = 'true';
const origStdinOn = process.stdin.on.bind(process.stdin);
process.stdin.on = ((event: string, listener: (...args: any[]) => void) => {
  if (event === 'end' || event === 'close') {
    return process.stdin;
  }
  return origStdinOn(event, listener);
}) as typeof process.stdin.on;
process.stdin.addListener = process.stdin.on;

/** Serve built panel files locally; API requests always go to PHP. */
function createPanelStaticRoutesPlugin(): Plugin {
  const attachMiddleware = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use((req, res, next) => {
      if (!req.url) return next();
      const pathname = new URL(req.url, 'http://localhost:3000').pathname;
      const method = req.method || 'GET';
      // Serve sub-application static assets and HTML entries for all standalone panels
      const subAppMatch = pathname.match(/^\/(admin|customer|callcenter|management|ceo|sales-leader|sales|finance|marketing|engineering)(\/.*)?$/);
      if (subAppMatch && method === 'GET') {
        const subApp = subAppMatch[1];
        if (/\.[a-zA-Z0-9]+$/.test(pathname)) {
          const candidateAsset = path.resolve(import.meta.dirname, `./public${pathname}`);
          if (fs.existsSync(candidateAsset) && fs.statSync(candidateAsset).isFile()) {
            const ext = path.extname(candidateAsset).toLowerCase();
            const mimeMap: Record<string, string> = {
              '.js': 'application/javascript; charset=utf-8',
              '.mjs': 'application/javascript; charset=utf-8',
              '.css': 'text/css; charset=utf-8',
              '.html': 'text/html; charset=utf-8',
              '.json': 'application/json; charset=utf-8',
              '.webmanifest': 'application/manifest+json; charset=utf-8',
              '.svg': 'image/svg+xml',
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.webp': 'image/webp',
              '.ttf': 'font/ttf',
              '.woff': 'font/woff',
              '.woff2': 'font/woff2',
            };
            res.statusCode = 200;
            res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
            res.end(fs.readFileSync(candidateAsset));
            return;
          }
        } else {
          const candidateHtml = path.resolve(import.meta.dirname, `./public/${subApp}/index.html`);
          if (fs.existsSync(candidateHtml)) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(fs.readFileSync(candidateHtml, 'utf8'));
            return;
          }
        }
      }

      next();
    });
  };
  return {
    name: 'local-panel-static-routes',
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const gmpKey =
    env.GOOGLE_MAPS_PLATFORM_KEY ||
    env.VITE_GOOGLE_MAPS_API_KEY ||
    env.GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_PLATFORM_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    '';

  return {
    define: {
      'process.env.GOOGLE_MAPS_PLATFORM_KEY': JSON.stringify(gmpKey),
      'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(gmpKey),
    },
    plugins: [
      react(),
      tailwindcss(),
      createPanelStaticRoutesPlugin(),
    ],
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true,
      strictPort: true,
      hmr: false,
      proxy: {
        '/api': 'http://127.0.0.1:8888',
        '/staff-api': 'http://127.0.0.1:8891',
        '/customer-api': 'http://127.0.0.1:8888',
        '/visual-config': 'http://127.0.0.1:8888',
      },
    },
    clearScreen: false,
    resolve: {
      dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom'],
      alias: { '@': path.resolve(import.meta.dirname, './src') },
    },
    optimizeDeps: {
      entries: ['index.html', 'src/main.tsx'],
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-router-dom',
        'react-helmet-async',
        'react-i18next',
        'i18next',
        'lucide-react',
        'motion/react',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
        'clsx',
        'tailwind-merge',
        'react-hook-form',
        '@hookform/resolvers/zod',
        'zod',
        'recharts',
        '@vis.gl/react-google-maps',
      ],
    },
    build: {
      outDir: 'dist',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-router')
            ) {
              return 'vendor-core';
            }
            if (id.includes('node_modules/@vis.gl/react-google-maps')) {
              return 'vendor-maps';
            }
            if (id.includes('node_modules/motion')) {
              return 'vendor-animations';
            }
            if (id.includes('node_modules/react-hook-form') || id.includes('node_modules/zod')) {
              return 'vendor-forms';
            }
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
  };
});


