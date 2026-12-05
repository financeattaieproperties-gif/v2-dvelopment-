import fs from 'node:fs';
import crypto from 'node:crypto';
import {auditManualStagingOutput} from '../../../scripts/manual-staging-contract.mjs';
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const run = '.workflow/runs/20261204-project-batch';
const output = 'releases/manual-staging-dashboard-completion-20261205-project-batch-schema';
const candidate = JSON.parse(fs.readFileSync(`${run}/candidate-manifest.json`,'utf8'));
for (const entry of candidate.files) {
  if (sha(fs.readFileSync(entry.file,'utf8').replace(/\r\n/g,'\n')) !== entry.sha256) throw new Error(`Candidate drift: ${entry.file}`);
}
if (sha(JSON.stringify(candidate.files)) !== candidate.sha256) throw new Error('Candidate aggregate mismatch.');
const manifest = JSON.parse(fs.readFileSync(`${output}/manifest.json`,'utf8'));
for (const entry of manifest) {
  const bytes = fs.readFileSync(`${output}/${entry.path}`);
  if (bytes.length !== entry.bytes || sha(bytes) !== entry.sha256) throw new Error(`Package mismatch: ${entry.path}`);
}
const audit = auditManualStagingOutput(output);
for (const file of ['SESSION-HANDOFF.md',`${run}/qa-report.md`,`${output}/PACKAGE-QA.md`,`${output}/SHA256SUMS.txt`]) {
  if (!fs.statSync(file).size) throw new Error(`Missing handoff: ${file}`);
}
console.log(`PASS: ${candidate.files.length} source inputs, ${manifest.length} package entries, ${audit.publicFiles} public/${audit.privateFiles} private required paths; final handoff present.`);
console.log(`Candidate ${candidate.sha256}`);
