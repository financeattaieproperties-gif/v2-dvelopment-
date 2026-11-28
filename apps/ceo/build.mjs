import { build } from 'vite';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rename, copyFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const directory = await mkdtemp(path.join(root, '.enterprise-ceo-'));
const out = path.join(directory, 'web');
process.env.STAFF_ROLE = 'dashboard';
process.env.STAFF_MOBILE_APP = '0';
process.env.STAFF_ALLOW_PREVIEW = '0';
await build({
  configFile: path.join(root, 'apps/staff/vite.config.mjs'),
  base: '/ceo/',
  define: { __STAFF_ROLE__: JSON.stringify('ceo'), __STAFF_PREVIEW_ALLOWED__: 'false' },
  build: { outDir: out, emptyOutDir: false, rollupOptions: { input: path.join(root, 'apps/staff/ceo/index.html') } },
});
const nested = path.join(out, 'ceo/index.html');
try { await stat(nested); await rename(nested, path.join(out, 'index.html')); } catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const html = await readFile(path.join(out, 'index.html'), 'utf8');
if (!html.includes('/ceo/assets/')) throw new Error('CEO asset base was not generated');
await copyFile(path.join(root, 'deployment/staff/dashboard.htaccess'), path.join(out, '.htaccess'));
async function walk(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await walk(file));
    else if (entry.isFile()) {
      const relative = path.relative(out, file).split(path.sep).join('/');
      if (!/^(index\.html|\.htaccess|assets\/.+)$/.test(relative)) throw new Error('Unexpected release file: ' + relative);
      result.push({ path: relative, sha256: createHash('sha256').update(await readFile(file)).digest('hex') });
    } else throw new Error('Unexpected non-file release entry');
  }
  return result.sort((a, b) => a.path.localeCompare(b.path));
}
const manifest = { application: 'ceo', route: '/ceo/', commit: sha, previewEnabled: false, files: await walk(out) };
await writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('CEO-only artifact: ' + directory);
