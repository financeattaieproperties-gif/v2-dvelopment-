import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

async function loadApi() {
  const filename = new URL('../../../apps/staff/src/api.ts', import.meta.url);
  const source = fs.readFileSync(filename, 'utf8').replaceAll('import.meta.env.', 'globalThis.__staffTestEnv.');
  const taskSource = fs.readFileSync(new URL('../../../apps/staff/src/taskEnhancements.ts', import.meta.url), 'utf8');
  const taskModule = `data:text/javascript;base64,${Buffer.from(ts.transpile(taskSource, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })).toString('base64')}`;
  const compiled = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })
    .replaceAll('"../../../packages/staff-contracts/role-preference.mjs"', JSON.stringify(new URL('../../../packages/staff-contracts/role-preference.mjs', import.meta.url).href))
    .replaceAll('"./auth/firebase.mjs"', JSON.stringify(new URL('../../../apps/staff/src/auth/firebase.mjs', import.meta.url).href))
    .replaceAll('"./taskEnhancements"', JSON.stringify(taskModule));
  return (await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}#${Math.random()}`)).api;
}

test('staff API exchanges password with Firebase and sends only ID token to PHP', async () => {
  globalThis.__staffTestEnv = { VITE_STAFF_FIREBASE_API_KEY: 'fixture-public-key' };
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  const browserWindow = new EventTarget();
  const sessionEndings = [];
  browserWindow.addEventListener('attaie-vault-session-ending', () => sessionEndings.push('ended'));
  globalThis.window = browserWindow;
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, options });
    if (String(url).startsWith('https://identitytoolkit.googleapis.com/')) return Response.json({ idToken: 'fixture-token' });
    return Response.json({ data: { csrfToken: 'fixture-csrf', user: { id: 8 } } });
  };
  try {
    const api = await loadApi();
    await api.login('agent@example.test', 'fixture-password');
    assert.equal(sessionEndings.length, 1, 'Starting another login cancels private Vault work');
    const provider = calls.find(call => String(call.url).includes('identitytoolkit.googleapis.com'));
    assert.ok(provider, 'Credentials must be checked by Firebase');
    assert.equal(JSON.parse(provider.options.body).password, 'fixture-password');
    const phpLogin = calls.find(call => String(call.url).endsWith('/auth/login'));
    assert.deepEqual(JSON.parse(phpLogin.options.body), { idToken: 'fixture-token' });
    assert.equal(phpLogin.options.headers['X-CSRF-Token'], 'fixture-csrf');
    await api.resetPassword('agent@example.test');
    assert.ok(calls.some(call => String(call.url).includes('accounts:sendOobCode')));
    await api.logout();
    assert.equal(sessionEndings.length, 2, 'Signing out cancels private Vault work before the response');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    delete globalThis.__staffTestEnv;
  }
});

test('staff login retries a temporary verification issue with fresh CSRF and does not retry rejected tokens', async () => {
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  const browserWindow = new EventTarget();
  let expiryEvents = 0;
  browserWindow.addEventListener('staff-session-expired', () => expiryEvents++);
  globalThis.window = browserWindow;
  globalThis.__staffTestEnv = { VITE_STAFF_FIREBASE_API_KEY: 'fixture-public-key' };
  let firebaseCalls = 0;
  let sessionCalls = 0;
  let loginCalls = 0;
  let verificationStatus = 503;
  globalThis.fetch = async (url, options = {}) => {
    if (String(url).startsWith('https://identitytoolkit.googleapis.com/')) {
      firebaseCalls++;
      return Response.json({ idToken: 'fixture-token' });
    }
    if (String(url).endsWith('/session')) {
      return Response.json({ data: { csrfToken: 'csrf-' + ++sessionCalls, user: null } });
    }
    assert.ok(String(url).endsWith('/auth/login'));
    assert.equal(options.headers['X-CSRF-Token'], 'csrf-' + sessionCalls);
    assert.deepEqual(JSON.parse(options.body), { idToken: 'fixture-token' });
    loginCalls++;
    if (loginCalls === 2) return Response.json({ data: { csrfToken: 'signed-in', user: { id: 8 } } });
    return Response.json({ error: { message: 'Fixture verification error' } }, { status: verificationStatus });
  };
  try {
    const api = await loadApi();
    assert.equal((await api.login('agent@example.test', 'fixture-password')).user.id, 8);
    assert.deepEqual([firebaseCalls, sessionCalls, loginCalls], [1, 2, 2]);
    verificationStatus = 401;
    await assert.rejects(api.login('agent@example.test', 'fixture-password'), { status: 401 });
    assert.deepEqual([firebaseCalls, sessionCalls, loginCalls], [2, 3, 3]);
    assert.equal(expiryEvents, 0);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    delete globalThis.__staffTestEnv;
  }
});
