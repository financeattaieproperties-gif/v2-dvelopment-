import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';

function memoryStorage(initial = {}) {
  const entries = new Map(Object.entries(initial));
  return { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), removeItem: key => entries.delete(key), key: index => [...entries.keys()][index] ?? null, get length() { return entries.size; } };
}
function compile(file) {
  const source = fs.readFileSync(file, 'utf8').replace(/import\.meta\.env/g, '({})').replace(/import\.meta\.dirname/g, JSON.stringify(path.dirname(path.resolve(file))));
  return ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 } }).outputText;
}
function adminModule(file, fetch, localStorage = memoryStorage(), sessionStorage = memoryStorage()) {
  const module = { exports: {} };
  new Function('require', 'module', 'exports', 'fetch', 'localStorage', 'sessionStorage', 'window', compile(file))(
    createRequire(path.resolve(file)), module, module.exports, fetch, localStorage, sessionStorage,
    { location: { reload() {} }, dispatchEvent() {} },
  );
  return module.exports;
}

test('staff URL preview flags never replace authenticated API or bootstrap a fixture identity', async () => {
  const file = 'apps/staff/src/staffConfig.ts';
  const realApi = { session: async () => ({ user: null }) };
  for (const pathname of ['/dashboard/', '/ceo/', '/sales/']) {
    const module = { exports: {} };
    const require = specifier => {
      if (specifier === './api') return { api: realApi };
      if (specifier === './pwa/register') return { registerSalesServiceWorker() {} };
      if (specifier === './runtimeDataCleanup') return { clearSyntheticOfflineSnapshots() {} };
      assert.ok(!specifier.includes('preview'), 'Runtime must never import fixture clients');
      return createRequire(path.resolve(file))(specifier);
    };
    const AsyncFunction = Object.getPrototypeOf(async function() {}).constructor;
    await new AsyncFunction('require', 'module', 'exports', 'location', 'document', '__STAFF_ROLE__', '__STAFF_PREVIEW_ALLOWED__', compile(file))(
      require, module, module.exports,
      { pathname, hostname: 'localhost', search: '?preview=1&role=ceo' },
      { documentElement: { dataset: {} } }, 'dashboard', true,
    );
    assert.equal(module.exports.isPreview, false);
    assert.equal(module.exports.client, realApi);
    assert.equal((await module.exports.client.session()).user, null);
  }
  const shell = fs.readFileSync('apps/staff/src/main.tsx', 'utf8');
  assert.ok(!shell.includes('presentation-role-switcher'), 'URL preview flags must not expose a role impersonation control');
  assert.equal(fs.existsSync('apps/staff/src/preview.ts'), false);
  assert.ok(fs.existsSync('tests/staff/fixtures/preview-client.ts'));
});

test('public dev config routes API traffic to PHP without synthesizing data or sign-in', () => {
  const file = 'vite.config.ts';
  const module = { exports: {} };
  const nativeRequire = createRequire(path.resolve(file));
  const require = specifier => {
    if (specifier === 'vite') return { defineConfig: value => value, loadEnv: () => ({}) };
    if (specifier === '@vitejs/plugin-react' || specifier === '@tailwindcss/vite') return () => ({ name: 'build-plugin' });
    return nativeRequire(specifier);
  };
  const stdin = { on() { return this; }, addListener() { return this; } };
  new Function('require', 'module', 'exports', 'process', compile(file))(require, module, module.exports, { env: {}, stdin, cwd: () => process.cwd() });
  const config = module.exports.default({ mode: 'development' });
  assert.equal(config.server.proxy['/api'], 'http://127.0.0.1:8888');
  assert.ok(!config.plugins.some(plugin => /mock|fixture/.test(plugin.name)));
  let middleware;
  config.plugins.find(plugin => plugin.name === 'local-panel-static-routes').configureServer({ middlewares: { use(value) { middleware = value; } } });
  let next = 0;
  middleware({ url: '/api/admin-login.php', method: 'POST' }, { end() { assert.fail('Config must not fake an API response'); } }, () => next++);
  assert.equal(next, 1);
});

test('Admin SEO never replaces server failure with cached records or successful local writes', async () => {
  const storage = memoryStorage({ attaie_seo_settings_v1: JSON.stringify({ title: 'Fictional cached SEO' }), attaie_seo_keywords_v1: JSON.stringify([{ id: 1, keyword: 'fake-keyword', enabled: true }]) });
  const session = memoryStorage({ admin_csrf_token: 'fictional-test-csrf' });
  const { api } = adminModule('admin-panel/src/api.ts', async () => new Response(JSON.stringify({ error: 'Fixture backend unavailable' }), { status: 503 }), storage, session);
  await assert.rejects(api.getSeoSettings(), /Fixture backend unavailable/);
  await assert.rejects(api.getSeoKeywords(), /Fixture backend unavailable/);
  await assert.rejects(api.updateSeoSettings({ title: 'Unconfirmed change' }), /Fixture backend unavailable/);
  assert.equal(JSON.parse(storage.getItem('attaie_seo_settings_v1')).title, 'Fictional cached SEO');
});

test('visual configuration keeps user draft but reports failed save/publish/read as errors', async () => {
  const storage = memoryStorage({ attaie_visual_config_draft: JSON.stringify({ projects: { fixture: {} } }) });
  const session = memoryStorage();
  const { visualConfigApi } = adminModule('admin-panel/src/visualConfigApi.ts', async () => new Response(JSON.stringify({ error: 'Fixture backend unavailable' }), { status: 503 }), storage, session);
  const config = { schemaVersion: 1, revision: 'local-draft', updatedAt: '2026-12-02T00:00:00Z', projects: {}, landingHero: { imageUrl: null, focalPoint: { x: 0.5, y: 0.5 } } };
  await assert.rejects(visualConfigApi.getConfig(), /Fixture backend unavailable/);
  await assert.rejects(visualConfigApi.saveDraft(config), /Fixture backend unavailable/);
  assert.deepEqual(JSON.parse(storage.getItem('attaie_visual_config_draft')).projects, {});
  await assert.rejects(visualConfigApi.publish(config), /Fixture backend unavailable/);
  assert.equal(session.getItem('attaie_visual_preview_config'), null);
});
test('runtime cleanup removes only positively synthetic snapshots and preserves real work and outboxes', () => {
  const { clearSyntheticOfflineSnapshots } = adminModule('apps/staff/src/runtimeDataCleanup.ts', () => assert.fail('No network'));
  const real = JSON.stringify({ version: 1, user: { id: 1, username: 'employee@company.af', role: 'sales', firebaseUid: 'local_legacy_1' }, views: { leads: [{ id: 1 }] } });
  const outbox = JSON.stringify([{ id: 'draft-1', userId: 1, body: { customerName: 'Fictional but user-authored draft' } }]);
  const storage = memoryStorage({
    attaie_staff_offline_v1_sales: JSON.stringify({ version: 1, user: { id: 2, username: 'sample9@example.invalid', role: 'sales' } }),
    attaie_staff_offline_v1_ceo: JSON.stringify({ version: 1, user: { id: 3, role: 'ceo', firebaseUid: 'preview-ceo' } }),
    attaie_staff_offline_v1_manager: JSON.stringify({ version: 1, user: { id: 4, role: 'manager', email: 'qa@workspace.test' } }),
    attaie_staff_offline_v1_real: real,
    attaie_staff_outbox_v1_sales: outbox,
    attaie_staff_offline_v1_unknown: '{broken',
    unrelated_preferences: 'retained',
  });
  assert.equal(clearSyntheticOfflineSnapshots(storage), 3);
  assert.equal(storage.getItem('attaie_staff_offline_v1_sales'), null);
  assert.equal(storage.getItem('attaie_staff_offline_v1_real'), real);
  assert.equal(storage.getItem('attaie_staff_outbox_v1_sales'), outbox);
  assert.equal(storage.getItem('attaie_staff_offline_v1_unknown'), '{broken');
  assert.equal(storage.getItem('unrelated_preferences'), 'retained');
  assert.equal(clearSyntheticOfflineSnapshots(storage), 0);
});
test('synthetic outbox collisions are quarantined intact rather than replayed as a real account', () => {
  const { clearSyntheticOfflineSnapshots, getRuntimeCleanupSummary, isRetiredPreviewOutboxIdentity } = adminModule('apps/staff/src/runtimeDataCleanup.ts', () => assert.fail('No network'));
  const previewEntry = { id: 'preview-draft', userId: 2, kind: 'lead_entry', payload: { customerName: 'Fictional test draft' } };
  const realEntry = { id: 'real-draft', userId: 900, kind: 'lead_entry', payload: { customerName: 'Preserved user draft' } };
  const storage = memoryStorage({ attaie_staff_offline_v1_sales: JSON.stringify({ version: 1, user: { id: 2, role: 'sales', username: 'fixture@example.invalid' } }), attaie_staff_outbox_v1_sales: JSON.stringify([previewEntry, realEntry]) });
  assert.equal(clearSyntheticOfflineSnapshots(storage), 1);
  assert.deepEqual(JSON.parse(storage.getItem('attaie_staff_outbox_v1_sales')), [realEntry]);
  const quarantine = Array.from({ length: storage.length }, (_, index) => storage.key(index)).find(key => key.startsWith('attaie_staff_quarantined_preview_outbox_v1_'));
  assert.deepEqual(JSON.parse(storage.getItem(quarantine)).entries, [previewEntry]);
  assert.deepEqual(getRuntimeCleanupSummary(), { removedSnapshots: 1, quarantinedEntries: 1, blockedOutboxes: 0 });
  assert.equal(isRetiredPreviewOutboxIdentity('sales', 2), false);
});

test('storage failure preserves all work and blocks a proven preview identity from automatic replay', () => {
  const { clearSyntheticOfflineSnapshots, isRetiredPreviewOutboxIdentity, getRuntimeCleanupSummary } = adminModule('apps/staff/src/runtimeDataCleanup.ts', () => assert.fail('No network'));
  const outbox = JSON.stringify([{ id: 'preserved', userId: 2, kind: 'lead_entry', payload: {} }]);
  const storage = memoryStorage({ attaie_staff_offline_v1_sales: JSON.stringify({ version: 1, user: { id: 2, role: 'sales', firebaseUid: 'preview-sales' } }), attaie_staff_outbox_v1_sales: outbox });
  storage.setItem = () => { throw new Error('Quota exceeded'); };
  assert.equal(clearSyntheticOfflineSnapshots(storage), 0);
  assert.equal(storage.getItem('attaie_staff_outbox_v1_sales'), outbox);
  assert.equal(isRetiredPreviewOutboxIdentity('sales', 2), true);
  assert.equal(isRetiredPreviewOutboxIdentity('sales', 900), false);
  assert.equal(getRuntimeCleanupSummary().blockedOutboxes, 1);
});
test('runtime cleanup is safe without browser storage and never identifies real names or legacy UIDs as fixtures', () => {
  const module = { exports: {} };
  new Function('module', 'exports', compile('apps/staff/src/runtimeDataCleanup.ts'))(module, module.exports);
  assert.equal(module.exports.clearSyntheticOfflineSnapshots(), 0);
  assert.equal(module.exports.isSyntheticOfflineIdentity({ name: 'Fictional Design Company', username: 'designer@company.af', firebaseUid: 'local_legacy_7' }), false);
  assert.equal(module.exports.isSyntheticOfflineIdentity({ username: 'sample@company.af' }), false);
  assert.equal(module.exports.isSyntheticOfflineIdentity({ firebaseUid: 'fixture-user-7' }), true);
});

test('transient storage enumeration or read failure cannot turn a synthetic outbox into trusted work', () => {
  const { clearSyntheticOfflineSnapshots, canUseRuntimeOfflineCache } = adminModule('apps/staff/src/runtimeDataCleanup.ts', () => assert.fail('No network'));
  const snapshot = JSON.stringify({ version: 1, user: { id: 2, role: 'sales', username: 'sample@example.invalid' } });
  const outbox = JSON.stringify([{ id: 'preserved', userId: 2, payload: {} }]);
  const storage = memoryStorage({ attaie_staff_offline_v1_sales: snapshot, attaie_staff_outbox_v1_sales: outbox });
  const originalKey = storage.key; storage.key = () => { throw new Error('Temporarily unavailable'); };
  assert.equal(clearSyntheticOfflineSnapshots(storage), 0);
  storage.key = originalKey;
  assert.equal(canUseRuntimeOfflineCache('sales', storage), false);
  const originalGet = storage.getItem; storage.getItem = () => { throw new Error('Temporarily unreadable'); };
  assert.equal(canUseRuntimeOfflineCache('sales', storage), false);
  storage.getItem = originalGet;
  assert.equal(storage.getItem('attaie_staff_offline_v1_sales'), snapshot);
  assert.equal(storage.getItem('attaie_staff_outbox_v1_sales'), outbox);
  assert.equal(clearSyntheticOfflineSnapshots(storage), 1);
  assert.equal(canUseRuntimeOfflineCache('sales', storage), true);
  assert.equal(storage.getItem('attaie_staff_outbox_v1_sales'), null);
  const main = fs.readFileSync('apps/staff/src/main.tsx','utf8');
  assert.match(main, /if \(!canUseRuntimeOfflineCache\(panelSpec.panelId\) \|\| isRetiredPreviewOutboxIdentity/);
  const profile = fs.readFileSync('apps/staff/src/components/ProfileWorkspace.tsx','utf8');
  assert.doesNotMatch(profile, /if \(!hasBlockedPreviewOutbox/);
});
