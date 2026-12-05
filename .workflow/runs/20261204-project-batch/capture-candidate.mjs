import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const run = '.workflow/runs/20261204-project-batch';
const pointer = JSON.parse(fs.readFileSync('deployment/CURRENT-BASELINE.json', 'utf8'));
const baseline = JSON.parse(fs.readFileSync(`${pointer.directory}/manifest.json`, 'utf8'));
const walk = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => entry.isDirectory()
  ? walk(path.join(dir,entry.name)) : [path.join(dir,entry.name).replaceAll('\\','/')]);
const sources = [...new Set([
  ...baseline.files.filter(entry => entry.source).map(entry => entry.source),
  ...walk('tests/schema'),
  ...walk('tests/admin').filter(file => path.basename(file).startsWith('project-batch')),
  'tests/website/project-batch-http.mjs', 'tests/website/project-batch-fixture.php',
  'tests/deployment/manual-staging-contract.test.mjs', 'tests/staff/domain/deployment-locator.test.mjs',
  'staff-service/tests/lead-property-migration.php', 'docs/deployment/compatibility.md',
])].sort();
const hash = text => crypto.createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
const files = sources.map(file => ({file,sha256:hash(fs.readFileSync(file,'utf8'))}));
const sha256 = hash(JSON.stringify(files));
fs.writeFileSync(`${run}/candidate-manifest.json`, JSON.stringify({
  format:1, checksum:'SHA-256 of JSON.stringify(files); individual UTF-8 files normalize CRLF to LF',
  sha256, baseline:pointer.directory, files,
  scope:'Batch properties and automatic-schema source plus baseline dependencies/tests; excludes unrelated Android and admin entrypoint edits; not hosted state.',
},null,2)+'\n');
console.log(`${files.length} candidate inputs; SHA256 ${sha256}`);
