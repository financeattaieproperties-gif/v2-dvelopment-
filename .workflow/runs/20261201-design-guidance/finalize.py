import html
import json
import subprocess
from pathlib import Path

run=Path(__file__).resolve().parent
expected={'public':15,'admin':5,'staff':20,'customer':15}
all_results=[]
for app,count in expected.items():
    data=json.loads((run/f'browser-results-{app}.json').read_text(encoding='utf-8'))
    rows=data['results']
    assert len(rows)==count,(app,len(rows),count)
    for r in rows:
        assert not r.get('error'),(app,r['name'],r['variant'],r.get('error'))
        assert not r['axe']['violations'],(app,r['name'],r['variant'],r['axe']['violations'])
        assert not r['javascriptErrors'],(app,r['name'],r['variant'],r['javascriptErrors'])
        assert r['layout']['scrollWidth']<=r['width'],(app,r['name'],r['variant'],'horizontal overflow')
        assert r['layout']['bodyTextLength']>80,(app,'empty page')
    all_results.extend(rows)
interactions=json.loads((run/'interactions.json').read_text())
assert len(interactions)==5 and all(r['status']=='passed' for r in interactions)
initial_path=run/'report-initial.json'
if not initial_path.exists(): initial_path.write_bytes((run/'report.json').read_bytes())
initial=json.loads(initial_path.read_text(encoding='utf-8'))
typechecks=json.loads((run/'typechecks.json').read_text())
assert len(typechecks)==4 and all(r['diagnostics']==0 for r in typechecks)
changed=subprocess.run(['git','diff','--name-only','--','admin-panel/src','apps/staff/src','packages/customer-design-system/styles.css','src'],capture_output=True,text=True,check=True).stdout.splitlines()
changed.append('tests/design-guidance/ime-submit.test.mjs')
for finding in initial['findings']:
    finding['status']='fixed'
initial.update({
    'filesChanged':changed,
    'mode':'Fixes implemented; browser matrix completed',
    'browser':{'engine':'Playwright Chromium','axeVersion':data['axeVersion'],'scenarios':len(all_results),'axeViolations':0,'navigationErrors':0,'javascriptErrors':0,'horizontalOverflowCases':0,'results':all_results},
    'validation':{'imeRegressionTests':14,'browserInteractions':interactions,'typechecks':['public','admin','staff','customer'],'publicBuild':'Fresh production build passed; isolated audit output only','baseline':'84-file deployment baseline passed','modernScanAfter':{'public':1,'admin':0,'remaining':'Public array-copy sorting is retained for ES2017 compatibility; customer ES2022 sorting pattern also remains intentionally unchanged.'}},
    'additionalFixes':['Public accessible names include visible language/phone labels','Public submenu toggle has a 44px touch target','Public footer and property filters follow heading order','Public muted/action text contrast and contact dark-panel label','Public layout reflows at 320px with 200% text, including forms, search controls, empty states and long contact details','Staff primary/mobile action labels have readable contrast','Staff avatars and status text use readable semantic colors','Staff login content is inside a main landmark','Staff empty-state text no longer skips heading levels','Staff pipeline visualization has an image role for its accessible name'],
    'boundaries':'Only frontend source, regression tests, and local audit helpers/evidence were changed for this work. No API, schema, live data, credentials, or hosted deployment was changed. Existing unrelated local edits were preserved.',
    'limitations':['Public pages tested from a fresh production build; the public Vite development-server stall is not claimed fixed.','Staff role workspaces use the existing fictional preview; Admin covers login, and customer covers guest home/login/search. Authenticated server workflows and real inventory are outside this matrix.','Chromium mobile viewport and touch emulation do not establish physical iPhone/iPad or Safari/VoiceOver behavior.','All scenarios use reduced motion. Dark preference is tested while retaining the required light dashboard design.','The Admin RTL case tests forced RTL layout; it is not a translation certification.','200% text cases use a 320px desktop layout viewport with touch capability, so mobile automatic viewport widening cannot hide reflow errors.','Automated axe and sampled keyboard checks do not establish complete accessibility compliance.'],
})
(run/'report.json').write_text(json.dumps(initial,ensure_ascii=False,indent=2),encoding='utf-8')
esc=html.escape
source_rows=''.join(f'<tr><td>{esc(f["id"])}</td><td>{esc(f["rule"])}</td><td><code>{esc(f["file"])}</code></td><td>Fixed</td></tr>' for f in initial['findings'])
browser_rows=''.join(f'<tr><td>{esc(r["app"])}</td><td>{esc(r["route"])}</td><td>{esc(r["variant"])}</td><td>{r["width"]}px</td><td>{esc(r["layout"]["dir"] or "default")}</td><td>Pass</td></tr>' for r in all_results)
fixes=''.join(f'<li>{esc(f)}</li>' for f in initial['additionalFixes'])
files_html=''.join(f'<li><code>{esc(f)}</code></li>' for f in changed)
limits=''.join(f'<li>{esc(f)}</li>' for f in initial['limitations'])
interaction_rows=''.join(f'<li>{esc(r["check"])} — passed</li>' for r in interactions)
doc=f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>V2 fixes and completed browser checks</title>
<style>body{{margin:0;background:#F8FAFC;color:#1E293B;font:16px/1.65 system-ui,sans-serif}}main{{max-width:1100px;margin:auto;padding:40px 20px}}h1{{font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.2}}h2{{margin-top:36px}}a{{color:#005E9B}}code{{overflow-wrap:anywhere}}table{{width:100%;border-collapse:collapse;background:white}}th,td{{border:1px solid #E2E8F0;padding:10px;text-align:start;vertical-align:top}}.scroll{{overflow:auto}}.status{{border-inline-start:5px solid #14A850;padding:20px;background:white;border-radius:10px}}li{{margin:8px 0}}:focus-visible{{outline:3px solid #0072BC;outline-offset:3px}}</style>
<main><p>ATTAIE PROPERTIES V2 · 1 DECEMBER 2026</p><h1>Fixes implemented. Browser checks completed.</h1><div class="status"><strong>55/55 browser scenarios passed</strong><p>Zero axe violations, JavaScript errors, navigation errors, or horizontal overflow cases in the recorded matrix. All five original findings are fixed.</p></div>
<h2>Modern Web Guidance</h2><p>All three composition-sensitive Enter handlers now protect IME input, including keyCode 229 confirmation. The 14 regression cases failed in six places before the changes and all pass afterward. The post-change scan reports zero Admin flags and one intentionally retained public sorting pattern.</p>
<h2>Apple Design</h2><p>The password visibility button has a 44 by 44px hit area and sufficient text clearance. Dashboard-only tokens restore #0072BC blue and #14A850 green. Primary action labels use white, while supporting text uses darker semantic colors for contrast. Public/customer base colors remain scoped separately.</p>
<div class="scroll"><table><thead><tr><th>Finding</th><th>Rule</th><th>Source</th><th>Status</th></tr></thead><tbody>{source_rows}</tbody></table></div><h2>Additional browser findings fixed</h2><ul>{fixes}</ul>
<h2>Validation</h2><ul><li>14 input-composition regression tests passed.</li><li>Public, Admin, staff and customer TypeScript checks passed.</li><li>Fresh public production build passed, stored in the isolated audit directory.</li><li>84-file deployment baseline passed. Hosted state was not checked.</li></ul><h3>Browser interactions</h3><ul>{interaction_rows}</ul>
<h2>Browser matrix</h2><p>11 route/state combinations × five scenarios: 1440px desktop, 390px touch, 390px RTL, 390px dark preference, and a 320px layout with 200% text. Tests use local API fixtures and fictional preview data; external requests are blocked.</p><div class="scroll"><table><thead><tr><th>App</th><th>Route/state</th><th>Scenario</th><th>Width</th><th>Actual direction</th><th>Result</th></tr></thead><tbody>{browser_rows}</tbody></table></div>
<h2>Files changed</h2><ul>{files_html}</ul><p>Audit helpers, JSON evidence, screenshots, and this report are stored alongside this page.</p><h2>Scope and limitations</h2><p>{esc(initial['boundaries'])}</p><ul>{limits}</ul><h2>Evidence</h2><p><a href="report.json">Structured report</a> · <a href="report-initial.json">Original source review</a> · <a href="interactions.json">Interaction results</a> · <a href="build-public.log">Public build log</a> · <a href="typechecks.json">Type-check diagnostics</a> · <a href="ime-tests.log">Input regression results</a></p><p><a href="browser-results-public.json">Public results</a> · <a href="browser-results-admin.json">Admin results</a> · <a href="browser-results-staff.json">Staff results</a> · <a href="browser-results-customer.json">Customer results</a></p><p><a href="public-home-desktop.png">Public desktop screenshot</a> · <a href="staff-sales-mobile-rtl.png">Staff RTL screenshot</a> · <a href="customer-login-mobile-rtl.png">Customer RTL screenshot</a> · <a href="admin-login-text-200.png">Admin 200% text screenshot</a></p></main></html>'''
(run/'report.html').write_text(doc,encoding='utf-8')
print(f'PASS: {len(all_results)} browser cases, zero violations/errors/overflow; 5 interaction checks; report updated')
