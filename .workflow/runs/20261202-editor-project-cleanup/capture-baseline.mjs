import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd();
const previous='deployment/baselines/2026-12-02-review-fixes-r2';
const relative='deployment/baselines/2026-12-02-editor-project-cleanup';
const baseline=path.join(root,relative);
if(fs.existsSync(baseline))throw new Error('Refusing to overwrite a dated baseline');
const manifest=JSON.parse(fs.readFileSync(path.join(root,previous,'manifest.json'),'utf8'));
const packager=fs.readFileSync('scripts/package-dashboard-completion.mjs','utf8');
const fresh=packager.match(/const freshInternal = \[([^\]]+)\]/)[1].split(',').map(x=>x.trim().slice(1,-1));
manifest.freshDatabases.find(x=>x.database==='internal-crm').sources=fresh.map(x=>'staff-service/database/'+x);
if(!manifest.upgradeOrder['internal-crm'].some(x=>x.startsWith('120-')))manifest.upgradeOrder['internal-crm'].push('120-task-exchange-duplex.sql (apply once after preflight; partial installs need missing-only repair)');
const additions=['staff-service/database/120-task-exchange-duplex.sql','staff-service/src/App.php','staff-service/src/Completion.php','staff-service/src/CompletionRules.php','staff-service/src/TaskExchange.php','staff-service/src/InventoryRules.php','public/api/vault.php','public/api/vault-policy.php','package-lock.json','docs/api/staff-task-exchange.md','staff-service/src/DirectSubmission.php','apps/staff/src/staffConfig.ts','apps/staff/src/runtimeDataCleanup.ts','admin-panel/src/api.ts','admin-panel/src/visualConfigApi.ts','docs/api/editor-direct-submission.md'];
const sources=[...new Set([...manifest.files.filter(x=>x.source).map(x=>x.source),...additions])];
const entries=[];
const normalize=text=>text.replace(/\r\n/g,'\n');
const digest=text=>crypto.createHash('sha256').update(normalize(text)).digest('hex');
const capture=(snapshot,source,text)=>{const target=path.join(baseline,snapshot);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,text);entries.push({...source&&{source},snapshot,sha256:digest(text),normalizedBytes:Buffer.byteLength(normalize(text))});};
for(const source of sources){if(/(?:^|\/)(?:\.env(?:\.local)?|db\.php|paths\.php|config\.php)$/.test(source))throw new Error('Private source refused: '+source);capture('files/'+source,source,fs.readFileSync(source,'utf8'));}
const inventory=[];
for(const database of manifest.freshDatabases){let sql='-- V2 application schema. Verify the separate database before import. NEW EMPTY database only.\n';for(const source of database.sources)sql+='\n-- SOURCE '+path.basename(source)+'\n'+fs.readFileSync(source,'utf8')+'\n';if(database.database==='website')sql+="\nUPDATE seo_settings SET canonical_base_url='https://attaieproperties.com',robots_index=0 WHERE id=1;\n";const snapshot='database/fresh/'+database.file;capture(snapshot,null,sql);const clean=sql.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*--.*$/gm,'');const tables=[...new Set([...clean.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?([A-Za-z_][A-Za-z0-9_]*)`?/gi)].map(x=>x[1]))].sort();inventory.push({database:database.database,freshFile:snapshot,tableCount:tables.length,tables,notes:'Declared fresh SQL tables only; not installed or hosted schema evidence.'});}
capture('schema-inventory.json',null,JSON.stringify(inventory,null,2)+'\n');
manifest.targetOrigin='https://attaieproperties.com';manifest.files=entries;manifest.capturedOn='2026-12-02';manifest.baselineCommit='089c78707d084bad02e7ab9acf1aa03f384bd29b';manifest.previousBaseline=previous;manifest.sourceState='HEAD plus local review fixes and preexisting working changes; exact candidate hashes in .workflow/runs/20261202-editor-project-cleanup/candidate-manifest.json; no hosted state or credentials captured.';
manifest.packagingChanges=['Owner confirmed current deployed target https://attaieproperties.com; no upload or hosted deletion performed.','Require DirectSubmission.php; Editor finished posts use existing Website Admin review queue without additional schema.','Disable runtime preview fixtures and fake PHP authentication; preserve real offline work with synthetic outbox quarantine.','Preserve migration120 fresh/upgrade composition; do not reapply it when installed. Recheck task authorization before cached retries and for inactive/transferred branches.','Require task exchange/inventory helper and Vault policy runtime sources.','CEO-only Vault delete;500MiB streaming multipart and20MiB bounded base64.','Capture existing Playwright dependency change in package.json/package-lock.json.'];
fs.writeFileSync(path.join(baseline,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(baseline,'README.md'),'# V2 Editor and clean-runtime deployment baseline\n\nCaptured 2026-12-02 from HEAD 089c787 plus local fixes. Previous dated snapshots remain unchanged. Includes additive task exchange/duplex migration120, Vault policies/limits and matching runtime PHP. No real configuration, business data or hosted database was read.\n\nRead docs/deployment/compatibility.md for missing-only upgrade, backup and rollback instructions. Fresh schemas require separate NEW EMPTY V2 databases.\n');
fs.writeFileSync('deployment/CURRENT-BASELINE.json',JSON.stringify({directory:relative,guide:'docs/deployment/compatibility.md'},null,2)+'\n');
console.log('Captured '+entries.length+' safe inputs; preserved '+previous);
