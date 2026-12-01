import io
import json
import tarfile
import sys
import urllib.request
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

run = Path(__file__).resolve().parent
origins = {name: json.loads((run / f'origin-{name}.json').read_text()) for name in ('public', 'admin', 'staff', 'customer')}
metadata = json.load(urllib.request.urlopen('https://registry.npmjs.org/axe-core/latest', timeout=30))
archive = urllib.request.urlopen(metadata['dist']['tarball'], timeout=30).read()
with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as package:
    axe = package.extractfile('package/axe.min.js').read().decode()
(run / 'axe-version.json').write_text(json.dumps({'version': metadata['version'], 'source': metadata['dist']['tarball']}))

routes = [
    ('public', '/', 'home'), ('public', '/properties', 'properties'), ('public', '/contact', 'contact'),
    ('admin', '/admin/', 'login'),
    ('staff', '/callcenter/', 'login'), ('staff', '/callcenter/?preview=1', 'callcenter'),
    ('staff', '/sales/?preview=1', 'sales'), ('staff', '/management/?preview=1', 'management'),
    ('customer', '/customer/', 'home'), ('customer', '/customer/login', 'login'), ('customer', '/customer/search', 'search'),
]
if len(sys.argv) > 1:
    routes = [route for route in routes if route[0] == sys.argv[1]]
result_file = 'browser-results' + ('-' + sys.argv[1] if len(sys.argv) > 1 else '') + '.json'
variants = [
    ('desktop', 1440, 1000, 'en', 'light', 100),
    ('mobile', 390, 844, 'en', 'light', 100),
    ('mobile-rtl', 390, 844, 'fa', 'light', 100),
    ('mobile-dark', 390, 844, 'en', 'dark', 100),
    ('text-200', 320, 900, 'en', 'light', 200),
]
if len(sys.argv) > 2:
    variants = [variant for variant in variants if variant[0] == sys.argv[2]]
    result_file = result_file.replace('.json', '-' + sys.argv[2] + '.json')
results = []
with sync_playwright() as p:
    print('Launching bundled Chromium', flush=True)
    browser = p.chromium.launch(headless=True, timeout=15000)
    try:
        for app, route, name in routes:
            for variant, width, height, language, scheme, scale in variants:
                print(f'Checking {app} {name} {variant}', flush=True)
                context = browser.new_context(viewport={'width': width, 'height': height}, color_scheme=scheme, reduced_motion='reduce', is_mobile=width < 700 and scale == 100, has_touch=width < 700)
                page = context.new_page()
                page.set_default_timeout(20000)
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                context.add_init_script(f"localStorage.setItem('lang', '{language}'); localStorage.setItem('staff-language', '{language}'); localStorage.setItem('attaie-customer-language', '{language}');")
                def intercept(request):
                    parsed = urlparse(request.request.url)
                    if parsed.hostname not in ('127.0.0.1', 'localhost'):
                        return request.abort()
                    if parsed.path.startswith('/customer-api/'):
                        return request.fulfill(json={'data': {'items': [], 'nextOffset': None}, 'requestId': 'local-design-audit'})
                    if parsed.path.startswith('/staff-api/'):
                        return request.fulfill(status=401, json={'error': {'message': 'Local audit: unauthenticated', 'code': 'UNAUTHENTICATED'}})
                    if parsed.path.startswith('/api/'):
                        if 'visual-config' in parsed.path:
                            return request.fulfill(json={'version': 1, 'projects': [], 'landing': {}})
                        if 'settings' in parsed.path or 'session' in parsed.path or 'csrf' in parsed.path:
                            return request.fulfill(json={})
                        return request.fulfill(json=[])
                    return request.continue_()
                context.route('**/*', intercept)
                record = {'app': app, 'route': route, 'name': name, 'variant': variant, 'width': width, 'languageRequested': language, 'colorScheme': scheme, 'textScalePercent': scale}
                try:
                    page.goto(origins[app] + route, wait_until='domcontentloaded', timeout=20000)
                    try:
                        page.wait_for_load_state('networkidle', timeout=10000)
                    except Exception:
                        record['networkIdle'] = 'not reached within 10 seconds'
                    page.locator('#root').wait_for()
                    page.wait_for_function('document.body.innerText.length > 80')
                    print('Rendered; running axe', flush=True)
                    if scale == 200:
                        page.add_style_tag(content='html { font-size: 200% !important; }')
                    if app == 'admin' and language == 'fa':
                        page.evaluate("document.documentElement.dir = 'rtl'")
                    # Reveal sections whose motion is activated by entering the viewport.
                    # Otherwise axe and screenshots can miss transparent content below the fold.
                    page.evaluate("""async () => {
                      await document.fonts.ready;
                      for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight*.8){
                        window.scrollTo(0,y);
                        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                      }
                      window.scrollTo(0,0);
                      await new Promise(r=>setTimeout(r,700));
                    }""")
                    page.add_script_tag(content=axe)
                    record['axe'] = page.evaluate("""async () => {
                      const r = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}});
                      return {passes: r.passes.length, incomplete: r.incomplete.map(x => ({id:x.id,nodes:x.nodes.length})), violations:r.violations.map(x=>({id:x.id,impact:x.impact,description:x.description,help:x.help,helpUrl:x.helpUrl,nodes:x.nodes.map(n=>({target:n.target,html:n.html,failureSummary:n.failureSummary,any:n.any.map(c=>({id:c.id,data:c.data}))}))}))};
                    }""")
                    record['layout'] = page.evaluate("""() => {
                      const visible = e => {const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
                      const controls=[...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button]')].filter(visible);
                      return {title:document.title,language:document.documentElement.lang,dir:document.documentElement.dir,bodyTextLength:document.body.innerText.length,viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,scrollBehavior:getComputedStyle(document.documentElement).scrollBehavior,headings:[...document.querySelectorAll('h1,h2')].filter(visible).map(x=>x.innerText).slice(0,12),smallTargets:controls.filter(e=>{let r=e.getBoundingClientRect();return r.width<43.9||r.height<43.9}).slice(0,30).map(e=>{let r=e.getBoundingClientRect();return {tag:e.tagName,label:e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||e.getAttribute('name'),class:e.className,width:r.width,height:r.height,html:e.outerHTML.slice(0,500)}}),activeAnimations:document.getAnimations().filter(a=>a.playState==='running').map(a=>({target:a.effect?.target?.className,duration:a.effect?.getTiming().duration})).slice(0,10)};
                    }""")
                    record['overflowingElements'] = page.evaluate("""width => [...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&(r.right>width+2||r.left < -2)}).slice(-25).map(e=>({tag:e.tagName,class:e.className,text:e.innerText?.slice(0,65),width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right}))""", width) if record['layout']['scrollWidth'] > width else []
                    record['focusSamples'] = []
                    record['overflowContents'] = page.evaluate("""() => [...document.querySelectorAll('body *')].filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).overflowX==='visible').map(e=>({tag:e.tagName,class:e.className,client:e.clientWidth,scroll:e.scrollWidth,x:e.getBoundingClientRect().x,text:e.innerText?.slice(0,80)})).slice(-20)""") if record['layout']['scrollWidth'] > width else []
                    for _ in range(6):
                        page.keyboard.press('Tab')
                        record['focusSamples'].append(page.evaluate("""() => {const e=document.activeElement,s=getComputedStyle(e);return {tag:e.tagName,label:e.getAttribute('aria-label')||e.innerText?.slice(0,70),outline:s.outline,boxShadow:s.boxShadow}}"""))
                    if variant in ('desktop', 'mobile-rtl', 'text-200'):
                        shot = f'{app}-{name}-{variant}.png'
                        page.screenshot(path=str(run / shot), full_page=True, timeout=20000)
                        record['screenshot'] = shot
                except Exception as error:
                    record['error'] = str(error)
                finally:
                    record['javascriptErrors'] = errors
                    results.append(record)
                    (run / result_file).write_text(json.dumps({'axeVersion': metadata['version'], 'results': results}, indent=2, ensure_ascii=False), encoding='utf-8')
                    violations = [v['id'] for v in record.get('axe', {}).get('violations', [])]
                    print(f'{app} {name} {variant}: {len(violations)} rules, overflow={record.get("layout", {}).get("scrollWidth", 0) > width}, error={record.get("error", "none")[:90]}', flush=True)
                    context.close()
    finally:
        browser.close()
