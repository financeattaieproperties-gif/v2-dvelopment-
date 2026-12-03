/** Local production-client UI regression checks. All APIs/auth are fictional fixtures.
 * Never use this harness to claim hosted API, Firebase, database or native readiness.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'test-results/unslop-fixes-20261130');
const dist = path.join(root, process.argv.includes('--public-assets') ? 'public' : 'dist');
await fs.mkdir(out, { recursive: true });
const fixturePath = path.join(root, 'tests/staff/fixtures/preview-client.ts');
const fixtureModule = { exports: {} };
const fixtureCode = ts.transpileModule(await fs.readFile(fixturePath, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
new Function('require', 'module', 'exports', fixtureCode)(createRequire(fixturePath), fixtureModule, fixtureModule.exports);
const { previewClient } = fixtureModule.exports;
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const panels = ['admin', 'customer', 'ceo', 'management', 'callcenter', 'sales', 'sales-leader', 'finance', 'marketing', 'engineering'];
// Fulfill production files directly in the isolated browser. No TCP server is needed.
const origin = 'http://127.0.0.1:31887';
async function productionFile(route) {
  try {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    let target = path.resolve(dist, '.' + pathname);
    if (!target.startsWith(dist + path.sep) && target !== dist) return route.fulfill({ status: 403, body: 'Forbidden' });
    const stat = await fs.stat(target).catch(() => null);
    if (stat?.isDirectory()) target = path.join(target, 'index.html');
    if (!stat && !path.extname(pathname)) target = path.join(dist, panels.includes(pathname.split('/')[1]) ? pathname.split('/')[1] : '', 'index.html');
    const data = await fs.readFile(target);
    return route.fulfill({ status: 200, contentType: mime[path.extname(target)] || 'application/octet-stream', headers: { 'Cache-Control': 'no-store' }, body: data });
  } catch { return route.fulfill({ status: 404, body: 'Not found' }); }
}
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const results = [];
const cases = [];
const mutations = [];
const unexpected = [];
const selectedCases = process.argv.find(value => value.startsWith('--filter='))?.slice(9);
const now = new Date();
const visitDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-15`;
const property = { id: 9001, serial_number: 'QA-9001', title: 'Fictional apartment in Karte Se', price: 95000, location: 'Karte Se, Kabul', beds: 2, baths: 1, area: 110, floor: 2, status: 'available', type: 'Apartment', listing_type: 'sale', image_url: '/logo.png', gallery_images: ['/logo.png'], video_url: null, floor_plan_url: null, description: 'Fictional property for isolated UI regression checks.', created_at: now.toISOString() };
const project = { id: 9002, name: 'Fictional QA development', location: 'Karte Se, Kabul', status: 'In Progress', delivery_date: null, available_units: 1, total_units: 1, image_url: '/logo.png', gallery_images: [], video_url: null, masterplan_image: null, description: 'Published description of a fictional development.', created_at: now.toISOString() };
const unit = { id: 9901, project_id: project.id, project_name: project.name, unit_number: '201', floor: 2, beds: 2, baths: 1, area: 110, price: 95000, currency: 'USD', status: 'available', title: 'Fictional recorded apartment 201', description: 'Recorded description only.', image_url: null, gallery_images: [], technical_plan_url: null, furnished_plan_url: null, video_url: null };
const agent = { id: 9001, name: 'Fictional QA Advisor', role: 'Property advisor', background: 'Kabul property enquiries', portrait_url: '', phone: '+93700000000', whatsapp: '+93700000000', email: 'advisor@example.test', published: true };
const branch = { id: 9005, name: 'Fictional QA Branch', address: 'Fictional address in Karte Se, Kabul', phone: '+93700000000', email: 'branch@example.test' };
const visits = Array.from({ length: 5 }, (_, n) => ({ id: n + 1, listing_name: `QA property ${n + 1}`, name: `Fictional visitor ${n + 1}`, phone: '+93700000000', email: 'visitor@example.test', requested_at: `${visitDay}T10:00:00Z`, status: 'pending', staff_note: null, created_at: now.toISOString(), events: [] }));
const inquiry = { id: 'qa-inquiry', listingId: 'qa-listing', listingTitle: 'Fictional listing', senderName: 'Fictional visitor', senderPhone: '+93700000000', message: 'Is a visit possible?', status: 'new', direction: 'received', createdAt: now.toISOString(), updatedAt: now.toISOString(), messages: { items: [{ id: 'qa-message', direction: 'buyer', message: 'Is a visit possible?', createdAt: now.toISOString() }], nextOffset: null } };
const listing = { id: 'qa-listing', version: 1, status: 'draft', titleEn: 'Fictional listing', titleDa: 'اعلان آزمایشی', descriptionEn: '', descriptionDa: '', cityEn: 'Kabul', cityDa: 'کابل', districtEn: 'Karte Se', districtDa: 'کارته سه', category: 'apartment', dealType: 'sale', price: '95000', currency: 'USD', areaSqm: '110', beds: 2, baths: 1, floor: 2, photoIds: [], createdAt: now.toISOString(), updatedAt: now.toISOString() };
const json = (route, data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
const check = (name, fn) => cases.push({ name, fn });
const pageErrors = new WeakMap();

async function makeContext(state = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  context.setDefaultTimeout(6000);
  const staff = previewClient(true, state.role || 'ceo');
  const preferences = { language: state.language || 'en', notificationsEnabled: true };
  const profile = { uid: 'qa-customer', fullName: 'Fictional QA Customer', phone: '+93700000000', email: 'customer@example.test', emailVerified: false, accountType: state.accountType || 'individual', policy: { free: true, individualActiveLimit: 3, intakeConfigured: true } };
  await context.addInitScript(({ language }) => {
    if (location.protocol !== 'http:' || location.hostname !== '127.0.0.1') return;
    localStorage.setItem('lang', language);
    localStorage.setItem('staff-language', language);
    localStorage.setItem('attaie-customer-language', language);
    sessionStorage.setItem('admin_logged_in', 'true');
    sessionStorage.setItem('admin_csrf_token', 'fictional-qa-csrf');
  }, { language: state.language || 'en' });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const p = url.pathname;
    if (p.endsWith('/chat-service.php')) return json(route, { conversations: [], messages: [] });
    if (p === '/visual-config/read.php') return json(route, { schemaVersion: 1, revision: 'fictional-qa', projects: {}, landingHero: { imageUrl: null, focalPoint: { x: 0.5, y: 0.5 } } });
    if (url.hostname === 'identitytoolkit.googleapis.com') {
      const stamp = Math.floor(Date.now() / 1000);
      const token = `${Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')}.${Buffer.from(JSON.stringify({ iss: 'https://securetoken.google.com/qa', aud: 'qa', sub: 'qa-customer', user_id: 'qa-customer', email: profile.email, email_verified: false, iat: stamp, exp: stamp + 3600, auth_time: stamp, firebase: { sign_in_provider: 'password', identities: { email: [profile.email] } } })).toString('base64url')}.fixture`;
      if (p.includes('accounts:signInWithPassword')) return json(route, { localId: profile.uid, email: profile.email, idToken: token, refreshToken: 'fictional-refresh', expiresIn: '3600', registered: true });
      if (p.includes('accounts:lookup')) return json(route, { users: [{ localId: profile.uid, email: profile.email, emailVerified: false, providerUserInfo: [{ providerId: 'password', email: profile.email, federatedId: profile.email }], passwordUpdatedAt: Date.now(), validSince: String(stamp), createdAt: String(Date.now()), lastLoginAt: String(Date.now()) }] });
      return json(route, {});
    }
    if (p.includes('/staff-api/v1/')) {
      const tail = p.split('/staff-api/v1/')[1];
      if (request.method() !== 'GET') { unexpected.push({ path: p, method: request.method() }); return json(route, { error: { message: 'Mutations disabled in UI harness' } }, 403); }
      if (tail === 'session') return json(route, { data: await staff.session() });
      if (tail === 'dashboard') {
        const data = await staff.load(url.searchParams.get('view') || 'overview');
        if (state.empty) for (const key of ['leads', 'followups', 'tasks', 'customers', 'hrContracts', 'financeDeposits', 'marketingEntries', 'engineeringDeliverables', 'submissions']) data[key] = [];
        return json(route, { data });
      }
      if (tail === 'staff') return json(route, { data: (await staff.load('overview')).assignees });
      return json(route, { data: { items: [], nextOffset: null } });
    }
    if (p.includes('/customer-api/v1/')) {
      const tail = p.split('/customer-api/v1/')[1];
      if (request.method() !== 'GET') {
        mutations.push({ path: p, method: request.method() });
        if (tail === 'profile' && request.method() === 'PUT') return json(route, { data: Object.assign(profile, request.postDataJSON()) });
        if (tail === 'preferences' && request.method() === 'PUT') return json(route, { data: Object.assign(preferences, request.postDataJSON()) });
        unexpected.push({ path: p, method: request.method() });
        return json(route, { error: { code: 'QA_MUTATION_DISABLED' } }, 403);
      }
      if (tail === 'profile') return json(route, { data: profile });
      if (tail === 'preferences') return json(route, { data: preferences });
      if (tail === 'agency') return json(route, { data: null });
      if (tail === 'catalog/policy') return json(route, { data: profile.policy });
      if (tail === 'listings/qa-listing') return json(route, { data: listing });
      if (tail === 'inquiries/qa-inquiry') return json(route, { data: inquiry });
      return json(route, { data: { items: tail === 'listings' && state.populated ? [listing] : tail === 'inquiries' && state.populated ? [inquiry] : [], nextOffset: null } });
    }
    if (p.includes('/api/')) {
      if (request.method() !== 'GET') { unexpected.push({ path: p, method: request.method() }); return json(route, { error: 'Mutations disabled' }, 403); }
      if (p.endsWith('get-agents.php')) return state.agentError ? json(route, { error: 'Directory unavailable' }, 503) : json(route, state.populated ? [agent] : []);
      if (p.endsWith('get-agent.php')) return json(route, agent);
      if (p.endsWith('get-branches.php') || p.endsWith('/admin/branches.php')) return json(route, state.branch ? [branch] : []);
      if (p.endsWith('get-project.php')) return json(route, { ...project, total_units: state.mixedUnits ? 4 : 1 });
      if (p.endsWith('get-projects.php') || p.endsWith('/admin/projects.php')) return json(route, state.project ? [{ ...project, total_units: state.mixedUnits ? 4 : 1 }] : []);
      if (p.endsWith('get-project-units.php')) {
        const items = !state.project ? [] : state.mixedUnits ? ['sold', 'rented', 'available', 'reserved'].map((status, index) => ({ ...unit, id: unit.id + index, unit_number: String(201 + index), status })) : [{ ...unit, currency: state.unitCurrency || unit.currency }];
        return state.unitError ? json(route, { error: 'Fixture inventory unavailable' }, 503) : json(route, { items, page: 1, limit: 100, total: items.length, has_more: false });
      }
      if (p.endsWith('properties.php') || p.endsWith('get-properties.php')) return json(route, state.populated ? [property] : []);
      if (p.endsWith('property.php') || p.endsWith('get-property.php')) return json(route, property);
      if (p.endsWith('visit-requests.php')) return json(route, state.empty ? [] : visits);
      if (p.endsWith('leads.php')) return json(route, state.attributed ? [{ id: 1, source: 'website', created_at: now.toISOString(), name: 'QA customer', phone: '+93700000000' }, { id: 2, source: 'unknown', created_at: now.toISOString(), name: 'QA customer 2', phone: '+93700000000' }] : []);
      if (/settings|seo|csrf|sitemap/.test(p)) return json(route, p.includes('csrf') ? { token: 'fictional-qa-csrf' } : {});
      if (p.includes('chat')) return json(route, { conversations: [], messages: [], data: [] });
      return json(route, []);
    }
    if (url.origin !== origin) {
      if (request.resourceType() === 'image') return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#e2e8f0"/></svg>' });
      return route.abort();
    }
    return productionFile(route);
  });
  context.on('page', page => {
    const errors = [];
    pageErrors.set(page, errors);
    page.on('pageerror', e => errors.push(e.message));
  });
  return context;
}

async function settled(page, route, width = 1440) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });
  await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(180);
}

async function capture(page, name, screenshot = true) {
  await page.waitForFunction(() => (document.body?.innerText.length || 0) > 30);
  if (screenshot) {
    // Visit each region so lazy images and once-only viewport entrances settle.
    await page.evaluate(async () => {
      const height = Math.min(document.documentElement.scrollHeight, 24000);
      for (let top = 0; top < height; top += Math.max(400, innerHeight * 0.8)) {
        window.scrollTo({ top, behavior: 'instant' });
        await new Promise(resolve => setTimeout(resolve, 70));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      await document.fonts.ready;
    });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(250);
  }
  const measurements = await page.evaluate(() => ({
    width: innerWidth, scrollWidth: document.documentElement.scrollWidth, dir: document.documentElement.dir,
    text: document.body.innerText,
    arabicTracking: Array.from(document.querySelectorAll('h1,h2,h3,label,button,a,small')).filter(e => /[\u0600-\u06ff]/.test(e.textContent || '') && e.getClientRects().length && !['normal', '0px'].includes(getComputedStyle(e).letterSpacing)).slice(0, 8).map(e => ({ text: e.textContent?.slice(0, 80), tracking: getComputedStyle(e).letterSpacing })),
  }));
  if (screenshot) await page.screenshot({ path: path.join(out, name + '.png'), fullPage: true });
  assert.ok(measurements.text.length > 30, 'Rendered page has meaningful content');
  assert.ok(measurements.scrollWidth <= measurements.width + 1, `Document overflow: ${measurements.scrollWidth} > ${measurements.width}`);
  assert.deepEqual(pageErrors.get(page), [], 'No uncaught page errors');
  return measurements;
}

for (const width of [1440, 375]) for (const route of ['/', '/properties', '/projects', '/about', '/contact', '/agents', '/careers']) check(`public ${route} ${width} English empty`, async () => {
  const ctx = await makeContext(); const page = await ctx.newPage();
  try { await settled(page, route, width); const view = await capture(page, `public-${route.slice(1) || 'home'}-${width}`); if (route === '/agents') assert.doesNotMatch(view.text, /Verified Senior Advisor|Verified Specialist|Ahmad Farid|Mohammad Haroon/); if (route === '/about') assert.doesNotMatch(view.text, /500\+|1,200\+/); }
  finally { await ctx.close(); }
});
for (const route of ['/about', '/contact', '/agents']) check(`public ${route} Dari mobile`, async () => {
  const ctx = await makeContext({ language: 'fa', populated: true }); const page = await ctx.newPage();
  try { await settled(page, route, 390); const view = await capture(page, `public-${route.slice(1)}-rtl`); assert.equal(view.dir, 'rtl'); assert.deepEqual(view.arabicTracking, []); assert.ok(await page.locator('footer bdi[dir="ltr"]').filter({ hasText: '+93 782 222 279' }).count() > 0, 'Footer phone is isolated from surrounding Dari'); if (route === '/agents') assert.doesNotMatch(view.text, /Meet Our Team|Verified Senior Advisor|Our Advisors/); }
  finally { await ctx.close(); }
});
check('agents outage remains an error with retry rather than fictional people', async () => {
  const ctx = await makeContext({ agentError: true }); const page = await ctx.newPage();
  try { await settled(page, '/agents'); const view = await capture(page, 'agents-outage'); assert.match(view.text, /try again|retry|unavailable|could not|couldn.t/i); assert.doesNotMatch(view.text, /Verified Senior Advisor|Verified Specialist/); }
  finally { await ctx.close(); }
});
check('published advisor uses honest identity and an isolated phone number', async () => {
  const ctx = await makeContext({ populated: true }); const page = await ctx.newPage();
  try { await settled(page, '/agents'); await page.getByText(agent.name, { exact: true }).first().waitFor(); const view = await capture(page, 'agents-populated'); assert.doesNotMatch(view.text, /Verified/); assert.ok(await page.locator('[dir="ltr"]').filter({ hasText: '+93700000000' }).count() > 0); }
  finally { await ctx.close(); }
});
check('mobile Contact supplies a working direct form anchor', async () => {
  const ctx = await makeContext(); const page = await ctx.newPage();
  try { await settled(page, '/contact', 375); const jump = page.locator('a[href^="#"]').filter({ hasText: /inquiry|enquiry|message|form/i }).first(); await jump.click(); const target = await jump.getAttribute('href'); assert.ok(await page.locator(target).isVisible()); const box = await page.locator(target).boundingBox(); assert.ok(box.y < 500, `Form scroll target y=${box.y}`); }
  finally { await ctx.close(); }
});
check('Contact empty office map never invents branches or office hours', async () => {
  const ctx = await makeContext(); const page = await ctx.newPage();
  try { await settled(page, '/contact', 375); await page.getByTestId('map-empty-state').waitFor(); const view = await capture(page, 'contact-empty-map'); assert.doesNotMatch(view.text, /Shahr-e-Naw Client Advisory Desk|Karte Char West Kabul Desk|Open Sat–Thu|Coordinates: 34\.5553/); }
  finally { await ctx.close(); }
});
check('Contact office map uses only API-backed branch content in Dari', async () => {
  const ctx = await makeContext({ language: 'fa', branch: true }); const page = await ctx.newPage();
  try { await settled(page, '/contact', 390); await page.getByText(branch.name, { exact: true }).first().waitFor(); await page.getByTestId('map-fallback-directory').waitFor(); const view = await capture(page, 'contact-real-branch-rtl'); assert.equal(view.dir, 'rtl'); assert.doesNotMatch(view.text, /Kabul Interactive Map Directory|Prime Locations in Kabul|verified listings|Shahr-e-Naw Client Advisory Desk|Karte Char West Kabul Desk/); }
  finally { await ctx.close(); }
});
check('populated properties and filter mismatch remain usable', async () => {
  const ctx = await makeContext({ populated: true }); const page = await ctx.newPage();
  try { await settled(page, '/properties'); await page.getByText(property.title, { exact: true }).first().waitFor(); await capture(page, 'properties-populated'); await settled(page, '/properties?type=Land'); const view = await capture(page, 'properties-filtered', false); assert.match(view.text, /No properties match|No matching properties|No results found/i); assert.equal(await page.getByText(property.title, { exact: true }).count(), 0); assert.ok(await page.getByRole('button', { name: /clear all/i }).first().isVisible()); }
  finally { await ctx.close(); }
});
check('mobile Home chat control never covers the property search panel', async () => {
  const ctx = await makeContext(); const page = await ctx.newPage();
  try {
    await settled(page, '/', 390);
    for (const top of [0, 160, 320, 480, 640]) {
      await page.evaluate(top => window.scrollTo(0, top), top); await page.waitForTimeout(100);
      const overlap = await page.evaluate(() => {
        const search = document.querySelector('.site-search'); const chat = document.querySelector('.public-chat-widget');
        if (!search || !chat || getComputedStyle(chat).visibility === 'hidden') return false;
        const a = search.getBoundingClientRect(); const b = chat.getBoundingClientRect();
        return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      });
      assert.equal(overlap, false, `Chat/search overlap at scroll ${top}`);
    }
  } finally { await ctx.close(); }
});
for (const [language, width] of [['en', 1440], ['fa', 390]]) check(`published project/unit without uploaded plans ${language}`, async () => {
  const ctx = await makeContext({ project: true, language }); const page = await ctx.newPage();
  try { await settled(page, `/projects/${project.id}`, width); await page.getByRole('heading', { name: project.name, exact: true }).first().waitFor(); const view = await capture(page, `project-no-plan-${language}`); assert.doesNotMatch(view.text, /Sky Penthouse|Grand Executive|Seismic-resistant|125,000/); assert.equal(await page.locator('img[src*="floorplan_technical_blueprint"], img[src*="apartment_floorplan_furnished"]').count(), 0); if (language === 'fa') assert.doesNotMatch(view.text, /Project Overview|Project Features & Amenities|Available Apartments & Units/); }
  finally { await ctx.close(); }
});
check('project inventory outage shows an error without fabricated units or prices', async () => {
  const ctx = await makeContext({ project: true, unitError: true }); const page = await ctx.newPage();
  try { await settled(page, `/projects/${project.id}`); const view = await capture(page, 'project-unit-outage'); assert.match(view.text, /retry|try again|unavailable|could not|couldn.t/i); assert.doesNotMatch(view.text, /Sky Penthouse|Grand Executive|125,000/); }
  finally { await ctx.close(); }
});
check('AFN project inventory never invents a USD floor price', async () => {
  const ctx = await makeContext({ project: true, unitCurrency: 'AFN' }); const page = await ctx.newPage();
  try { await settled(page, `/projects/${project.id}`); const view = await capture(page, 'project-afn-only'); assert.match(view.text, /AFN|؋/); assert.doesNotMatch(view.text, /\$0k\+|\$125,000/); }
  finally { await ctx.close(); }
});
check('project chart labels mixed sold and rented units truthfully', async () => {
  const ctx = await makeContext({ project: true, mixedUnits: true }); const page = await ctx.newPage();
  try { await settled(page, `/projects/${project.id}`); const chart = page.getByTestId('public-project-occupancy-chart'); await chart.waitFor(); const text = await chart.innerText(); assert.match(text, /Sold or rented/); assert.match(text, /50%/); await capture(page, 'project-mixed-occupancy'); }
  finally { await ctx.close(); }
});

const roleRoutes = { ceo: 'ceo', manager: 'management', callcenter: 'callcenter', sales: 'sales', sales_leader: 'sales-leader', finance_manager: 'finance', marketing_manager: 'marketing', videographer: 'marketing', editor: 'marketing', architect: 'engineering', graphic_designer: 'engineering', visual_designer_3d: 'engineering' };
const rolePages = { ceo: 'overview', manager: 'overview', callcenter: 'followups', sales: 'leads', sales_leader: 'leads', finance_manager: 'finance', marketing_manager: 'marketing', videographer: 'marketing', editor: 'marketing', architect: 'deliverables', graphic_designer: 'deliverables', visual_designer_3d: 'deliverables' };
async function staffWorkspace(page, role) {
  const current = page.locator(`[data-testid="nav-tab-${rolePages[role]}"][aria-current="page"]`);
  await current.waitFor({ state: 'attached' });
  const workspace = rolePages[role] === 'finance' ? 'finance-workspace' : rolePages[role] === 'marketing' ? 'marketing-workspace' : rolePages[role] === 'deliverables' ? 'engineering-workspace' : rolePages[role] === 'leads' ? 'leads-pipeline-summary-card' : null;
  if (workspace) await page.getByTestId(workspace).waitFor();
  if (rolePages[role] === 'overview') assert.ok(await page.locator('.stat-number').count() >= 4);
  assert.doesNotMatch(await page.locator('body').innerText(), /could not confirm your request|Unable to reach the staff server|Your session ended/i);
}
for (const [role, base] of Object.entries(roleRoutes)) check(`staff ${role} desktop populated`, async () => {
  const ctx = await makeContext({ role }); const page = await ctx.newPage();
  try { await settled(page, `/${base}/`); await staffWorkspace(page, role); const view = await capture(page, `staff-${role}`); assert.equal(await page.locator('input[type="password"]').count(), 0, 'Authenticated fixture reaches workspace'); assert.doesNotMatch(view.text, /Sign in to your workspace/); }
  finally { await ctx.close(); }
});
for (const [role, base] of Object.entries(roleRoutes)) check(`staff ${role} mobile populated`, async () => {
  const ctx = await makeContext({ role }); const page = await ctx.newPage();
  try { await settled(page, `/${base}/`, 375); await staffWorkspace(page, role); await capture(page, `staff-${role}-mobile`); }
  finally { await ctx.close(); }
});
check('Finance changes summary currency without combining totals or writing data', async () => {
  const ctx = await makeContext({ role: 'finance_manager' }); const page = await ctx.newPage();
  try { await settled(page, '/finance/finance'); await page.getByTestId('finance-summary-currency').selectOption('AFN'); const text = await page.getByTestId('finance-kpi-grid').innerText(); assert.match(text, /AFN/); assert.doesNotMatch(text, /USD|\$/); }
  finally { await ctx.close(); }
});
for (const [role, base, sub] of [['ceo', 'ceo', 'team'], ['finance_manager', 'finance', 'finance'], ['marketing_manager', 'marketing', 'marketing'], ['architect', 'engineering', 'deliverables']]) for (const language of ['en', 'fa']) check(`staff ${role} ${sub} mobile ${language} empty`, async () => {
  const ctx = await makeContext({ role, language, empty: true }); const page = await ctx.newPage();
  try { await settled(page, `/${base}/${sub}`, 390); const view = await capture(page, `staff-${role}-${language}-mobile`); if (language === 'fa') assert.equal(view.dir, 'rtl'); }
  finally { await ctx.close(); }
});
check('CEO Team Tasks keeps detailed roster collapsed and task action primary', async () => {
  const ctx = await makeContext({ role: 'ceo' }); const page = await ctx.newPage();
  try { await settled(page, '/ceo/team'); const assign = page.getByTestId('assign-task-btn'); await assign.waitFor(); assert.doesNotMatch(await assign.getAttribute('class'), /secondary/); assert.match(await page.getByTestId('new-entry-btn').getAttribute('class'), /secondary/); const expanded = page.getByTestId('department-roster').locator('button[aria-expanded="true"]'); assert.equal(await expanded.count(), 0); }
  finally { await ctx.close(); }
});

for (const width of [1440, 375, 768, 1024]) check(`Admin calendar ${width} keyboard navigation and all events`, async () => {
  const ctx = await makeContext(); const page = await ctx.newPage();
  try {
    await settled(page, '/admin/visits', width); await page.getByRole('button', { name: 'Calendar View' }).click();
    const grid = page.locator('.admin-calendar-grid').first(); await grid.waitFor();
    assert.equal(await grid.evaluate(e => getComputedStyle(e).display), 'grid');
    const columns = await grid.evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length); assert.equal(columns, 7);
    const event = page.getByRole('button', { name: /QA property 1/ }).first(); await event.waitFor();
    const fifth = page.getByRole('button', { name: /QA property 5/ }).first(); await fifth.waitFor();
    await fifth.focus(); assert.equal(await fifth.evaluate(e => e === document.activeElement), true);
    await page.getByRole('button', { name: /Next month/i }).focus(); await page.keyboard.press('Enter');
    assert.equal(await event.count(), 0); await page.getByRole('button', { name: /Previous month/i }).focus(); await page.keyboard.press('Enter'); await event.waitFor();
    await fifth.focus(); await page.keyboard.press('Enter'); await page.getByRole('button', { name: 'Calendar View' }).click(); await fifth.waitFor();
    await capture(page, `admin-calendar-${width}`, width === 1440 || width === 375);
  } finally { await ctx.close(); }
});
for (const attributed of [false, true]) check(`Admin Overview ${attributed ? 'unknown plus known sources' : 'zero inquiries'}`, async () => {
  const ctx = await makeContext({ attributed }); const page = await ctx.newPage();
  try { await settled(page, '/admin/overview'); const view = await capture(page, `admin-overview-${attributed ? 'populated' : 'empty'}`); assert.doesNotMatch(view.text, /100% Attributed|Primary Inbound Driver: Attaie Portal \(SEO\)/); assert.match(view.text, attributed ? /50% source recorded/ : /No inquiries/); }
  finally { await ctx.close(); }
});

for (const accountType of ['individual', 'company']) for (const language of ['en', 'fa']) check(`customer ${accountType} ${language} desktop/mobile profile saves and inquiries`, async () => {
  const ctx = await makeContext({ accountType, language, populated: true }); const page = await ctx.newPage();
  try {
    // Sign in through the real Firebase UI flow; the harness handles every auth request locally.
    await settled(page, '/customer/dashboard');
    await page.locator('input[name="email"]').fill('customer@example.test'); await page.locator('input[name="password"]').fill('fixture-password');
    await page.locator('form button[type="submit"]').click(); await page.waitForURL('**/customer/dashboard'); await page.getByText('Fictional QA Customer', { exact: true }).waitFor();
    for (const [route, width] of [['dashboard', 1440], ['profile', 1440], ['inquiries', 1440], ['dashboard', 390], ['profile', 390], ['inquiries', 390]]) {
      await settled(page, `/customer/${route}`, width); const view = await capture(page, `customer-${accountType}-${language}-${route}-${width}`); if (language === 'fa') assert.equal(view.dir, 'rtl');
      if (route === 'profile' && language === 'en') { assert.ok(await page.getByRole('button', { name: 'Save profile', exact: true }).isVisible()); assert.ok(await page.getByRole('button', { name: 'Save preferences', exact: true }).isVisible()); }
    }
    if (language === 'en') {
      await settled(page, '/customer/profile'); await page.getByRole('button', { name: 'Save profile', exact: true }).click(); await page.getByText('Profile saved.', { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Save preferences', exact: true }).click(); await page.getByText('Preferences saved.', { exact: true }).waitFor();
    }
    await settled(page, '/customer/inquiries/qa-inquiry', 390); await page.getByText('Is a visit possible?', { exact: true }).waitFor(); await capture(page, `customer-${accountType}-${language}-conversation`, false);
    await settled(page, '/customer/listings/new', 390); await capture(page, `customer-${accountType}-${language}-listing-step1`, false);
  } finally { await ctx.close(); }
});

try {
  for (const item of cases.filter(item => !selectedCases || new RegExp(selectedCases, 'i').test(item.name))) {
    const started = Date.now();
    try { await item.fn(); results.push({ name: item.name, status: 'Passed', ms: Date.now() - started }); console.log(`PASS ${item.name}`); }
    catch (error) { results.push({ name: item.name, status: 'Failed', error: error.message, ms: Date.now() - started }); console.log(`FAIL ${item.name}: ${error.message}`); }
  }
} finally {
  await browser.close();
  const report = { candidate: 'local production build; see candidate-sha256.json', environment: 'Production files fulfilled in an isolated virtual localhost origin; fictional intercepted auth/API; no TCP server or external requests', counts: { passed: results.filter(x => x.status === 'Passed').length, failed: results.filter(x => x.status === 'Failed').length }, results, mutations, unexpected };
  await fs.writeFile(path.join(out, selectedCases ? `browser-results-${selectedCases.replace(/[^a-z0-9]/gi, '-')}.json` : 'browser-results.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.counts));
  if (report.counts.failed || unexpected.length) process.exitCode = 1;
}
