import json
import re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

run = Path(__file__).resolve().parent
origins = {n:json.loads((run/f'origin-{n}.json').read_text()) for n in ('public','admin','staff','customer')}
results = []
def route_request(route):
    u = urlparse(route.request.url)
    if u.hostname not in ('127.0.0.1','localhost'): return route.abort()
    if u.path.startswith('/customer-api/'): return route.fulfill(json={'data':{'items':[],'nextOffset':None},'requestId':'interaction-fixture'})
    if u.path.startswith('/staff-api/'): return route.fulfill(status=401,json={'error':{'code':'UNAUTHENTICATED'}})
    if u.path.startswith('/api/'):
        return route.fulfill(json={} if any(s in u.path for s in ('settings','csrf','session')) else [])
    route.continue_()

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    try:
        context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        context.route('**/*',route_request)
        page=context.new_page()
        page.goto(origins['admin']+'/admin/',wait_until='networkidle')
        password=page.get_by_label('Password',exact=True)
        password.fill('Fictional-only-no-submission')
        toggle=page.get_by_role('button',name='Show password',exact=True)
        bounds=toggle.bounding_box()
        assert bounds['width']>=44 and bounds['height']>=44,bounds
        toggle.focus()
        page.keyboard.press('Enter')
        expect(password).to_have_attribute('type','text')
        expect(page.get_by_role('button',name='Hide password')).to_have_attribute('aria-pressed','true')
        page.keyboard.press('Enter')
        expect(password).to_have_attribute('type','password')
        expect(password).to_have_value('Fictional-only-no-submission')
        assert float(password.evaluate("e=>parseFloat(getComputedStyle(e).paddingInlineEnd)"))>=46
        results.append({'check':'Admin password target, keyboard toggle, preserved value and text clearance','status':'passed','hitArea':bounds})
        for app,path in [('admin','/admin/'),('staff','/sales/?preview=1')]:
            page.goto(origins[app]+path,wait_until='domcontentloaded')
            page.wait_for_function("document.documentElement.dataset.attaieDashboard==='true'")
            tokens=page.evaluate("""() => {let s=getComputedStyle(document.documentElement);return {blue:s.getPropertyValue('--ap-primary').trim(),green:s.getPropertyValue('--ap-positive').trim(),onPrimary:s.getPropertyValue('--ap-on-primary').trim()}}""")
            assert tokens=={'blue':'#0072BC','green':'#14A850','onPrimary':'#FFFFFF'},tokens
            results.append({'check':app+' dashboard canonical palette','status':'passed','tokens':tokens})
        page.goto(origins['public'],wait_until='networkidle')
        menu=page.get_by_role('button',name='Open menu',exact=True)
        menu.focus()
        page.keyboard.press('Enter')
        expect(page.get_by_role('button',name='Close menu',exact=True)).to_have_attribute('aria-expanded','true')
        expect(page.locator('#site-navbar-mobile')).to_be_visible()
        switch=page.get_by_role('button',name=re.compile('Switch language'))
        expect(switch).to_be_visible()
        switch.click()
        expect(page.locator('html')).to_have_attribute('dir','rtl')
        results.append({'check':'Public mobile menu keyboard activation and Dari/RTL switch','status':'passed'})
        page.goto(origins['customer']+'/customer/login',wait_until='networkidle')
        page.get_by_role('button',name=re.compile('Language')).click()
        expect(page.locator('html')).to_have_attribute('dir','rtl')
        page.get_by_label('نشانی ایمیل').fill('fictional@example.test')
        results.append({'check':'Customer language switch and labeled input in RTL','status':'passed'})
        context.close()
    finally:
        browser.close()
(run/'interactions.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
print(f'PASS: {len(results)} browser interaction checks')
