from pathlib import Path
import hashlib
import json
import sys
import zipfile

release = Path(sys.argv[1]).resolve()
if release.parent.name != 'releases' or not release.name.startswith('manual-staging-dashboard-completion-'):
    raise SystemExit('Expected prepared manual staging directory')

def checksum(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

archives = ['UPLOAD-WEBSITE-CONTENTS.zip', 'UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip']
checks = ''.join(f'{checksum(release / name)}  {name}\n' for name in archives)
(release / 'CHECKSUMS.txt').write_text(checks, encoding='utf-8')
setup = release / 'KEEP-LOCAL-SETUP.zip'
files = sorted(file for file in (release / 'database').rglob('*') if file.is_file())
files += [release / name for name in ['START-HERE.md','LISTINGS-AND-INQUIRIES.md','CUSTOMER-API.md',
    'VERIFICATION.md','QA-REVIEW.md','BUILD-STATUS.json','manifest.json','CHECKSUMS.txt']]
with zipfile.ZipFile(setup, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    for file in files:
        archive.write(file, file.relative_to(release).as_posix())
with zipfile.ZipFile(setup) as archive:
    if archive.testzip() is not None:
        raise SystemExit('Setup ZIP failed CRC verification')
    if any(name.startswith(('dist/', 'private/')) for name in archive.namelist()):
        raise SystemExit('Unexpected upload contents in setup packet')
archives.append(setup.name)
(release / 'DELIVERY-CHECKSUMS.txt').write_text(''.join(f'{checksum(release / name)}  {name}\n' for name in archives), encoding='utf-8')
manifest = [{'file': name, 'bytes': (release / name).stat().st_size, 'sha256': checksum(release / name)} for name in archives]
(release / 'DELIVERY-MANIFEST.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
print(json.dumps(manifest, indent=2))
