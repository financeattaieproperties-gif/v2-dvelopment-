"""Repackage the reviewed nine-file public overlay with Unix 0644 file modes.

Usage: python scripts/repair-incremental-public-zip.py PACKET_DIRECTORY OUTPUT.zip
The source packet and all file contents remain unchanged.
"""
from pathlib import Path
import hashlib
import json
import re
import stat
import sys
import zipfile

packet = Path(sys.argv[1])
output = Path(sys.argv[2])
manifest = json.loads((packet / 'UPDATE-FILE-LIST.json').read_text(encoding='utf-8'))
expected = {entry['file']: entry for entry in manifest if entry['destination'] == 'public'}
fixed_names = {
    'admin/index.html', 'api/admin/projects.php', 'api/admin/submissions.php',
    'api/bootstrap.php', 'api/project-batch.php', 'api/schema-updates.php',
    'api/submission-photo.php', 'api/vault.php',
}
assert len(expected) == 9 and fixed_names < set(expected), 'Unexpected public overlay'
assert len(set(expected) - fixed_names) == 1
assert all(re.fullmatch(r'admin/assets/index-[A-Za-z0-9_-]+\.js', name)
           for name in set(expected) - fixed_names), 'Unexpected Admin asset'

# Validate the entire source before creating an output archive.
with zipfile.ZipFile(packet / 'UPDATE-PUBLIC-FILES.zip') as source:
    assert len(source.infolist()) == 9 and set(source.namelist()) == set(expected)
    assert source.testzip() is None
    contents = {name: source.read(name) for name in expected}
for name, data in contents.items():
    assert len(data) == expected[name]['bytes'], name
    assert hashlib.sha256(data).hexdigest() == expected[name]['sha256'], name

with zipfile.ZipFile(output, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    for name, data in sorted(contents.items()):
        info = zipfile.ZipInfo(name)
        info.create_system = 3
        info.external_attr = (stat.S_IFREG | 0o644) << 16
        info.compress_type = zipfile.ZIP_DEFLATED
        archive.writestr(info, data)

with zipfile.ZipFile(output) as archive:
    assert archive.testzip() is None
    assert len(archive.infolist()) == 9 and set(archive.namelist()) == set(expected)
    for info in archive.infolist():
        assert info.create_system == 3
        assert stat.S_ISREG(info.external_attr >> 16)
        assert stat.S_IMODE(info.external_attr >> 16) == 0o644
        assert archive.read(info.filename) == contents[info.filename]
print(json.dumps({'file': str(output), 'files': len(expected),
                  'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
                  'bytes': output.stat().st_size, 'mode': '0644',
                  'contentChanges': 0}, indent=2))
