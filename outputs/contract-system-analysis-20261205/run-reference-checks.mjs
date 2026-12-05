import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const base = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const source = path.join(base, 'reference/Attaie-properties-contract-system-main');
const target = path.join(base, 'isolated-checks');
const files = ['src/types.ts', 'src/services/api.ts', 'src/services/api.test.ts',
  'src/utils/projectInventory.ts', 'src/utils/projectInventory.test.ts', 'src/utils/jalaliDate.ts'];
const results = { method: 'Existing workspace TypeScript transpiler; isolated ESM copies; original test assertions retained. No backend, browser or network.', files, checks: [] };
for (const name of files) {
  const output = ts.transpileModule(fs.readFileSync(path.join(source, name), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }, fileName: name,
  }).outputText.replace(/(from\s+['"])(\.{1,2}\/[^'"]+)(['"])/g,
    (_, start, specifier, end) => `${start}${specifier.replace(/\.tsx?$/, '')}.mjs${end}`);
  const destination = path.join(target, name.replace(/\.ts$/, '.mjs'));
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, output);
}
const test = spawnSync(process.execPath, ['--test', path.join(target, 'src/services/api.test.mjs'),
  path.join(target, 'src/utils/projectInventory.test.mjs')], { encoding: 'utf8' });
fs.writeFileSync(path.join(base, 'reference-tests.txt'), test.stdout + test.stderr);
results.checks.push({ name: 'Six supplied unit tests', exitCode: test.status, output: test.stdout + test.stderr });
const dates = await import(pathToFileURL(path.join(target, 'src/utils/jalaliDate.mjs')));
const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
  year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC',
});
let compared = 0;
const mismatches = [];
for (let stamp = Date.UTC(1960, 0, 1, 12); stamp < Date.UTC(2061, 0, 1, 12); stamp += 17 * 86400000) {
  const date = new Date(stamp);
  const expectedParts = Object.fromEntries(formatter.formatToParts(date).map(p => [p.type, p.value]));
  const actual = dates.gregorianToJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  const expected = ['year', 'month', 'day'].map(k => Number(expectedParts[k]));
  compared++;
  if (actual.join('-') !== expected.join('-')) mismatches.push({ date: date.toISOString().slice(0, 10), actual, expected });
}
results.checks.push({ name: 'Sampled Gregorian/Jalali comparison against Node Intl Persian calendar', compared, mismatches });
assert.equal(mismatches.length, 0);
const dependencies = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8')).dependencies;
results.missingWorkspaceDependencies = Object.keys(dependencies).filter(name => !fs.existsSync(path.join(process.cwd(), 'node_modules', name)));
results.runtimeBuild = 'Not run: archive dependencies not installed; workspace versions differ. No dependency installation performed.';
fs.writeFileSync(path.join(base, 'verification-results.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify({ suppliedTestsExit: test.status, dateComparisons: compared, mismatches: mismatches.length,
  missingWorkspaceDependencies: results.missingWorkspaceDependencies }, null, 2));
if (test.status !== 0) process.exitCode = 1;
