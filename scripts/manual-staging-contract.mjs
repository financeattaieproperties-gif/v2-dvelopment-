import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Direct PHP endpoints are part of the Android/Website Admin contract, not optional assets.
export const requiredPublicFiles = [
  'index.html','.htaccess','.user.ini','admin/index.html','customer/index.html',
  'customer-api/index.php','customer-api/paths.php','staff-api/index.php','staff-api/paths.php',
  ...['dashboard','management','callcenter','ceo','sales-leader','sales','finance','marketing','engineering'].map(role => `${role}/index.html`),
  'api/db.php','api/bootstrap.php','api/schema-updates.php','api/vault.php','api/vault-policy.php','api/get-properties.php','api/get-property.php','api/get-project-units.php',
  'api/submit-lead.php','api/inquiry-service.php','api/admin/leads.php','api/admin-login.php','api/admin-logout.php','api/admin/csrf.php',
  'api/admin/projects.php','api/project-batch.php',
];
export const requiredPrivateFiles = [
  'website-db.example.php','config.example.php','app/src/App.php','app/src/FirebaseAuth.php','app/src/TaskExchange.php','app/src/InventoryRules.php','app/src/DirectSubmission.php','app/src/ProjectDeletion.php',
  'customer/src/Bootstrap.php','customer/src/Http.php','customer/config.example.php',
  'schema/SchemaManager.php','schema/catalog.json','schema/bootstrap.php',
];
export const schemaRuntimeFiles = ['SchemaManager.php', 'catalog.json', 'bootstrap.php'];
const walk = directory => fs.readdirSync(directory, {withFileTypes:true}).flatMap(entry => entry.isDirectory()
  ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);

const isSchemaRuntime = relative => /(?:^|\/)schema\/|(?:^|\/)(?:SchemaManager\.php|catalog\.json)$/i.test(relative);

export function auditSchemaRuntimeSources(root) {
  for (const file of schemaRuntimeFiles) {
    if (!fs.existsSync(path.join(root, 'shared/schema', file))) throw new Error(`Missing schema runtime source: ${file}`);
  }
  for (const file of walk(path.join(root, 'public'))) {
    const relative = path.relative(path.join(root, 'public'), file).replaceAll('\\', '/');
    if (isSchemaRuntime(relative)) throw new Error(`Private schema runtime in public source: ${relative}`);
  }
}

export function auditManualStagingOutput(output) {
  const dist = path.join(output, 'dist'), privateRoot = path.join(output, 'private');
  for (const file of requiredPublicFiles) if (!fs.existsSync(path.join(dist, file))) throw new Error(`Missing public file: ${file}`);
  for (const file of requiredPrivateFiles) if (!fs.existsSync(path.join(privateRoot, file))) throw new Error(`Missing private file: ${file}`);
  const read = relative => fs.readFileSync(path.join(dist, relative), 'utf8');
  const customer = read('customer-api/paths.php');
  if (!/'app_directory'\s*=>\s*'\/home\/CPANEL_USER\/attaie-v2-private\/customer'/.test(customer) ||
      !/'config_file'\s*=>\s*'\/home\/CPANEL_USER\/attaie-v2-private\/customer\/config\.php'/.test(customer)) {
    throw new Error('Customer private paths do not match the packaged private/customer directory.');
  }
  const staff = read('staff-api/paths.php');
  if (!staff.includes("'/home/CPANEL_USER/attaie-v2-private/app'") || !staff.includes("'/home/CPANEL_USER/attaie-v2-private/config.php'")) {
    throw new Error('Staff private paths do not match the packaged private/app directory.');
  }
  if (!/require\s+'\/home\/CPANEL_USER\/attaie-v2-private\/website-db\.php'/.test(read('api/db.php'))) {
    throw new Error('Website private path does not point outside the document root.');
  }
  const rules = read('.htaccess');
  if (!rules.includes('RewriteRule ^api/ - [L]') || !rules.includes('RewriteRule ^customer-api/v1') ||
      !rules.includes('RewriteRule ^staff-api/v1') || rules.indexOf('RewriteRule ^api/') > rules.indexOf('RewriteRule ^ /index.html')) {
    throw new Error('API routing must run before the public SPA fallback.');
  }
  for (const file of walk(dist)) {
    const relative = path.relative(dist, file).replaceAll('\\', '/');
    if (/(?:\.sql$|(?:^|\/)\.env|(?:^|\/)(?:private|database|node_modules)\/|config\.php$)/i.test(relative) || isSchemaRuntime(relative)) {
      throw new Error(`Private or setup material in document root: ${relative}`);
    }
  }
  if (!fs.existsSync(path.join(output, 'database/upgrade/website/2026-11-13-inquiry-receipts.sql'))) {
    throw new Error('Missing existing-site inquiry upgrade outside the document root.');
  }
  return {publicFiles:requiredPublicFiles.length, privateFiles:requiredPrivateFiles.length, customerPathsAligned:true};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (!process.argv[2]) throw new Error('Pass the prepared manual release directory.');
  console.log(JSON.stringify(auditManualStagingOutput(path.resolve(process.argv[2]))));
}
