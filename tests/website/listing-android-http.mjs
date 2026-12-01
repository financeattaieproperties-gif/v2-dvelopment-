import assert from 'node:assert/strict';
import {startWebsiteFixture} from './support/server.mjs';

// Real website PHP and a guarded disposable MySQL database, never a hosted target.
const site = await startWebsiteFixture();
let checks = 0;
const equal = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
const verify = (condition, message) => { assert.ok(condition, message); checks++; };
const request = async (route, options) => {
  const response = await fetch(site.origin + route, options);
  verify(response.headers.get('content-type')?.includes('application/json'), `${route} must return JSON, not SPA/404 HTML`);
  return {status:response.status, data:await response.json()};
};
const postInquiry = payload => request('/api/submit-lead.php', {
  method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload),
});

try {
  const seeded = JSON.parse(site.fixture('inventory'));
  const properties = await request('/api/get-properties.php');
  equal(properties.status, 200);
  equal(properties.data.length, 1);
  const property = properties.data[0];
  equal(property.id, seeded.propertyId);
  equal(property.serial_number, 'FIXTURE-H7');
  equal(property.price, 125000.5);
  equal(property.gallery_images, ['/uploads/fixture-house-gallery.jpg']);
  const detail = await request(`/api/get-property.php?id=${property.id}`);
  equal(detail.status, 200); equal(detail.data, property);
  equal((await request('/api/get-property.php?id=999999')).status, 404);
  const searched = await request('/api/get-properties.php?serial_number=FIXTURE-H7');
  equal(searched.status, 200); equal(searched.data.map(item => item.id), [property.id]);

  const first = await request('/api/get-project-units.php?all=1&page=1&limit=100');
  const last = await request('/api/get-project-units.php?all=1&page=2&limit=100');
  equal(first.status, 200); equal(last.status, 200);
  equal([first.data.page, first.data.limit, first.data.total, first.data.has_more, first.data.items.length], [1,100,101,true,100]);
  equal([last.data.page, last.data.limit, last.data.total, last.data.has_more, last.data.items.length], [2,100,101,false,1]);
  const units = [...first.data.items, ...last.data.items];
  equal(new Set(units.map(item => item.id)).size, seeded.unitCount);
  verify(units.every(item => item.project_id === seeded.projectId && item.project_name === 'Fictional Website Tower'), 'All apartments retain their project association');
  const unit = units.find(item => item.id === seeded.unitId);
  verify(unit, 'The deliberately overlapping apartment ID must be present');
  equal(unit.id, property.id);
  equal(unit.gallery_images, ['/uploads/fixture-apartment-gallery.jpg']);
  equal((await request('/api/get-project-units.php')).status, 400);

  const buyer = {name:'Fictional Android Buyer',email:'android-fixture@example.test',phone:'0700000000'};
  const propertyPayload = {...buyer, message:'Please contact me about this fictional house.', propertyId:String(property.id), propertyName:property.title, clientRequestId:crypto.randomUUID()};
  const unitPayload = {...buyer, message:`Project apartment #${unit.id}\nPlease contact me about this fictional apartment.`, propertyId:`unit-${unit.id}`, propertyName:unit.title, clientRequestId:crypto.randomUUID()};
  const propertyInquiry = await postInquiry(propertyPayload);
  const unitInquiry = await postInquiry(unitPayload);
  equal(propertyInquiry.status, 200); equal(unitInquiry.status, 200);
  for (const [result, payload] of [[propertyInquiry, propertyPayload], [unitInquiry, unitPayload]]) {
    equal(result.data.success, true);
    verify(Number.isInteger(result.data.id) && result.data.id > 0, 'A committed inquiry must return its numeric lead ID');
    verify(/^INQ-[A-F0-9]{32}$/.test(result.data.receipt.reference), 'A committed inquiry must return a receipt reference');
    equal(result.data.receipt.customerName, buyer.name);
    equal(result.data.receipt.propertyName, payload.propertyName);
    verify(Number.isFinite(Date.parse(result.data.receipt.submittedAt)), 'Receipt time must be an ISO timestamp');
    equal(await postInquiry(payload), result);
  }
  equal(site.fixture('count'), '2');
  verify(propertyInquiry.data.id !== unitInquiry.data.id, 'Property and apartment inquiries must remain separate leads');
  equal((await postInquiry({...unitPayload, message:'Changed after submission'})).status, 409);
  equal((await postInquiry({...propertyPayload, clientRequestId:crypto.randomUUID(), email:'invalid'})).status, 422);
  equal(site.fixture('count'), '2');

  equal((await request('/api/admin/leads.php')).status, 401);
  const loginResponse = await fetch(site.origin + '/api/admin-login.php', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({username:'admin',password:'choose_a_strong_password'}),
  });
  equal(loginResponse.status, 200);
  const cookie = loginResponse.headers.get('set-cookie')?.split(';')[0];
  verify(cookie, 'Fixture Admin login must establish its own website session');
  const admin = await request('/api/admin/leads.php', {headers:{Cookie:cookie}});
  equal(admin.status, 200); equal(admin.data.length, 2);
  for (const [receipt, payload] of [[propertyInquiry.data, propertyPayload], [unitInquiry.data, unitPayload]]) {
    const lead = admin.data.find(item => item.id === receipt.id);
    verify(lead, 'Website Admin Leads must expose the exact inserted lead');
    equal(lead.property_id, payload.propertyId);
    equal(lead.property_name, payload.propertyName);
    equal(lead.email, payload.email); equal(lead.phone, payload.phone); equal(lead.message, payload.message);
    equal(lead.source, 'Website'); equal(lead.stage, 'New'); equal(lead.status, 'Pending');
    equal(lead.client_request_id, payload.clientRequestId);
    equal(lead.receipt_reference, receipt.receipt.reference);
    const search = await request(`/api/admin/leads.php?search=${encodeURIComponent(receipt.receipt.reference)}`, {headers:{Cookie:cookie}});
    equal(search.status, 200); equal(search.data.map(item => item.id), [receipt.id]);
  }
  console.log(`${checks} Android catalog/inquiry PHP+MySQL assertions passed (${site.database}); 1 property, 101 apartments, 2 distinct Website Admin leads, duplicate retries preserved.`);
} finally {
  await site.close();
}
