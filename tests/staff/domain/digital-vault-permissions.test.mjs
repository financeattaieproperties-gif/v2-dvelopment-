import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

function loadTs(file) {
  const localRequire = createRequire(file);
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(localRequire, module, module.exports);
  return module.exports;
}

test('DigitalVault allows only CEO to delete folders and files', () => {
  const vault = loadTs(path.resolve('shared/DigitalVault.tsx'));
  assert.equal(typeof vault.canDeleteVaultItems, 'function');
  assert.equal(vault.canDeleteVaultItems('ceo'), true);

  for (const role of ['manager', 'sales_leader', 'sales', 'callcenter', 'architect', 'graphic_designer', 'visual_designer_3d', 'finance_manager', 'marketing_manager', 'videographer', 'editor', 'admin', '', undefined, null]) {
    assert.equal(vault.canDeleteVaultItems(role), false, `expected ${String(role)} not to delete vault items`);
  }

  const source = fs.readFileSync(path.resolve('shared/DigitalVault.tsx'), 'utf8');
  assert.match(source, /canDelete\s*=\s*false/);
  assert.match(source, /if\s*\(\s*!canDelete\s*\)/);
  assert.match(source, /canDelete\s*&&\s*\([\s\S]*title="Delete folder"/);
  assert.match(source, /canDelete\s*&&\s*\([\s\S]*title="Delete file"/);

  const staffMain = fs.readFileSync(path.resolve('apps/staff/src/main.tsx'), 'utf8');
  assert.match(staffMain, /canDelete=\{canDeleteVaultItems\(activeRole\)\}/);
  assert.equal(vault.MAX_VAULT_FILE_BYTES, 500 * 1024 * 1024);
  assert.match(source, /Files can be up to 500 MB\./);
});
