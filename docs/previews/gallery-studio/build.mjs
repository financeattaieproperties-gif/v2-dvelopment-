import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const root = dirname(fileURLToPath(import.meta.url));
const target = resolve(process.argv[2] ?? resolve(root, 'dist', 'Attaie Gallery Studio.html'));
const result = await build({
  root,
  configFile: false,
  base: './',
  plugins: [react()],
  build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false, chunkSizeWarningLimit: 3000 },
});
const files = result.output;
const html = files.find((file) => file.fileName === 'index.html').source;
const script = files.find((file) => file.type === 'chunk' && file.isEntry).code;
const style = files.find((file) => file.fileName.endsWith('.css')).source;
const standalone = html
  .replace(/<script type="module"[^>]*><\/script>/, () => `<script type="module">${script.replaceAll('</script', '<\\/script')}</script>`)
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${style}</style>`);
await mkdir(dirname(target), { recursive: true });
await writeFile(target, standalone);
if (!(await readFile(target, 'utf8')).includes('<style>')) throw new Error('Styles were not embedded.');
console.log(target);
