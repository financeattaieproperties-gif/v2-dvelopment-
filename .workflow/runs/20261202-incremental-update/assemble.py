from pathlib import Path
import json,hashlib,zipfile
root=Path.cwd(); packet=root/'releases/attaie-incremental-update-20261202'
if not (packet/'INCREMENTAL-QA.md').is_file(): raise SystemExit('Independent audit report required')
files=sorted(p for p in packet.rglob('*') if p.is_file() and p.name!='SHA256SUMS.txt')
sums=''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.relative_to(packet).as_posix()+'\n' for p in files)
(packet/'SHA256SUMS.txt').write_text(sums,encoding='utf-8')
files.append(packet/'SHA256SUMS.txt')
output=root/'releases/ATTAIE-TODAYS-UPDATE-2026-12-02.zip'
with zipfile.ZipFile(output,'x',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in files:z.write(p,p.relative_to(packet).as_posix())
with zipfile.ZipFile(output) as z:
    assert z.testzip() is None
    assert len(z.namelist())==len(files)
    for p in files:assert z.read(p.relative_to(packet).as_posix())==p.read_bytes()
result={'file':output.relative_to(root).as_posix(),'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest(),'entries':len(files),'verified':True}
(root/'.workflow/runs/20261202-incremental-update/final-delivery.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result))
