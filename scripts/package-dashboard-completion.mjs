/** Fresh, manual V2 delivery. Never reads local credentials or existing build outputs. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { staffReactResolve } from './staff-react-resolve.mjs';
import { VitePWA } from 'vite-plugin-pwa';
import {auditManualStagingOutput, auditSchemaRuntimeSources, requiredPublicFiles, schemaRuntimeFiles} from './manual-staging-contract.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv.includes('--staging') && process.argv.includes('--production')) throw new Error('Choose one target: --staging or --production.');
const isProduction = process.argv.includes('--production');
const targetOrigin = isProduction ? 'https://attaieproperties.com' : 'https://website.attaieproperties.com';
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const posArgs = process.argv.slice(2).filter(a => !a.startsWith('--'));
const output = path.resolve(posArgs[0] || path.join(root, 'releases', `manual-${isProduction ? 'production' : 'staging'}-dashboard-completion-${stamp}`));
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const walk = directory => fs.readdirSync(directory, {withFileTypes:true}).flatMap(entry => entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
const freshInternal = ['001-core.sql','010-callcenter.sql','020-inventory.sql','030-sales-crm.sql','040-hr-finance.sql','050-marketing-production.sql','060-engineering.sql','090-role-migration.sql','095-retire-finance-assistant.sql','100-dashboard-completion.sql','103-customer-property-leads.sql','110-ceo-manager-branch-model.sql','120-task-exchange-duplex.sql'];
function sourceAudit() {
  console.log(`Target: ${targetOrigin}`);
  auditSchemaRuntimeSources(root);
  const catalog = JSON.parse(read('deployment/v2/project-showcase.json'));
  if (catalog.projects.length || catalog.units.length) throw new Error('New packages require empty project/unit catalogs.');
  for (const file of freshInternal) if (!fs.existsSync(path.join(root,'staff-service/database',file))) throw new Error(`Missing SQL: ${file}`);
  for (const file of ['App.php','Completion.php','CompletionRules.php','Domain.php','FirebaseAuth.php','LeadPropertyClaims.php','CustomerReview.php','TaskExchange.php','InventoryRules.php','DirectSubmission.php','ProjectDeletion.php']) if (!fs.existsSync(path.join(root,'staff-service/src',file))) throw new Error(`Missing service source: ${file}`);
  for (const file of ['customer-service/database/001-customer.sql','customer-service/src/Bootstrap.php','public/customer-api/index.php','apps/customer/index.html']) if (!fs.existsSync(path.join(root,file))) throw new Error(`Missing customer source: ${file}`);
  for (const file of ['public/api/schema-updates.php','docs/deployment/automatic-schema-updates.md']) if (!fs.existsSync(path.join(root,file))) throw new Error(`Missing automatic schema dependency: ${file}`);
  if (/CREATE TABLE\s+(?:core_|inv_|hr_|fin_|cc_|sub_)/i.test(read('public/api/schema.sql'))) throw new Error('Website schema contains another database module.');
  console.log('Source packaging audit passed: empty catalog, complete PHP source, separate SQL inputs, private schema runtime.');
}
sourceAudit();
if (process.argv.includes('--audit-source')) process.exit(0);
if (path.dirname(output) !== path.join(root,'releases') || !/^manual-(?:staging|production)-dashboard-completion-/.test(path.basename(output)) || fs.existsSync(output)) throw new Error('Use a NEW manual-(staging|production)-dashboard-completion-* folder directly under releases/.');
const dist = path.join(output,'dist');
const write = (relative,content) => {const target=path.join(output,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,content);};
const copy = (source,relative) => {const target=path.join(output,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,source),target);};
const run = (command,args) => {const result=spawnSync(command,args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});if(result.stdout)process.stdout.write(result.stdout);if(result.status!==0)throw new Error(result.stderr||`Command failed: ${command}`);};

// Type checks precede all output. A failure leaves no misleading upload folder.
for (const config of ['tsconfig.json','admin-panel/tsconfig.json','apps/staff/tsconfig.json','apps/customer/tsconfig.json']) run(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','-p',config]);
fs.mkdirSync(dist,{recursive:true});
process.env.VITE_API_URL='/api';
process.env.VITE_SITE_URL=targetOrigin;
const firebasePublic=JSON.parse(read('firebase-applet-config.json'));
process.env.VITE_STAFF_FIREBASE_API_KEY ||= firebasePublic.apiKey || '';
const firebaseConfigured=Boolean(process.env.VITE_STAFF_FIREBASE_API_KEY);
if (!firebaseConfigured) throw new Error('Firebase public web API key is required before packaging.');
const common={configFile:false,envDir:false,publicDir:false,logLevel:'warn',build:{emptyOutDir:false}};
// Do not load repository vite.config.ts: it explicitly loads private .env.local.
await build({...common,root,plugins:[react(),tailwindcss()],resolve:{alias:{'@':path.join(root,'src')}},define:{'process.env.GOOGLE_MAPS_PLATFORM_KEY':JSON.stringify(process.env.VITE_GOOGLE_MAPS_API_KEY||'')},build:{...common.build,outDir:dist}});
const websiteHtml=path.join(dist,'index.html');
if (isProduction) {
  fs.writeFileSync(websiteHtml,fs.readFileSync(websiteHtml,'utf8').replaceAll('https://www.attaieproperties.com',targetOrigin));
} else {
  fs.writeFileSync(websiteHtml,fs.readFileSync(websiteHtml,'utf8').replace(/(<meta name="robots" content=")[^"]+/, '$1noindex, nofollow, noarchive').replaceAll('https://www.attaieproperties.com',targetOrigin));
}
await build({...common,root:path.join(root,'admin-panel'),plugins:[react()],base:'/admin/',resolve:{alias:{react:path.join(root,'admin-panel/node_modules/react'),'react-dom':path.join(root,'admin-panel/node_modules/react-dom')},dedupe:['react','react-dom']},build:{...common.build,outDir:path.join(dist,'admin')}});
const adminHtml=path.join(dist,'admin/index.html');
fs.writeFileSync(adminHtml,fs.readFileSync(adminHtml,'utf8').replace('<head>','<head>\n<meta name="robots" content="noindex, nofollow, noarchive">'));
copy('deployment/staff/dashboard.htaccess','dist/admin/.htaccess');
await build({...common,root:path.join(root,'apps/customer'),plugins:[react()],base:'/customer/',build:{...common.build,outDir:path.join(dist,'customer')}});
for (const role of ['dashboard','management','callcenter','ceo','sales-leader','sales','finance','marketing','engineering']) {
  const directory=path.join(dist,role);
  const salesPwa = role === 'sales';
  const plugins = [react()];
  if (salesPwa) plugins.push(VitePWA({
    registerType: 'autoUpdate', injectRegister: false,
    includeAssets: ['sw-notifications.js', 'pwa-192x192.png', 'pwa-512x512.png'],
    manifest: { name: 'Attaie Sales CRM', short_name: 'Attaie Sales', scope: '/sales/', start_url: '/sales/leads', display: 'standalone', theme_color: '#298FCE', background_color: '#F6F8FA', icons: [{src:'pwa-192x192.png',sizes:'192x192',type:'image/png'},{src:'pwa-512x512.png',sizes:'512x512',type:'image/png'}] },
    workbox: {
      globPatterns: ['**/*.{js,css,html,png,svg,ttf,woff,woff2,webmanifest}'],
      navigateFallback: '/sales/index.html', navigateFallbackDenylist: [/^\/staff-api\//, /^\/api\//, /^\/customer-api\//],
      cleanupOutdatedCaches: true, clientsClaim: true, skipWaiting: true, importScripts: ['sw-notifications.js'],
      runtimeCaching: [],
      manifestTransforms: [async entries => ({ manifest: entries.map(entry => ({ ...entry, url: entry.url.replace(/(?:^|\/)sales\/index\.html$/, 'index.html') })) })],
    },
  }));
  await build({...common,root:path.join(root,'apps/staff'),publicDir:salesPwa ? path.join(root,'apps/staff/pwa-assets') : false,resolve:staffReactResolve,plugins,base:`/${role}/`,define:{__STAFF_ROLE__:JSON.stringify(role),__STAFF_PREVIEW_ALLOWED__:'false'},build:{...common.build,outDir:directory,rollupOptions:{input:path.join(root,`apps/staff/${role}/index.html`)}}});
  fs.renameSync(path.join(directory,role,'index.html'),path.join(directory,'index.html'));
  fs.rmdirSync(path.join(directory,role));
  copy('deployment/staff/dashboard.htaccess',`dist/${role}/.htaccess`);
  const html=fs.readFileSync(path.join(directory,'index.html'),'utf8');
  if(!html.includes('noindex')||!html.includes(`/${role}/assets/`))throw new Error(`Incorrect ${role} base or missing noindex.`);
}
// Explicit shared assets only. Never copy all assets/aistudio (contains old notes).
fs.cpSync(path.join(root,'public/fonts'),path.join(dist,'fonts'),{recursive:true,filter:file=>fs.statSync(file).isDirectory()||/\.(?:ttf|woff2?)$/i.test(file)});
copy('public/logo.png','dist/logo.png');
copy('public/login-logo.png','dist/login-logo.png');
for (const name of ['inter', 'manrope', 'vazirmatn']) copy(`packages/customer-design-system/assets/${name}-OFL.txt`, `dist/fonts/licenses/${name}-OFL.txt`);
const referencedAssets=new Set();
for (const file of walk(path.join(root,'src')).filter(file=>/\.(?:tsx?|css)$/.test(file))) {
  for (const match of fs.readFileSync(file,'utf8').matchAll(/['"](\/assets\/[A-Za-z0-9_./-]+\.(?:png|jpe?g|webp|svg))['"]/g)) referencedAssets.add(match[1]);
}
for (const asset of referencedAssets) copy(`public${asset}`,`dist${asset}`);

// Only distributable PHP, no migrations, installs, local configs or stored data.
for (const tree of ['api','visual-config','staff-api','customer-api']) {
  for (const file of walk(path.join(root,'public',tree))) {
    const relative=path.relative(path.join(root,'public'),file).replaceAll('\\','/');
    const name=path.basename(file);
    if (!/\.php$/.test(name) && name!=='.htaccess') continue;
    if (/(?:^|\/)(?:data|uploads|sessions|migrations)\//.test(relative) || /^(?:db(?:\.example)?|paths(?:\.example)?|.*\.local|migrate.*|install)\.php$/.test(name)) continue;
    copy(`public/${relative}`,`dist/${relative}`);
  }
}
for (const name of ['seo.php','sitemap.php','chat-service.php','.user.ini']) copy(`public/${name}`,`dist/${name}`);
let rules=read('public/.htaccess');
if (!isProduction) {
  rules = rules.replace(/RewriteRule \^sitemap\\\.xml\$ .*\n/,'');
}
if(!rules.includes('^ceo')) {
  rules=rules.replace('# Admin CRM SPA fallback', '# V2 staff API and dashboard routing\nRewriteRule ^staff-api/v1(?:/.*)?$ /staff-api/index.php [L]\nRewriteRule ^dashboard(?:/.*)?$ /dashboard/index.html [L]\nRewriteRule ^management(?:/.*)?$ /management/index.html [L]\nRewriteRule ^callcenter(?:/.*)?$ /callcenter/index.html [L]\nRewriteRule ^ceo(?:/.*)?$ /ceo/index.html [L]\nRewriteRule ^sales-leader(?:/.*)?$ /sales-leader/index.html [L]\nRewriteRule ^sales(?:/.*)?$ /sales/index.html [L]\nRewriteRule ^finance(?:/.*)?$ /finance/index.html [L]\nRewriteRule ^marketing(?:/.*)?$ /marketing/index.html [L]\nRewriteRule ^engineering(?:/.*)?$ /engineering/index.html [L]\n\n# Admin CRM SPA fallback');
}
if(!rules.includes('^dashboard')||!rules.includes('^staff-api/v1'))throw new Error('Routing insertion failed.');
write('dist/.htaccess',(isProduction?'# Production document root.\n':'# V2 testing document root ONLY.\n')+'RewriteEngine On\nRewriteRule ^ai-chat(?:/|$) - [F,L]\n'+rules+(isProduction?'':'\n<IfModule mod_headers.c>\nHeader always set X-Robots-Tag "noindex, nofollow, noarchive"\n</IfModule>')+'\n<Files "initiate-call.php">\nRequire all denied\n</Files>\n');
write('dist/robots.txt',isProduction?'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /dashboard/\nDisallow: /management/\nDisallow: /callcenter/\nDisallow: /ceo/\nDisallow: /sales-leader/\nDisallow: /sales/\nDisallow: /finance/\nDisallow: /marketing/\nDisallow: /engineering/\nDisallow: /api/\nDisallow: /staff-api/\nSitemap: https://attaieproperties.com/sitemap.xml\n':'User-agent: *\nDisallow: /\n');
write('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n');
write('dist/uploads/.htaccess','Options -Indexes\n<FilesMatch "\\.(?:php[0-9]?|phtml|phar|cgi|pl|py|sh|shtml)$">\nRequire all denied\n</FilesMatch>\n');
for(const folder of ['private_applications','chat_store','vault'])write(`dist/uploads/${folder}/.htaccess`,'Require all denied\n');
write('dist/visual-config/data/.htaccess','Require all denied\n');
write('dist/visual-config/.htaccess','Options -Indexes\n<FilesMatch "\\.(?:json|tmp)$">\nRequire all denied\n</FilesMatch>\n');
write('dist/api/db.php',"<?php\n// Path only. Real website/submission configuration lives outside every web root.\nrequire '/home/CPANEL_USER/attaie-v2-private/website-db.php';\n");
copy('public/staff-api/paths.example.php','dist/staff-api/paths.php');
copy('public/customer-api/paths.example.php','dist/customer-api/paths.php');
for(const file of walk(path.join(root,'staff-service/src')))copy(path.relative(root,file),`private/app/${path.relative(path.join(root,'staff-service'),file)}`);
for(const file of walk(path.join(root,'customer-service/src')))copy(path.relative(root,file),`private/customer/${path.relative(path.join(root,'customer-service'),file)}`);
for (const file of schemaRuntimeFiles) copy(`shared/schema/${file}`, `private/schema/${file}`);
write('private/customer/config.example.php', read('customer-service/config.example.php').replace('/attaie-v2-private/staff/src/FirebaseAuth.php','/attaie-v2-private/app/src/FirebaseAuth.php'));
const allowedOriginsList = isProduction
  ? `['https://attaieproperties.com', 'https://www.attaieproperties.com', 'capacitor://localhost', 'https://localhost']`
  : `['${targetOrigin}', 'capacitor://localhost', 'https://localhost']`;
write('private/config.example.php',read('staff-service/config/config.example.php')
  .replaceAll('/home/CPANEL_USER/private-staff/sessions','/home/CPANEL_USER/attaie-v2-private/sessions')
  .replace(/'origin'\s*=>\s*'[^']*'/, `'origin' => '${targetOrigin}'`)
  .replace(/'allowed_origins'\s*=>\s*\[[^\]]*\]/, `'allowed_origins' => ${allowedOriginsList}`));
copy('public/staff-api/paths.example.php','private/paths.example.php');
let websiteConfig=read('public/api/db.example.php').replace("define('ADMIN_USER', 'admin');","define('ADMIN_USER', '');").replace("define('ADMIN_PASS', 'choose_a_strong_password');","define('ADMIN_PASS', '');");
websiteConfig=websiteConfig.replace('<?php',"<?php\ndefine('ATTAIE_MANUAL_SCHEMA', true);\n// Configure the existing SUBMISSION_DB_* definitions below for the separate third database.\n");
websiteConfig=websiteConfig.replace("define('WEBSITE_CHAT_STORE_DIR', '');","define('WEBSITE_CHAT_STORE_DIR', '/home/CPANEL_USER/attaie-v2-private/chat_store');");
websiteConfig=websiteConfig.replace("define('WEBSITE_VAULT_STORE_DIR', '');","define('WEBSITE_VAULT_STORE_DIR', '/home/CPANEL_USER/attaie-v2-private/vault_store');");
websiteConfig=websiteConfig.replace("define('WEBSITE_VAULT_ALLOWED_ORIGINS', '');","define('WEBSITE_VAULT_ALLOWED_ORIGINS', 'https://localhost,capacitor://localhost');");
write('private/website-db.example.php',websiteConfig);
write('private/sessions/.gitkeep','');
write('private/chat_store/.gitkeep','');
write('private/vault_store/.gitkeep','');
const header=name=>`-- ${name}. ${isProduction ? 'PRODUCTION' : 'V2 TESTING ONLY'}. Verify DATABASE() in phpMyAdmin before import.\n-- Fresh install requires a NEW EMPTY database. Never import fresh SQL over existing data.\n`;
write('database/fresh/01-website.sql',header('WEBSITE database')+read('public/api/schema.sql')+"\n"+read('staff-service/database/102-website-submission-map.sql')+`\nUPDATE seo_settings SET canonical_base_url='${targetOrigin}',robots_index=${isProduction?1:0} WHERE id=1;\n`);
write('database/fresh/02-internal-crm.sql',header('SEPARATE INTERNAL OFFICE CRM database')+freshInternal.map(name=>`\n-- SOURCE ${name}\n`+read(`staff-service/database/${name}`)).join('\n'));
write('database/fresh/03-submissions.sql',header('SEPARATE THIRD SUBMISSION database')+read('staff-service/database/055-submissions-db.sql'));
write('database/fresh/04-customer.sql',header('SEPARATE CUSTOMER database')+read('customer-service/database/001-customer.sql'));
for(const name of ['090-role-migration.sql','095-retire-finance-assistant.sql','100-dashboard-completion.sql','103-customer-property-leads.sql','104-backfill-customer-property-leads.sql','110-ceo-manager-branch-model.sql','120-task-exchange-duplex.sql'])copy(`staff-service/database/${name}`,`database/upgrade/internal-crm/${name}`);
copy('staff-service/tools/preflight-lead-properties.php','private/app/tools/preflight-lead-properties.php');
copy('staff-service/database/102-website-submission-map.sql','database/upgrade/website/102-website-submission-map.sql');
copy('public/api/migrations/2026-11-13-inquiry-receipts.sql','database/upgrade/website/2026-11-13-inquiry-receipts.sql');
copy('deployment/v2/website-listing-preflight.sql','database/upgrade/website/00-read-only-preflight.sql');
copy('staff-service/database/101-submission-assets.sql','database/upgrade/submissions/101-submission-assets.sql');
write('database/upgrade/README.md', `# Existing V2 upgrade only

For one-time opt-in automatic additive updates, read ../../AUTOMATIC-SCHEMA.md before enabling private configuration. The package includes the matching schema runner and catalog in private/schema outside every document root. Keep existing private configuration and fill the exact separate V2 database names; templates default to disabled. Registered additive steps can then run before the first schema-dependent request. Automatic updates do not provision MySQL databases, Firebase users, or reinterpret historical role/data migrations. The SQL below remains manual recovery/reference material. Do not import a migration after the runner has already applied its changes.

Back up all existing V2 databases (WEBSITE, INTERNAL CRM, SUBMISSIONS, and CUSTOMER if already installed), uploads and private configuration. Verify SELECT DATABASE() before every import. Never import fresh schemas over existing records.

Inspect installed versions, tables and columns first. Apply only missing changes, in order: 090, 095, 100, 103, 110, then 120 to INTERNAL CRM. Migration 100 and 103 ALTER statements run once; inspect partial failures before any retry. Migration 110 can deactivate branchless accounts: review core_branch_assignment_issues and explicitly map active branches before enabling access. Preserve historical IDs, records, Firebase UID mappings and files. Migration120 adds task progress/file associations and duplex second floors; inspect its columns/tables first, apply once only when absent, and do not retry a partial ALTER blindly. Deploy the matching staff PHP and client bundle together.

After 103, run the read-only lead_property_preflight(PDO) report from private/app/tools/preflight-lead-properties.php against the verified INTERNAL CRM connection in a private administrative environment. It does not resolve identities or mutate records. Review every reported duplicate, missing property, phone identity and branch mismatch. Pause writes and take another backup before optional 104 backfill; import 104 only after the report is ready and every resolution is reviewed. Never delete historical leads or guess identity matches to bypass the guard.

Apply 102 to WEBSITE and 101 to SUBMISSIONS only if missing. For the first Customer installation, create a new empty CUSTOMER database, import ../fresh/04-customer.sql into it, and configure the private Customer service to use it. Keep the four databases separate and use only the V2 environment.

For website listings and Android inquiries, run website/00-read-only-preflight.sql in phpMyAdmin against the separate V2 WEBSITE database. Compare the properties/projects/project_units table definitions with the saved baseline. If leads predates receipts and ALL eight receipt/follow-up columns and both unique indexes are absent, review and apply website/2026-11-13-inquiry-receipts.sql once after backup. If some are already present, do not import the whole ALTER: resolve the exact missing changes against a disposable copy. Preserve all existing rows. Fresh installs already contain these fields and must not run this upgrade.

Before import record SELECT VERSION(), @@version_comment, DATABASE(). Migration 110 contains ADD COLUMN IF NOT EXISTS syntax; host-engine compatibility and fresh/upgrade imports must be rehearsed on a disposable copy using the actual engine/version. This package does not claim database verification. Do not rewrite/retry failed SQL blindly.
`);
write('database/04-firebase-owner.template.sql', `-- INTERNAL CRM only, after fresh schema or verified upgrade. No password belongs here.
-- Provision Email/Password owner in V2 Firebase first. Replace the exact UID/email.
SET @uid=''; SET @email=''; SET @name='Admin (CEO)';
INSERT INTO core_users(firebase_uid,username,name,role)
SELECT @uid,@email,@name,'ceo' WHERE @uid<>'' AND @email<>'';
-- Bootstrap CEO only. Sign into /ceo/, create an active branch, then provision Manager
-- and staff using their exact pre-existing Firebase UIDs and explicit active branch.
-- CEO owns inventory/staff creation; Manager owns branch preparation and contracts.
-- Existing local_ identities require reviewed private UID mapping, never guessed replacements.
`);
write('database/05-website-admin.template.sql',"-- WEBSITE database only. Generate a strong password hash privately; never put password text here.\n-- After replacing both placeholders, remove the leading comment from the statement.\n-- INSERT INTO admin_users(username,password_hash) VALUES ('YOUR_ADMIN_USERNAME','YOUR_PASSWORD_HASH');\n");
copy(isProduction
  ? 'docs/deployment/cpanel-main-domain.md'
  : 'docs/deployment/2026-11-28-cpanel-and-android.md','START-HERE.md');
copy('docs/api/customer-v1.md','CUSTOMER-API.md');
copy('docs/deployment/v2-listing-api-recovery.md','LISTINGS-AND-INQUIRIES.md');
copy('docs/deployment/automatic-schema-updates.md','AUTOMATIC-SCHEMA.md');
write('BUILD-STATUS.json',JSON.stringify({builtAt:new Date().toISOString(),target:targetOrigin,firebasePublicKeyConfigured:firebaseConfigured,serverUploaded:false,databaseImported:false,serverVerified:false},null,2));

// Fail the release before archive creation when private/setup material is public.
for(const file of walk(dist)) {
  const relative=path.relative(dist,file).replaceAll('\\','/');
  if(/(?:\.sql$|\.env|\.local\.php$|config\.php$|firebase\.json$|service.account|(?:^|\/)(?:private|database|node_modules)\/)/i.test(relative))throw new Error(`Private material in public output: ${relative}`);
  if(/\.(?:js|html|php|css|json|ini)$/.test(file)&&/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(fs.readFileSync(file,'utf8')))throw new Error(`Private key found: ${relative}`);
  if(/^(?:dashboard|management|callcenter|ceo|sales-leader|sales|finance|marketing|engineering)\/assets\/.*\.js$/.test(relative)&&/Sample workspace only|Explore sample workspace/.test(fs.readFileSync(file,'utf8')))throw new Error(`Preview code leaked: ${relative}`);
  if(relative.startsWith('assets/aistudio/')&&!referencedAssets.has('/'+relative))throw new Error(`Unreferenced artwork: ${relative}`);
}
for(const required of requiredPublicFiles)if(!fs.existsSync(path.join(dist,required)))throw new Error(`Missing required public file: ${required}`);
console.log('Manual upload contract passed:', auditManualStagingOutput(output));
const manifest=walk(output).map(file=>({path:path.relative(output,file).replaceAll('\\','/'),bytes:fs.statSync(file).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}));
write('manifest.json',JSON.stringify(manifest,null,2));
run(process.platform==='win32'?'python':'python3',['scripts/zip-v2-release.py',output]);
console.log(`Prepared ${output}. Firebase public key configured: ${firebaseConfigured}. No upload or database operation occurred.`);
