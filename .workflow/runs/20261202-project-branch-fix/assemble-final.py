from pathlib import Path
import json,hashlib,zipfile
root=Path.cwd();run=root/'.workflow/runs/20261202-project-branch-fix';release=root/'releases/attaie-project-controls-update-20261202-r2'
qa=run/'qa-report.md'
if not qa.is_file():raise SystemExit('Independent final QA report required')
(release/'QA-REPORT.md').write_bytes(qa.read_bytes());(release/'candidate-manifest.json').write_bytes((run/'candidate-manifest.json').read_bytes())
names=['UPDATE-PROJECT-DASHBOARDS.zip','UPDATE-PRIVATE-STAFF-SRC.zip','READ-ME-FIRST.md','READ-ONLY-SCHEMA-CHECK.sql','EXISTING-DEPENDENCIES.json','QA-REPORT.md','candidate-manifest.json']
sums=''.join(hashlib.sha256((release/name).read_bytes()).hexdigest()+'  '+name+'\n' for name in names)
(release/'SHA256SUMS.txt').write_text(sums,encoding='utf-8');names.append('SHA256SUMS.txt')
output=root/'releases/ATTAIE-PROJECT-CONTROLS-UPDATE-2026-12-02.zip'
with zipfile.ZipFile(output,'x',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for name in names:z.write(release/name,name)
with zipfile.ZipFile(output) as z:
 assert z.testzip() is None
 for name in names:assert z.read(name)==(release/name).read_bytes()
result={'file':output.relative_to(root).as_posix(),'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest(),'entries':len(names),'verified':True}
(run/'final-delivery.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps(result))
