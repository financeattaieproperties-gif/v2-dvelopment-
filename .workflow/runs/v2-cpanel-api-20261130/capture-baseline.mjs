// One-time safe snapshot of reviewed deployment inputs, never private installed configuration.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const release = path.resolve(process.argv[2]);
if (path.dirname(release) !== path.join(root,'releases')) throw new Error('Expected local manual release');
const previous = 'deployment/baselines/2026-11-30';
const relative = 'deployment/baselines/2026-11-30-api-recovery';
const baseline = path.join(root, relative);
if (fs.existsSync(baseline)) throw new Error('Preserve existing baseline; refusing overwrite');
const manifest = JSON.parse(fs.readFileSync(path.join(root,previous,'manifest.json'),'utf8'));
const extra = ['scripts/manual-staging-contract.mjs','deployment/v2/website-listing-preflight.sql',
  'docs/deployment/v2-listing-api-recovery.md','docs/deployment/compatibility.md'];
const sources = [...new Set([...manifest.files.filter(item => item.source).map(item => item.source), ...extra])];
const digest = text => crypto.createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
const entries = [];
function capture(snapshot, source, text) {
  const target = path.join(baseline,snapshot); fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,text);
  entries.push({...source && {source},snapshot,sha256:digest(text),normalizedBytes:Buffer.byteLength(text.replace(/\r\n/g,'\n'))});
}
for (const source of sources) {
  if (/(?:^|\/)(?:\.env|db\.php|paths\.php|config\.php)$/.test(source)) throw new Error('Private source refused');
  capture('files/'+source,source,fs.readFileSync(path.join(root,source),'utf8'));
}
const inventory = [];
for (const database of manifest.freshDatabases) {
  const text = fs.readFileSync(path.join(release,'database/fresh',database.file),'utf8');
  const snapshot = 'database/fresh/'+database.file; capture(snapshot,null,text);
  const sql = text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*--.*$/gm,'');
  const tables = [...new Set([...sql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?([A-Za-z_][A-Za-z0-9_]*)`?/gi)].map(match => match[1]))].sort();
  inventory.push({database:database.database,freshFile:snapshot,tableCount:tables.length,tables,
    notes:'Declarations in fresh SQL only, excluding comments. Installed schema and conditional SQL require separate verification.'});
}
capture('schema-inventory.json',null,JSON.stringify(inventory,null,2)+'\n');
manifest.files = entries;
manifest.capturedOn = '2026-11-30';
manifest.previousBaseline = previous;
manifest.sourceState = 'HEAD plus intentional local V2 API packaging fixes; no commit, hosting backup, credentials or hosted data captured.';
manifest.knownAlignmentIssues = [];
manifest.resolvedAlignmentIssues = ['Customer pointers now match packaged private/customer and customer/config.php; account placeholder replacement is still manual.'];
manifest.packagingChanges = [
  'Require website listing/inquiry/Admin helpers before archive creation.',
  'Add existing apply-once website receipt upgrade and read-only schema preflight outside web root.',
  'Fresh SQL unchanged; no runtime table/data changes. Inventory regenerated excluding comments.'
];
manifest.upgradeOrder.website = ['2026-11-13-inquiry-receipts.sql (only if entirely absent, after preflight; partial installs need reviewed missing changes)','102-website-submission-map.sql (if missing)'];
fs.writeFileSync(path.join(baseline,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(baseline,'README.md'),`# V2 API recovery deployment baseline\n\nCaptured 2026-11-30 America/Los_Angeles from commit ${manifest.baselineCommit} plus local packaging fixes. Previous baseline ${previous} is unchanged.\n\nCustomer paths now align with private/customer. Website API dependencies and existing receipt upgrade are required in the package. Fresh SQL is unchanged; the inventory excludes comment-only matches. No private configuration, records, hosted schema, or cPanel root was accessed.\n\nRead docs/deployment/compatibility.md and docs/deployment/v2-listing-api-recovery.md. Existing databases require preflight and missing-only upgrades, never fresh imports.\n`);
fs.writeFileSync(path.join(root,'deployment/CURRENT-BASELINE.json'),JSON.stringify({directory:relative,guide:'docs/deployment/compatibility.md'},null,2)+'\n');
console.log(`Captured ${entries.length} safe files in ${relative}; preserved ${previous}.`);
