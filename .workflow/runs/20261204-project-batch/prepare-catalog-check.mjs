import fs from 'node:fs';
import path from 'node:path';
const directory = '.workflow/runs/20261204-project-batch';
const original = fs.readFileSync('scripts/generate-schema-catalog.php','utf8');
const root = "$root = dirname(__DIR__);";
const target = "$target = $root.'/shared/schema/catalog.json';";
if (!original.includes(root) || !original.includes(target)) throw new Error('Generator entry/output changed; review verification harness.');
// Run the final generator unchanged except for its root and an isolated output.
// Never overwrite the frozen runtime catalog during independent reproduction.
const script = original.replace(root, `$root = '${process.cwd().replaceAll('\\','/').replaceAll("'","\\'")}';`)
  .replace(target, "$target = __DIR__.'/regenerated-catalog.json';");
fs.writeFileSync(path.join(directory,'verify-catalog.php'), script);
