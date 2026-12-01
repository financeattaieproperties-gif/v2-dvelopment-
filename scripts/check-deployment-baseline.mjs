import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const digest = text => crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const inside = (root, relative) => {
  const target = path.resolve(root, relative);
  if (!relative || path.isAbsolute(relative) || !target.startsWith(path.resolve(root) + path.sep)) {
    throw new Error(`Invalid baseline path: ${relative}`);
  }
  return target;
};

// Read-only comparison. Never loads .env.local, private configuration, or a database.
export function checkDeploymentBaseline(root) {
  const pointer = readJson(path.join(root, 'deployment/CURRENT-BASELINE.json'));
  const baseline = inside(root, pointer.directory);
  const manifest = readJson(path.join(baseline, 'manifest.json'));
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.files) || !manifest.files.length) {
    throw new Error('Unsupported or empty deployment baseline manifest.');
  }
  const problems = [];
  const compare = (absolute, expected, label) => {
    if (!fs.existsSync(absolute)) problems.push(`Missing ${label}`);
    else if (digest(fs.readFileSync(absolute, 'utf8')) !== expected) problems.push(`Changed ${label}`);
  };
  for (const entry of manifest.files) {
    compare(inside(baseline, entry.snapshot), entry.sha256, `snapshot: ${entry.snapshot}`);
    if (entry.source) compare(inside(root, entry.source), entry.sha256, `source: ${entry.source}`);
  }
  const captured = new Set(manifest.files.filter(entry => entry.source).map(entry => entry.source));
  const excluded = new Set(manifest.excludedSql || []);
  for (const directory of manifest.sqlDirectories) {
    for (const entry of fs.readdirSync(inside(root, directory), { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.sql')) continue;
      const relative = `${directory}/${entry.name}`;
      if (!captured.has(relative) && !excluded.has(relative)) problems.push(`New SQL input: ${relative}`);
    }
  }
  return { baseline: pointer.directory, commit: manifest.baselineCommit, files: manifest.files.length, problems };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const result = checkDeploymentBaseline(root);
    if (result.problems.length) {
      console.error(`Deployment baseline needs review (${result.baseline}):\n${result.problems.join('\n')}`);
      console.error('Read docs/deployment/compatibility.md. Preserve the dated snapshot and record intentional changes in a new baseline.');
      process.exitCode = 1;
    } else {
      console.log(`PASS: ${result.files} saved files match ${result.baseline}; no uncaptured SQL inputs. Source commit ${result.commit}. Hosted state was not checked.`);
    }
  } catch (error) {
    console.error(`Deployment baseline check failed: ${error.message}`);
    process.exitCode = 1;
  }
}
