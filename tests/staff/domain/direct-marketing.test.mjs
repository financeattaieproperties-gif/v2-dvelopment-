import test from 'node:test';
import assert from 'node:assert/strict';
import { componentHarness, elementText, settled } from './component-handler-harness.mjs';
const componentFile = 'apps/staff/src/components/MarketingWorkspace.tsx';
const noop = () => {};
const base = { entries: [], submissions: [], staffUsers: [], onUpload: async () => ({url: '/staff-api/v1/files/' + 'a'.repeat(32)}), onCreateEntry: async () => {}, onAdvanceEntry: async () => {}, onNotice: noop, onError: noop, onDirectSubmit: async () => {} };
const photos = Array.from({length: 5}, (_, i) => '/staff-api/v1/files/' + String(i + 1).repeat(32));
function postFields(node) { return node.type?.name === 'MarketingPostFields'; }
function fillDirect(harness, props) {
  for (const [name, value] of [['customerName', 'Fictional Owner'], ['address', 'Fictional Kabul address']]) {
    harness.find(node => node.props?.name === name).props.onChange({ currentTarget: {value} }); harness.render('DirectWebsiteSubmissionForm', props);
  }
  const fields = harness.find(postFields).props;
  fields.setPostSerial('AP - 9001'); fields.setPostNote('Fictional finished property post'); fields.setPostPlatform('Instagram'); fields.setPostPhotos(photos);
  harness.render('DirectWebsiteSubmissionForm', props);
}

test('only Editor receives direct submission and the production workflow stays available', () => {
  for (const actorRole of ['editor', 'ceo', 'manager', 'sales', 'callcenter', 'marketing_manager']) {
    const harness = componentHarness({}, componentFile);
    const tree = harness.render('MarketingWorkspace', {...base, actorRole});
    assert.equal(elementText(tree).includes('Direct website submission'), actorRole === 'editor');
    assert.match(elementText(tree), /Submit Property for Filming & Media Production/);
  }
  const harness = componentHarness({}, componentFile);
  assert.equal(harness.render('DirectWebsiteSubmissionForm', {actorRole: 'sales', onSubmit: async () => { throw new Error('Must not submit'); }, onUpload: base.onUpload, onNotice: noop, onError: noop}), null);
});

test('direct form validates, preserves failed drafts, retries with the same key and blocks duplicate submission', async () => {
  const calls = []; let release; let notices = [];
  const props = {actorRole: 'editor', onSubmit: (payload, key) => { calls.push({payload, key}); return new Promise((resolve, reject) => { release = {resolve, reject}; }); }, onUpload: base.onUpload, onNotice: msg => notices.push(msg), onError: noop};
  const harness = componentHarness({}, componentFile);
  harness.render('DirectWebsiteSubmissionForm', props);
  await harness.find(node => node.type === 'form').props.onSubmit({preventDefault(){}});
  assert.equal(calls.length, 0);
  assert.match(elementText(harness.render('DirectWebsiteSubmissionForm', props)), /Complete the post details/);
  fillDirect(harness, props);
  const form = harness.find(node => node.type === 'form');
  const pending = form.props.onSubmit({preventDefault(){}});
  await form.props.onSubmit({preventDefault(){}});
  assert.equal(calls.length, 1);
  assert.equal(calls[0].payload.photos.length, 5);
  assert.equal(calls[0].payload.platform, 'Instagram');
  assert.equal('stage' in calls[0].payload, false);
  release.reject(new Error('Publishing queue unavailable')); await pending;
  harness.render('DirectWebsiteSubmissionForm', props);
  assert.equal(harness.find(postFields).props.postSerial, 'AP - 9001');
  assert.deepEqual(harness.find(postFields).props.postPhotos, photos);
  assert.match(elementText(harness.find(node => node.props?.role === 'alert')), /queue unavailable/);
  const retry = harness.find(node => node.type === 'form').props.onSubmit({preventDefault(){}});
  assert.equal(calls.length, 2); assert.equal(calls[0].key, calls[1].key);
  release.resolve({stage: 'posted'}); await retry;
  harness.render('DirectWebsiteSubmissionForm', props);
  assert.equal(harness.find(postFields).props.postSerial, '');
  assert.deepEqual(harness.find(postFields).props.postPhotos, []);
  assert.deepEqual(notices, ['Post sent to Website Admin for review.']);
  harness.dispose();
});

test('shared photo control enforces five safe photos and never treats failed upload as complete', async () => {
  const original = globalThis.FileReader;
  globalThis.FileReader = class { readAsDataURL() { this.result = 'data:image/png;base64,AA=='; this.onload(); } };
  const changes = []; const errors = []; let uploads = 0; let fail = true;
  const props = {photos: [], onChange: value => changes.push(value), onUpload: async () => { uploads++; if (fail && uploads === 2) throw new Error('Photo upload failed'); return {url: '/staff-api/v1/files/' + String(uploads).repeat(32)}; }, onError: value => errors.push(value), t: value => value};
  const files = Array.from({length: 5}, (_, i) => ({name: `${i}.png`, type: 'image/png', size: 1}));
  const harness = componentHarness({}, componentFile);
  try {
    harness.render('MarketingPhotoFields', props);
    await harness.find(node => node.type === 'input').props.onChange({currentTarget: {files: files.slice(0,4)}});
    assert.equal(uploads, 0); assert.match(errors.at(-1), /exactly five/);
    harness.render('MarketingPhotoFields', props);
    await harness.find(node => node.type === 'input').props.onChange({currentTarget: {files}});
    assert.equal(uploads, 2); assert.deepEqual(changes.at(-1), []); assert.match(errors.at(-1), /Photo upload failed/);
    fail = false; harness.render('MarketingPhotoFields', props);
    await harness.find(node => node.type === 'input').props.onChange({currentTarget: {files}});
    assert.equal(changes.at(-1).length, 5); assert.ok(changes.at(-1).every(url => url.startsWith('/staff-api/v1/files/')));
  } finally { harness.dispose(); globalThis.FileReader = original; }
});

test('direct form requires explicit channel and ignores completion after unmount', async () => {
  const notices = []; let resolve;
  const props = {actorRole: 'editor', onSubmit: () => new Promise(done => { resolve = done; }), onUpload: base.onUpload, onNotice: msg => notices.push(msg), onError: noop};
  const harness = componentHarness({}, componentFile);
  harness.render('DirectWebsiteSubmissionForm', props); fillDirect(harness, props);
  harness.find(postFields).props.setPostPlatform(''); harness.render('DirectWebsiteSubmissionForm', props);
  await harness.find(node => node.type === 'form').props.onSubmit({preventDefault(){}});
  assert.equal(resolve, undefined);
  harness.find(postFields).props.setPostPlatform('Facebook'); harness.render('DirectWebsiteSubmissionForm', props);
  const pending = harness.find(node => node.type === 'form').props.onSubmit({preventDefault(){}});
  harness.dispose(); resolve({}); await pending;
  assert.deepEqual(notices, []);
});
