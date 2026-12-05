import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

const previous = 'deployment/baselines/2026-12-02-project-controls';
const directory = 'deployment/baselines/2026-12-05-project-batch-schema';
if (fs.existsSync(directory)) throw new Error('Refusing to overwrite a dated baseline.');
const manifest = JSON.parse(fs.readFileSync(`${previous}/manifest.json`, 'utf8'));
const additions = [
  'public/api/bootstrap.php', 'public/api/schema-updates.php', 'public/api/project-batch.php',
  'public/api/admin/projects.php', 'public/api/admin/submissions.php', 'public/api/submission-photo.php',
  'shared/schema/SchemaManager.php', 'shared/schema/bootstrap.php', 'shared/schema/catalog.json',
  'scripts/generate-schema-catalog.php', 'admin-panel/src/pages/ProjectForm.tsx',
  'admin-panel/src/components/ProjectBatchUnits.tsx', 'admin-panel/src/components/projectBatch.ts',
  'admin-panel/src/components/ImageUpload.tsx', 'admin-panel/src/components/ApartmentGalleryReorder.tsx',
  'docs/deployment/automatic-schema-updates.md', 'docs/api/project-batch.md',
];
const sources = [...new Set([...manifest.files.filter(entry => entry.source).map(entry => entry.source), ...additions])];
const files = [];
const normalized = text => text.replace(/\r\n/g, '\n');
const capture = (snapshot, source, content) => {
  const file = path.join(directory, snapshot);
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file, content);
  files.push({...(source ? {source} : {}), snapshot,
    sha256:crypto.createHash('sha256').update(normalized(content)).digest('hex'),
    normalizedBytes:Buffer.byteLength(normalized(content))});
};
for (const source of sources) {
  if (/(?:^|\/)(?:\.env(?:\.local)?|db\.php|paths\.php|config\.php)$/.test(source)) throw new Error(`Private source refused: ${source}`);
  capture(`files/${source}`, source, fs.readFileSync(source, 'utf8'));
}
// Fresh SQL composition did not change. Preserve the prior reviewed reference
// exactly; the new runtime catalog is captured separately as a private input.
for (const entry of manifest.files.filter(entry => !entry.source)) capture(entry.snapshot, null, fs.readFileSync(`${previous}/${entry.snapshot}`, 'utf8'));
manifest.files = files;
manifest.capturedOn = '2026-12-05';
manifest.baselineCommit = execFileSync('git', ['rev-parse','HEAD'], {encoding:'utf8'}).trim();
manifest.previousBaseline = previous;
manifest.sourceState = 'HEAD plus local batch-project and automatic-schema source; candidate hashes and developer/independent QA evidence in .workflow/runs/20261204-project-batch. Unrelated Android changes excluded. No hosted state or credentials captured.';
manifest.packagingChanges = [
  'Optional units array extends project POST/PUT; legacy payloads retained; project/units write atomically. No batch SQL migration.',
  'Explicit disabled-by-default schema opt-in binds exact V2 database name and role; existing private configuration preserved.',
  'Shared reviewed additive catalog, locks and checksummed database ledger replace website silent DDL/filesystem markers.',
  'Matching schema integrations for website, submissions, staff and customer; manager/catalog/bootstrap packaged privately.',
  'Fresh SQL and historical migration order unchanged; incompatible definitions and business backfills still require reviewed manual migration.',
];
fs.writeFileSync(`${directory}/manifest.json`, JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(`${directory}/README.md`, '# Project batch and automatic schema baseline\n\nCaptured 2026-12-05 from the local candidate. Previous dated snapshots are preserved. No private credentials or hosted state were read.\n\nBatch entry needs no SQL change. Automatic schema startup is optional and requires exact V2 database binding in private configuration. See docs/deployment/automatic-schema-updates.md and docs/deployment/compatibility.md. Fresh SQL snapshots are unchanged from the previous reference.\n');
fs.writeFileSync('deployment/CURRENT-BASELINE.json', JSON.stringify({directory,guide:'docs/deployment/compatibility.md'},null,2)+'\n');
console.log(`Captured ${files.length} safe inputs; preserved ${previous}.`);
