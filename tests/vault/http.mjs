import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const php = process.env.VAULT_TEST_PHP || 'php';
const extensions = process.env.VAULT_TEST_PHP_EXT;
const phpArgs = extensions ? [
  '-d', `extension_dir=${extensions}`,
  ...['mysqli', 'pdo_mysql', 'fileinfo'].flatMap(extension => ['-d', `extension=${extension}`]),
] : [];
const database = `attaie_vault_test_${crypto.randomUUID().replaceAll('-', '').slice(0, 20)}`;
const env = { ...process.env, VAULT_TEST_DATABASE: database, STAFF_CONFIG_FILE: '' };
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'attaie-vault-test-'));
const web = path.join(temp, 'public');
const store = path.join(temp, 'vault');
const sessions = path.join(temp, 'sessions');
const adminSessions = path.join(temp, 'admin-sessions');
const fixture = action => {
  const result = spawnSync(php, [...phpArgs, 'tests/vault/fixture.php', action], { env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.error || result.stdout + result.stderr);
};
const phpString = value => `'${value.replaceAll('\\', '/').replaceAll("'", "\\'")}'`;
let server;
let logs = '';
let setup = false;

try {
  setup = true;
  fixture('setup');
  for (const directory of [store, sessions, adminSessions, path.join(web, 'api'), path.join(web, 'staff-api')]) {
    fs.mkdirSync(directory, { recursive: true });
  }
  for (const name of ['vault.php', 'vault-policy.php', 'bootstrap.php']) {
    fs.copyFileSync(`public/api/${name}`, path.join(web, 'api', name));
  }
  const config = fs.readFileSync('public/api/db.example.php', 'utf8')
    .replace('<?php', "<?php\ndefine('ATTAIE_MANUAL_SCHEMA', true);")
    .replace(/function db\(\): mysqli \{[\s\S]*?\n\}/, `function db(): mysqli {
      static $db;
      if (!$db) { $db = new mysqli('127.0.0.1','root','','${database}',3397); $db->set_charset('utf8mb4'); }
      return $db;
    }`)
    .replace("define('WEBSITE_VAULT_STORE_DIR', '');", '')
    .replace("define('WEBSITE_VAULT_ALLOWED_ORIGINS', '');", '')
    .replace('<?php', `<?php\nini_set('session.save_path', ${phpString(adminSessions)});\ndefine('WEBSITE_VAULT_STORE_DIR', ${phpString(store)});\ndefine('WEBSITE_VAULT_ALLOWED_ORIGINS', 'https://localhost,capacitor://localhost');`);
  fs.writeFileSync(path.join(web, 'api/db.php'), config);
  const staffConfig = path.join(temp, 'staff-config.php');
  fs.writeFileSync(staffConfig, `<?php return [
    'dsn'=>'mysql:host=127.0.0.1;port=3397;dbname=${database}',
    'database_user'=>'root','database_password'=>'',
    'session_directory'=>${phpString(sessions)},'allow_local_http'=>true,
  ];`);
  fs.writeFileSync(path.join(web, 'staff-api/paths.php'), `<?php return ['config_file'=>${phpString(staffConfig)}];`);
  const staffSession = (id, version = 1, lastSeen = Math.floor(Date.now() / 1000)) =>
    `user_id|i:${id};auth_version|i:${version};last_seen|i:${lastSeen};csrf|s:10:"staff-csrf";`;
  fs.writeFileSync(path.join(sessions, 'sess_staffok'), staffSession(1));
  fs.writeFileSync(path.join(sessions, 'sess_staffceo'), staffSession(4));
  fs.writeFileSync(path.join(sessions, 'sess_staffexpired'), staffSession(1, 1, 100));
  fs.writeFileSync(path.join(sessions, 'sess_staffrevoked'), staffSession(1, 2));
  fs.writeFileSync(path.join(sessions, 'sess_staffinactive'), staffSession(2));
  fs.writeFileSync(path.join(sessions, 'sess_customer'), staffSession(3));
  fs.writeFileSync(path.join(adminSessions, 'sess_adminok'), 'admin|b:1;admin_user|s:14:"Verified Admin";csrf_token|s:10:"admin-csrf";');
  const listener = net.createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  server = spawn(php, [...phpArgs, '-d', 'upload_max_filesize=500M', '-d', 'post_max_size=512M', '-S', `127.0.0.1:${port}`, '-t', web], { env });
  server.stderr.on('data', chunk => { logs += chunk; });
  for (let tries = 0; ; tries++) {
    try { await fetch(origin); break; }
    catch (error) {
      if (tries === 49) throw error;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  const staff = { Cookie: 'attaie_staff_session=staffok', 'X-Attaie-Vault-Session': 'staff', Origin: origin };
  const admin = { Cookie: 'PHPSESSID=adminok' };
  const staffWrite = { ...staff, 'X-CSRF-Token': 'staff-csrf' };
  const adminWrite = { ...admin, 'X-CSRF-Token': 'admin-csrf' };
  const ceoWrite = { ...staffWrite, Cookie: 'attaie_staff_session=staffceo' };
  const vault = (query = '', headers = {}, method = 'GET', body) =>
    fetch(`${origin}/api/vault.php${query}`, { method, headers, body });
  const json = (method, headers, body) => vault('', { ...headers, 'Content-Type': 'application/json' }, method, JSON.stringify(body));
  const read = async (response, status) => {
    const body = await response.text();
    assert.equal(response.status, status, body);
    return JSON.parse(body);
  };
  await read(await vault(), 401);
  await read(await vault('', staff), 200);
  const unmarkedStaff = { Cookie: staff.Cookie };
  await read(await vault('', unmarkedStaff), 200);
  for (const credentials of [admin, unmarkedStaff, staff]) {
    for (const rejectedOrigin of ['https://elsewhere.attaieproperties.com', 'https://outside.run.app', 'null', 'https://unrelated.example']) {
      for (const method of ['GET', 'OPTIONS', 'POST']) {
        const rejected = await vault('', {
          ...credentials,
          Origin: rejectedOrigin,
          'X-Attaie-Desktop': '1',
          'X-CSRF-Token': credentials === admin ? 'admin-csrf' : 'staff-csrf',
          ...(method === 'OPTIONS' ? { 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'x-attaie-vault-session, x-attaie-desktop' } : {}),
        }, method);
        await read(rejected, 403);
        assert.equal(rejected.headers.get('access-control-allow-origin'), null);
        assert.equal(rejected.headers.get('access-control-allow-credentials'), null);
      }
    }
  }
  for (const allowedOrigin of [origin, 'https://localhost', 'capacitor://localhost']) {
    const response = await vault('', { ...staff, Origin: allowedOrigin, 'Access-Control-Request-Method': 'GET' }, 'OPTIONS');
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), allowedOrigin);
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
    await read(await vault('', { ...staff, Origin: allowedOrigin }), 200);
  }
  for (const session of ['staffexpired', 'staffrevoked', 'staffinactive', 'customer']) {
    await read(await vault('', { ...staff, Cookie: `attaie_staff_session=${session}` }), 401);
  }
  const folderData = { action: 'create_folder', name: 'Test folder', uploader_name: 'Spoof' };
  await read(await json('POST', staff, folderData), 403);
  await read(await json('POST', admin, folderData), 403);
  await read(await json('POST', staffWrite, { ...folderData, parent_id: 999999 }), 404);
  const mixed = { ...staffWrite, Cookie: `${staff.Cookie}; ${admin.Cookie}` };
  const { folder } = await read(await json('POST', mixed, folderData), 201);
  assert.equal(folder.created_by_name, 'Verified Staff');
  const { folder: nested } = await read(await json('POST', adminWrite, { ...folderData, name: 'Nested', parent_id: folder.id }), 201);
  const form = new FormData();
  form.append('file', new Blob(['Vault document']), 'decision.txt');
  form.append('folder_id', String(nested.id));
  form.append('uploader_name', 'Spoof');
  form.append('uploader_role', 'ceo');
  const { file } = await read(await vault('', staffWrite, 'POST', form), 201);
  assert.equal(file.uploader_name, 'Verified Staff');
  assert.equal(file.uploader_role, 'sales_agent');
  assert.equal(file.file_url, `/api/vault.php?download_id=${file.id}`);
  assert.equal(fs.readdirSync(store).length, 1);
  const listing = await read(await vault(`?folder_id=${nested.id}`, admin), 200);
  assert.equal(listing.files[0].id, file.id);
  assert.deepEqual(listing.breadcrumbs.map(item => item.name), ['Test folder', 'Nested']);
  const fileQuery = `?download_id=${file.id}`;
  await read(await vault(fileQuery), 401);
  const download = await vault(fileQuery, admin);
  assert.equal(download.status, 200);
  assert.match(download.headers.get('content-disposition'), /^attachment/);
  assert.equal(await download.text(), 'Vault document');
  assert.equal((await fetch(`${origin}/uploads/vault/${fs.readdirSync(store)[0]}`)).status, 404);
  await read(await vault(`${fileQuery}&preview=1`, admin), 415);
  fixture('seed-edge-cases');
  await read(await vault('?folder_id=800', admin), 409);
  await read(await json('DELETE', adminWrite, { type: 'folder', id: 800 }), 403);
  await read(await json('DELETE', ceoWrite, { type: 'folder', id: 800 }), 409);
  await read(await vault('?download_id=800', admin), 404);
  const legacyName = 'vault_abc.123.pdf';
  const pdf = '%PDF-1.4\n%%EOF';
  fs.writeFileSync(path.join(store, legacyName), pdf);
  const preview = await vault('?download_id=800&preview=1', staff);
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get('content-type'), 'application/pdf');
  assert.match(preview.headers.get('content-security-policy'), /sandbox/);
  assert.equal(await preview.text(), pdf);
  await read(await json('DELETE', adminWrite, { id: 800, role: 'ceo' }), 403);
  await read(await json('DELETE', ceoWrite, { id: 800 }), 200);

  fixture('fail-writes');
  const rejectedUpload = await read(await json('POST', staffWrite, {
    action: 'upload_base64', original_name: 'retry.txt', content_base64: Buffer.from('Keep original').toString('base64'),
  }), 503);
  assert.equal(rejectedUpload.error, 'The vault could not complete this request');
  assert.equal(fs.readdirSync(store).length, 1);
  await read(await json('DELETE', staffWrite, { type: 'folder', id: folder.id }), 403);
  await read(await json('DELETE', ceoWrite, { type: 'folder', id: folder.id }), 503);
  assert.equal(fs.readdirSync(store).length, 1);
  assert.equal(await (await vault(fileQuery, staff)).text(), 'Vault document');
  fixture('resume-writes');

  await read(await json('POST', adminWrite, {
    action: 'upload_base64', original_name: 'unsafe.html', content_base64: Buffer.from('<html>unsafe</html>').toString('base64'),
  }), 415);
  // Multipart files above the former 20 MiB ceiling now reach private storage.
  const large = new FormData();
  large.append('file', new Blob([new Uint8Array(20 * 1024 * 1024 + 1)]), 'large.bin');
  const { file: largeFile } = await read(await vault('', adminWrite, 'POST', large), 201);
  assert.equal(largeFile.file_size, 20 * 1024 * 1024 + 1);
  await read(await json('DELETE', ceoWrite, { id: largeFile.id }), 200);
  // The legacy JSON path stays bounded instead of allocating a 500 MiB decode.
  await read(await json('POST', adminWrite, {
    action: 'upload_base64', original_name: 'too-large.bin', content_base64: Buffer.alloc(20 * 1024 * 1024 + 1).toString('base64'),
  }), 413);
  await read(await json('DELETE', staff, { type: 'folder', id: folder.id }), 403);
  await read(await json('DELETE', staffWrite, { type: 'folder', id: folder.id, role: 'ceo' }), 403);
  await read(await json('DELETE', adminWrite, { type: 'folder', id: folder.id }), 403);
  await read(await json('DELETE', ceoWrite, { type: 'folder', id: folder.id }), 200);
  assert.deepEqual(fs.readdirSync(store), []);
  await read(await vault(fileQuery, admin), 404);
  await read(await vault(`?folder_id=${nested.id}`, admin), 404);
  await read(await json('DELETE', ceoWrite, { type: 'folder', id: folder.id }), 404);
  console.log('Vault HTTP/MySQL workflow passed');
} catch (error) {
  console.error(logs);
  throw error;
} finally {
  if (server && server.exitCode === null) {
    const stopped = new Promise(resolve => server.once('exit', resolve));
    server.kill();
    await stopped;
  }
  try { if (setup) fixture('drop'); }
  finally { fs.rmSync(temp, { recursive: true, force: true }); }
}
