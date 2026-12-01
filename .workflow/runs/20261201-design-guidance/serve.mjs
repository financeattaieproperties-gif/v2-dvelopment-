import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const servers = [];
const common = { envDir: false, clearScreen: false, logLevel: 'error' };
const cases = [
  ['public', {
    ...common, configFile: false, root, plugins: [react(), tailwind()],
    cacheDir: path.join(root, '.workflow/runs/20261201-design-guidance/vite-public-cache'),
    optimizeDeps: {
      entries: [path.join(root, 'index.html')],
      include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-router-dom', 'react-helmet-async', 'react-i18next', 'i18next', 'lucide-react', 'motion/react', 'firebase/app', 'firebase/auth', 'firebase/firestore', 'clsx', 'tailwind-merge', 'react-hook-form', '@hookform/resolvers/zod', 'zod', 'recharts', '@vis.gl/react-google-maps'],
    },
    resolve: { alias: { '@': path.join(root, 'src') }, dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom'] },
    define: { 'process.env.GOOGLE_MAPS_PLATFORM_KEY': '""' },
  }],
  ['admin', { ...common, root: path.join(root, 'admin-panel'), configFile: path.join(root, 'admin-panel/vite.config.ts') }],
  ['staff', {
    ...common, configFile: false, root: path.join(root, 'apps/staff'), publicDir: false,
    plugins: [react(), { name: 'audit-staff-routing', configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        const [pathname, query] = (request.url || '').split('?');
        const match = pathname.match(/^\/(callcenter|management|sales)\/?$/);
        if (match) request.url = `/${match[1] === 'sales' ? 'dashboard' : match[1]}/index.html${query ? '?' + query : ''}`;
        next();
      });
    } }],
    resolve: { alias: { react: path.join(root, 'node_modules/react'), 'react-dom': path.join(root, 'node_modules/react-dom') }, dedupe: ['react', 'react-dom'] },
    define: { __STAFF_PREVIEW_ALLOWED__: 'true', __STAFF_ROLE__: '"callcenter"' },
  }],
  ['customer', { ...common, configFile: path.join(root, 'apps/customer/vite.config.ts') }],
];
try {
  const origins = {};
  await Promise.all(cases.filter(([name]) => !process.argv[2] || process.argv[2] === name).map(async ([name, config]) => {
    console.log(`Starting ${name} audit server...`);
    const server = await createServer({ ...config, server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, open: false } });
    console.log(`${name} created`);
    await server.listen();
    servers.push(server);
    origins[name] = `http://127.0.0.1:${server.httpServer.address().port}`;
    console.log(`${name} ready`);
    fs.writeFileSync(`.workflow/runs/20261201-design-guidance/origin-${name}.json`, JSON.stringify(origins[name]));
    console.log(`${name} self-probe`, (await fetch(origins[name] + '/index.html', {signal: AbortSignal.timeout(10000)})).status);
    fs.writeFileSync('.workflow/runs/20261201-design-guidance/origins.json', JSON.stringify(origins, null, 2));
  }));
  fs.writeFileSync('.workflow/runs/20261201-design-guidance/origins.json', JSON.stringify(origins, null, 2));
  console.log('Local audit servers ready. Environment-file loading disabled.');
} catch (error) {
  await Promise.all(servers.map(server => server.close()));
  throw error;
}
const close = async () => { await Promise.all(servers.map(server => server.close())); process.exit(0); };
process.on('SIGINT', close);
process.on('SIGTERM', close);
