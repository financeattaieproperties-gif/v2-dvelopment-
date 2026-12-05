"""Package only today's tested batch-property and schema-runtime delta."""
from pathlib import Path
import hashlib
import json
import re
import shutil
import stat
import zipfile

root = Path.cwd()
run = root / '.workflow/runs/20261204-project-batch'
built = root / 'releases/manual-staging-dashboard-completion-20261205-project-batch-schema'
packet = root / 'releases/attaie-todays-update-20261205'
outer = root / 'releases/ATTAIE-TODAYS-UPDATE-2026-12-05.zip'
if packet.exists() or outer.exists():
    raise SystemExit('Refusing to overwrite an existing dated packet.')
sha = lambda value: hashlib.sha256(value).hexdigest()
candidate = json.loads((run / 'candidate-manifest.json').read_text(encoding='utf-8'))
for entry in candidate['files']:
    text = (root / entry['file']).read_text(encoding='utf-8').replace('\r\n', '\n')
    assert sha(text.encode()) == entry['sha256'], entry['file']
for entry in json.loads((built / 'manifest.json').read_text()):
    data = (built / entry['path']).read_bytes()
    assert len(data) == entry['bytes'] and sha(data) == entry['sha256'], entry['path']

public_names = [
    'api/admin/projects.php', 'api/project-batch.php', 'api/bootstrap.php',
    'api/schema-updates.php', 'api/admin/submissions.php',
    'api/submission-photo.php', 'api/vault.php', 'admin/index.html',
]
html = (built / 'dist/admin/index.html').read_text()
js = re.findall(r'src="(/admin/assets/[^"]+\.js)"', html)
assert len(js) == 1
public_names += [name.lstrip('/') for name in js]
previous_files = json.loads((root / 'releases/attaie-incremental-update-20261202/UPDATE-FILE-LIST.json').read_text())
previous = {entry['file']: entry for entry in previous_files if entry['destination'] == 'public'}
# Retain existing unchanged styles/fonts/logo. Verify these exact asset versions
# were already delivered, rather than bundling unrelated public assets again.
dependencies = []
for file in sorted((built / 'dist/admin/assets').iterdir()):
    relative = file.relative_to(built / 'dist').as_posix()
    if relative in public_names:
        continue
    assert relative in previous and sha(file.read_bytes()) == previous[relative]['sha256'], relative
    dependencies.append({'destination': 'existing public document root', 'file': relative, 'sha256': sha(file.read_bytes())})

private_names = [
    'app/src/App.php', 'app/src/Completion.php', 'customer/src/Bootstrap.php',
    'schema/SchemaManager.php', 'schema/bootstrap.php', 'schema/catalog.json',
]
packet.mkdir(parents=True)
entries = []
for destination, base, names, archive_name in [
    ('public', built / 'dist', public_names, 'UPDATE-PUBLIC-FILES.zip'),
    ('private', built / 'private', private_names, 'UPDATE-PRIVATE-FILES.zip'),
]:
    with zipfile.ZipFile(packet / archive_name, 'x', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for relative in sorted(names):
            data = (base / relative).read_bytes()
            if destination == 'public':
                info = zipfile.ZipInfo(relative)
                info.create_system = 3
                info.external_attr = (stat.S_IFREG | 0o644) << 16
                info.compress_type = zipfile.ZIP_DEFLATED
                archive.writestr(info, data)
            else:
                archive.writestr(relative, data)
            entries.append({'destination': destination, 'file': relative, 'bytes': len(data), 'sha256': sha(data)})
    with zipfile.ZipFile(packet / archive_name) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == set(names)
        for relative in names:
            assert archive.read(relative) == (base / relative).read_bytes()

for entry in entries:
    name = entry['file']
    assert not re.search(r'(^|/)(?:db|paths|config)(?:\.example)?\.php$|\.sql$|(^|/)\.env|(^|/)(?:uploads|sessions|database)/', name, re.I), name
assert set(public_names) == set(['admin/index.html', js[0].lstrip('/'),
    'api/admin/projects.php', 'api/project-batch.php', 'api/bootstrap.php',
    'api/schema-updates.php', 'api/admin/submissions.php', 'api/submission-photo.php', 'api/vault.php'])
assert len(private_names) == 6
(packet / 'UPDATE-FILE-LIST.json').write_text(json.dumps(entries, indent=2) + '\n')
(packet / 'EXISTING-ASSETS.json').write_text(json.dumps(dependencies, indent=2) + '\n')
shutil.copyfile(root / 'docs/deployment/automatic-schema-updates.md', packet / 'ENABLE-AUTOMATIC-UPDATES.md')
(packet / 'READ-ME-FIRST.md').write_text('''# Today changes only - 5 December 2026

Use this update on the existing Attaie V2 installation. This replaces the earlier full-install packet for today's delivery. Extract the outer ZIP on your computer first.

Included features: project creation/editing with multiple pending properties saved together, safe media-upload completion, and optional automatic database updates.

## Upload two small archives

1. Back up the existing files named in UPDATE-FILE-LIST.json and the existing V2 databases. Keep the current private configuration, uploads, accounts and Firebase mappings.
2. Briefly pause writes while replacing matching public/private code.
3. Extract UPDATE-PRIVATE-FILES.zip into the existing private service root outside every document root. Its app/src files update the existing staff source; customer/src/Bootstrap.php updates the existing customer source; schema/ contains the three new private schema-runtime files. If your current installation uses different service folders, copy those files into the actual existing folders referenced by your current path locators. Do not create a second installation or replace configuration.
4. Extract UPDATE-PUBLIC-FILES.zip into the existing site's document root, merging files. It updates only admin/index.html, the new Admin JavaScript bundle and seven changed API PHP files. Keep the existing Admin CSS/fonts/logo listed in EXISTING-ASSETS.json. Preserve old hashed assets for rollback.
5. Refresh /admin and verify existing projects, add several properties, and confirm failed saves retain rows. Check staff/customer sign-in and existing media.

## Database

Batch properties require no SQL import. No fresh-install SQL, account seeds or reset scripts are supplied.

To activate the new automatic-update feature, follow ENABLE-AUTOMATIC-UPDATES.md once: add the schema settings to the existing private website/staff/customer configurations, using each exact separate V2 database name and the real private schema/bootstrap.php path. These settings contain no replacement credentials. Existing configurations with no opt-in remain in manual mode. When enabled, the runner may add missing reviewed schema/defaults and its migration ledger; it preserves existing business rows and settings. Confirm database identity and backup before enabling it.

## Preserve and rollback

This overlay contains no public homepage/customer/staff dashboard bundles, routing overrides, credentials, full configuration files, uploads or Android packages. It assumes the existing application already has its previously installed PHP helpers and schema; it is not a fresh install. Restore the previous matching code files if rollback is needed. Do not drop schema or restore old data over newer records.

The source candidate passed local developer and independent QA. This narrow packet has separate archive/file-boundary verification in UPDATE-QA.md. Hosted files, paths, database grants and actual upload remain unverified. Nothing has been uploaded.
''', encoding='utf-8')
(packet / 'UPDATE-QA.md').write_text(f'''# Incremental packet verification

Source candidate: {candidate['sha256']}.

- Nine public files and six private files, selected by explicit allowlists.
- Every packaged byte matches the previously built and independently reviewed candidate.
- ZIP integrity and entry bytes checked after writing.
- Existing omitted Admin assets match the earlier December 2 update hashes.
- Configuration, pointers, routing, SQL imports, accounts, uploads and unrelated app bundles are excluded.
- Runtime behavior inherits the source candidate's QA; no new product code or rebuilt application was introduced by this packaging step.
- Hosted deployment and installed compatibility remain unverified.
''', encoding='utf-8')
files = sorted(p for p in packet.iterdir() if p.is_file())
(packet / 'SHA256SUMS.txt').write_text(''.join(sha(p.read_bytes()) + '  ' + p.name + '\n' for p in files), encoding='ascii')
with zipfile.ZipFile(outer, 'x', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    for file in sorted(packet.iterdir()):
        archive.write(file, file.name)
with zipfile.ZipFile(outer) as archive:
    assert archive.testzip() is None
    for file in packet.iterdir():
        assert archive.read(file.name) == file.read_bytes()
result = {'file': outer.relative_to(root).as_posix(), 'bytes': outer.stat().st_size,
    'sha256': sha(outer.read_bytes()), 'publicFiles': len(public_names), 'privateFiles': len(private_names),
    'sourceCandidate': candidate['sha256'], 'uploaded': False}
(run / 'today-update-delivery.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
