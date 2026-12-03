import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {auditManualStagingOutput, requiredPublicFiles, requiredPrivateFiles} from '../../scripts/manual-staging-contract.mjs';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'attaie-manual-package-test-'));
  const write = (name, value = 'fixture') => { const file = path.join(root, name); fs.mkdirSync(path.dirname(file), {recursive:true}); fs.writeFileSync(file, value); };
  for (const file of requiredPublicFiles) write('dist/' + file);
  for (const file of requiredPrivateFiles) write('private/' + file);
  write('dist/customer-api/paths.php', fs.readFileSync('public/customer-api/paths.example.php', 'utf8'));
  write('dist/staff-api/paths.php', fs.readFileSync('public/staff-api/paths.example.php', 'utf8'));
  write('dist/api/db.php', "<?php require '/home/CPANEL_USER/attaie-v2-private/website-db.php';");
  write('dist/.htaccess', fs.readFileSync('public/.htaccess', 'utf8'));
  write('database/upgrade/website/2026-11-13-inquiry-receipts.sql');
  return {root, write, close() { fs.rmSync(root, {recursive:true, force:true}); }};
}

test('current templates resolve to the generated private layout', () => {
  const f = fixture();
  try { assert.doesNotThrow(() => auditManualStagingOutput(f.root)); } finally { f.close(); }
});

test('each required listing/inquiry dependency is mandatory', () => {
  const f = fixture();
  try {
    for (const name of ['api/get-properties.php','api/get-project-units.php','api/submit-lead.php','api/inquiry-service.php','api/bootstrap.php','api/admin/leads.php']) {
      const file = path.join(f.root, 'dist', name), value = fs.readFileSync(file);
      fs.unlinkSync(file); assert.throws(() => auditManualStagingOutput(f.root), /Missing public file/); fs.writeFileSync(file, value);
    }
  } finally { f.close(); }
});

test('rejects mismatched customer pointers before creating upload archives', () => {
  const f = fixture();
  try {
    f.write('dist/customer-api/paths.php', "<?php return ['app_directory'=>'/home/CPANEL_USER/attaie-v2-private/customer-service','config_file'=>'/home/CPANEL_USER/attaie-v2-private/customer-config.php'];");
    assert.throws(() => auditManualStagingOutput(f.root), /Customer private paths/);
  } finally { f.close(); }
});

test('existing-site inquiry migration must stay outside document root', () => {
  const f = fixture();
  try {
    f.write('dist/api/upgrade.sql');
    assert.throws(() => auditManualStagingOutput(f.root), /Private or setup material/);
    fs.unlinkSync(path.join(f.root, 'dist/api/upgrade.sql'));
    fs.unlinkSync(path.join(f.root, 'database/upgrade/website/2026-11-13-inquiry-receipts.sql'));
    assert.throws(() => auditManualStagingOutput(f.root), /inquiry upgrade/);
  } finally { f.close(); }
});

test('rejects missing API bypass and incorrect website private pointer', () => {
  const f = fixture();
  try {
    f.write('dist/.htaccess', 'RewriteEngine On\nRewriteRule ^ /index.html [L]\n');
    assert.throws(() => auditManualStagingOutput(f.root), /API routing/);
    f.write('dist/.htaccess', fs.readFileSync('public/.htaccess', 'utf8'));
    f.write('dist/api/db.php', "<?php require '/home/CPANEL_USER/public_html/website-db.php';");
    assert.throws(() => auditManualStagingOutput(f.root), /Website private path/);
  } finally { f.close(); }
});


test('task and Vault runtime helpers are required in manual upload files', () => {
  const f=fixture();
  try {
    for(const relative of ['dist/api/vault.php','dist/api/vault-policy.php','private/app/src/TaskExchange.php','private/app/src/InventoryRules.php','private/app/src/DirectSubmission.php','private/app/src/ProjectDeletion.php']) {
      const file=path.join(f.root,relative),value=fs.readFileSync(file);
      fs.unlinkSync(file);assert.throws(()=>auditManualStagingOutput(f.root),/Missing (public|private) file/);fs.writeFileSync(file,value);
    }
    const packager=fs.readFileSync('scripts/package-dashboard-completion.mjs','utf8');
    const migration='120-task-exchange-duplex.sql';
    assert.ok(packager.match(/const freshInternal = \[([^\]]+)\]/)[1].includes(migration));
    assert.ok(packager.includes("'110-ceo-manager-branch-model.sql','120-task-exchange-duplex.sql'])copy"));
  } finally { f.close(); }
});
