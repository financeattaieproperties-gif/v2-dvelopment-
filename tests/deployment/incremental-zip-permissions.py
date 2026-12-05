"""Public update archives must extract as web-readable regular files."""
from pathlib import Path
import stat
import sys
import zipfile

archive_path = Path(sys.argv[1])
with zipfile.ZipFile(archive_path) as archive:
    entries = archive.infolist()
    assert len(entries) == 9, 'Expected only the nine public update files'
    for entry in entries:
        assert entry.create_system == 3, f'{entry.filename}: missing Unix permission metadata'
        mode = entry.external_attr >> 16
        assert stat.S_ISREG(mode), f'{entry.filename}: not a regular file'
        assert stat.S_IMODE(mode) == 0o644, f'{entry.filename}: expected 0644, found {oct(mode)}'
    assert archive.testzip() is None
print(f'PASS: {len(entries)} public files have explicit Unix regular-file 0644 permissions.')
