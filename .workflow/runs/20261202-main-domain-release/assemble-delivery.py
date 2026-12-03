from pathlib import Path
import hashlib,zipfile,json
root=Path.cwd()
release=root/'releases/manual-production-dashboard-completion-20261202-release'
run=root/'.workflow/runs/20261202-main-domain-release'
qa=run/'package-qa.md'
if not qa.is_file(): raise SystemExit('Independent report not ready')
(release/'PACKAGE-QA.md').write_bytes(qa.read_bytes())
for name in ['schema-rehearsal.json','php-lint.json']:
    (release/name).write_bytes((run/name).read_bytes())
names=['UPLOAD-WEBSITE-CONTENTS.zip','UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip','DATABASE-SQL-AND-PREFLIGHT.zip','START-HERE.md','DEPLOYMENT-GUIDE.md','00-read-only-schema-preflight.sql','PACKAGE-QA.md','BUILD-STATUS.json','VALIDATION.md','SOURCE-CANDIDATE.json','manifest.json','schema-rehearsal.json','php-lint.json']
checksum=''.join(hashlib.sha256((release/n).read_bytes()).hexdigest()+'  '+n+'\n' for n in names)
(release/'SHA256SUMS.txt').write_text(checksum,encoding='utf-8')
names.append('SHA256SUMS.txt')
target=root/'releases/ATTAIE-DEPLOYMENT-2026-12-02.zip'
with zipfile.ZipFile(target,'x',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name in names: z.write(release/name,name)
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    assert set(z.namelist())==set(names)
    for name in names: assert z.read(name)==(release/name).read_bytes()
result={'file':str(target.relative_to(root)),'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'entries':len(names),'verified':True}
(run/'final-delivery.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result))
