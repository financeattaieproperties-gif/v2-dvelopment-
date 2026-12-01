import html
import json
from pathlib import Path

run = Path(__file__).resolve().parent
root = run.parents[2]
scans = [json.loads((run / f'modern-{name}.json').read_text(encoding='utf-8-sig')) for name in ('public', 'admin', 'staff', 'customer', 'shared')]
findings = [
    {'id': 'MW-01', 'severity': 'defect', 'file': 'src/components/chat/CustomerChatWidget.tsx', 'line': 353, 'rule': 'Respect input-method composition', 'finding': 'The textarea Enter handler sends the message without checking native composition state. Confirming an IME candidate can trigger sending before composition is finished.', 'fix': 'Before the Enter branch, return when e.nativeEvent.isComposing or e.nativeEvent.keyCode === 229. Preserve Shift+Enter and the explicit Send button.', 'evidence': 'Source verified; physical IME behavior not tested.'},
    {'id': 'MW-02', 'severity': 'defect', 'file': 'admin-panel/src/pages/ChatInbox.tsx', 'line': 1262, 'rule': 'Respect input-method composition', 'finding': 'The staff reply textarea has the same unguarded Enter-to-send handler.', 'fix': 'Add the native composition and keyCode 229 guard before handling Enter. Verify ordinary Enter, Shift+Enter, composition confirmation, and the Send button.', 'evidence': 'Source verified; physical IME behavior not tested.'},
    {'id': 'MW-03', 'severity': 'defect', 'file': 'admin-panel/src/components/SeoContentManagementPanel.tsx', 'line': 367, 'rule': 'Respect input-method composition', 'finding': 'The keyword input calls handleAdd on any Enter keydown. IME confirmation can prematurely add a partial keyword.', 'fix': 'Apply the same composition guard before preventDefault and handleAdd.', 'evidence': 'Source verified; keyword submission not exercised in the browser.'},
    {'id': 'AD-01', 'severity': 'accessibility concern', 'file': 'admin-panel/src/pages/Login.tsx', 'line': 56, 'rule': '44px hit area for touch controls', 'finding': 'S.passwordToggle sets width and height to 32px; the login button at line 375 uses that style. No expanded hit-area rule was identified in the reviewed admin stylesheet.', 'fix': 'Increase the hit area to at least 44 by 44 CSS pixels on touch screens and adjust input end padding so the control does not cover password text. Keep the icon compact.', 'evidence': 'Source dimensions verified. Final rendered hit area and spacing remain unmeasured. This is an Apple touch-usability concern, not an automatic WCAG 2.5.8 failure; 32px exceeds that criterion’s default 24px minimum.'},
    {'id': 'AD-02', 'severity': 'project standard drift', 'file': 'packages/customer-design-system/styles.css', 'line': 6, 'rule': 'Consistent semantic tokens within the existing brand', 'finding': 'The architectural selector replaces the canonical dashboard aliases with blue #298FCE and green #19A64F. AGENTS.md requires dashboard blue #0072BC and green #14A850. This stylesheet is imported by the admin and staff entry points.', 'fix': 'Resolve the shared-token override against the owner’s required dashboard palette. Scope public/customer variations separately if intended, and measure contrast before accepting a change.', 'evidence': 'Token definitions, alias assignments, entry-point imports, and the current AGENTS.md rule were checked. No color contrast pass or failure is claimed.'},
]
kept = [
    {'file': 'src/components/project/FloorPlanSelector.tsx', 'line': 31, 'decision': 'Keep copy-then-sort. Public tsconfig target is ES2017; the scan rubric explicitly excludes pre-ES2023 targets. Do not adopt toSorted without a reviewed runtime-support policy.'},
    {'file': 'apps/customer/src/listings.tsx', 'line': 34, 'decision': 'Keep slice-then-sort. Customer tsconfig target is ES2022. The current immutable behavior is correct; this is not a verified defect.'},
]
checklist = [
    ('A — Accessibility and safety', 'Not passed / incomplete', '32px password-toggle source concern. Shared focus-visible and reduced-motion rules exist, and sampled form fields have labels. Contrast, keyboard traversal, 200% text, target spacing, media captions, and accessibility preferences were not validated in rendered UI.'),
    ('B — Typography', 'Not assessed visually', 'Existing bilingual fonts were preserved. Native SF typography and licensing rules were not imposed on this branded web product.'),
    ('C — Color', 'Source drift found', 'Shared dashboard token overrides differ from the explicit project palette. Contrast requires rendering and measurement. The required light dashboard design is not classified as a dark-mode defect.'),
    ('D — Materials and layout', 'Incomplete', 'No redesign was applied. Safe areas, RTL reflow, resizing, and material fallback behavior need browser/device checks.'),
    ('E — Components and patterns', 'Targeted source review only', 'Reviewed chat inputs, login controls, customer navigation, and floor-plan selection. Loading/error/empty-state usability and modal focus have not been certified.'),
    ('F — Inputs', 'Three source defects', 'Modern Web Guidance identified three unguarded custom Enter handlers. Native form submission and SVG button keyboard handlers were not treated as the same defect.'),
    ('G — Platform fit', 'Web scope only', 'Native Android, iOS, macOS, Electron runtime behavior, VoiceOver, and physical-device behavior were outside this run.'),
    ('H — Voice and content', 'Sampled only', 'English/Dari resources and RTL foundations were retained. No complete translation or editorial audit was performed.'),
]
summary = {
    'date': '2026-12-01', 'project': str(root), 'mode': 'Combined source audit; browser verification incomplete',
    'skills': ['modern-web-guidance', 'apple-design'], 'scannedFiles': sum(s['scannedFileCount'] for s in scans),
    'rawScannerFindings': sum(s['totalFindings'] for s in scans), 'confirmedModernWebSourceDefects': 3,
    'appleDesignSourceConcerns': 2, 'findings': findings, 'keptCompatibilityPatterns': kept,
    'baseline': 'PASS: 84 saved files; deployment/baselines/2026-11-30-api-recovery',
    'browser': 'Four local Vite targets were started with environment-file loading disabled. All four direct HTTP probes timed out. One recorded Playwright navigation timed out after 45 seconds before axe could run. The batch was stopped; no rendered accessibility pass, screenshot review, or responsive result is claimed.',
    'boundaries': 'No application source, API, schema, credentials, deployed files, or database records were changed. Existing unrelated local changes were preserved. Only audit helpers and evidence were added to this run directory.',
}
(run / 'report.json').write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding='utf-8')
esc = html.escape
def source_link(item):
    return f'<a href="{(root / item["file"]).as_uri()}">{esc(item["file"])}:{item["line"]}</a>'
cards = ''.join(f'<article><p class="tag">{esc(f["id"])} · {esc(f["severity"])}</p><h3>{esc(f["rule"])}</h3><p>{source_link(f)}</p><p>{esc(f["finding"])}</p><p><strong>Fix:</strong> {esc(f["fix"])}</p><p class="muted">{esc(f["evidence"])}</p></article>' for f in findings)
scan_rows = ''.join(f'<tr><td>{esc(s["targetDir"])}</td><td>{s["scannedFileCount"]}</td><td>{s["totalFindings"]}</td></tr>' for s in scans)
sections = ''.join(f'<tr><td>{esc(name)}</td><td>{esc(status)}</td><td>{esc(note)}</td></tr>' for name, status, note in checklist)
kept_html = ''.join(f'<li>{source_link(k)} — {esc(k["decision"])}</li>' for k in kept)
document = f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V2 · Modern Web Guidance and Apple Design review</title>
<style>body{{font:16px/1.65 system-ui,sans-serif;margin:0;background:#F8FAFC;color:#1E293B}}main{{max-width:1080px;margin:auto;padding:40px 20px}}h1{{font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.2}}h2{{margin-top:40px}}a{{color:#005E9B;overflow-wrap:anywhere}}article,.notice{{padding:20px;background:white;border:1px solid #E2E8F0;border-radius:12px;margin:16px 0}}.notice{{border-inline-start:5px solid #B45309}}.tag{{color:#005E9B;font-weight:700;font-size:.9rem}}.muted{{color:#475569}}table{{border-collapse:collapse;width:100%;background:white}}th,td{{padding:12px;text-align:start;vertical-align:top;border:1px solid #E2E8F0}}.scroll{{overflow:auto}}:focus-visible{{outline:3px solid #0072BC;outline-offset:3px}}li{{margin:12px 0}}</style>
<main><p class="tag">ATTAIE PROPERTIES V2 · 1 DECEMBER 2026</p><h1>Modern Web Guidance + Apple Design</h1><p>Combined source audit of the public website, Website Admin, staff workspaces, customer web app, and shared UI code.</p>
<div class="notice"><strong>Source review completed; browser verification incomplete.</strong><p>{esc(summary['browser'])}</p></div>
<p><strong>236 files scanned · 3 confirmed input-handling defects · 2 design source concerns · 2 compatibility patterns retained.</strong></p>
<h2>Modern Web Guidance</h2><div class="scroll"><table><thead><tr><th>Source</th><th>Files scanned</th><th>Raw flags</th></tr></thead><tbody>{scan_rows}</tbody></table></div><p>The deterministic scan covers 38 guides and 52 rules, approximately 20% of the guidance corpus. Zero flags is not a general accessibility or modernization pass. Retrieved and reviewed: IME-safe Enter submission, accessibility, and form-factor adaptation.</p>
<h2>Findings and concrete fixes</h2>{cards}<h2>Compatibility patterns retained</h2><ul>{kept_html}</ul>
<h2>Apple Design checklist</h2><p>Applied as a web usability and consistency review within the existing V2 brand. Apple-native fonts, Liquid Glass, native type scales, and a new dark dashboard theme were not treated as project requirements.</p><div class="scroll"><table><thead><tr><th>Area</th><th>Result</th><th>Evidence and limits</th></tr></thead><tbody>{sections}</tbody></table></div>
<h2>Validation and boundaries</h2><p>{esc(summary['baseline'])}. The baseline check does not verify hosted state.</p><p>{esc(summary['boundaries'])}</p>
<h2>Recommended next work</h2><ol><li>Fix and test the three composition-sensitive Enter handlers, including Safari’s keyCode 229 fallback.</li><li>Expand the password-toggle touch target and resolve dashboard palette drift.</li><li>Restore a responsive local preview, then run axe, keyboard, English/Dari, 320px reflow, 200% text, reduced-motion, and actual iOS/Safari checks before claiming UI compliance.</li></ol>
<h2>Evidence</h2><p><a href="report.json">Structured findings</a> · <a href="modern-public.json">Public scan</a> · <a href="modern-admin.json">Admin scan</a> · <a href="modern-staff.json">Staff scan</a> · <a href="modern-customer.json">Customer scan</a> · <a href="modern-shared.json">Shared scan</a> · <a href="browser-results.json">Partial browser attempt</a></p></main></html>'''
(run / 'report.html').write_text(document, encoding='utf-8')
print(f'Report written. {summary["scannedFiles"]} scanned files; {len(findings)} findings/concerns; browser verification incomplete.')
