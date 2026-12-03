import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { componentHarness, settled, elementText } from './component-handler-harness.mjs';

const staffRequire = createRequire(path.resolve('apps/staff/package.json'));
const React = staffRequire('react');
const { renderToStaticMarkup } = staffRequire('react-dom/server');

const loaded = new Map();
function loadTypeScript(file) {
  if (!loaded.has(file)) {
    const localRequire = createRequire(file);
    const { outputText } = ts.transpileModule(
      fs.readFileSync(file, 'utf8').replace(/\bimport\.meta\.env\b/g, '({})'),
      {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
      },
    );
    const module = { exports: {} };
    const require = (specifier) => {
      if (specifier.endsWith('.css')) return {};
      if (specifier === './auth/firebase.mjs') return { signIn: async () => {}, resetPassword: async () => {} };
      if (specifier === '../staffConfig') {
        return {
          ROLE_LABELS: { ceo: 'CEO', manager: 'Manager', architect: 'Architect' },
          client: {
            createTask: async () => ({ id: 1 }),
            taskStatus: async () => ({ success: true }),
            upload: async (dataUrl, fileName) => ({ url: dataUrl, fileName }),
          },
          labels: {
            low: 'Low',
            normal: 'Normal',
            high: 'High',
            urgent: 'Urgent',
            todo: 'To do',
            in_progress: 'In progress',
            completed: 'Completed',
            cancelled: 'Cancelled',
            overdue: 'Overdue',
          },
          localInputNow: () => '2026-12-01T10:00',
          panelSpec: { panelId: 'management' },
          toUtc: (v) => String(v || ''),
        };
      }
      if (specifier.startsWith('.')) {
        const base = path.resolve(path.dirname(file), specifier);
        const source = [base, `${base}.tsx`, `${base}.ts`].find((candidate) => fs.existsSync(candidate));
        if (/\.tsx?$/.test(source || '')) return loadTypeScript(source);
      }
      return localRequire(specifier);
    };
    new Function('require', 'module', 'exports', outputText)(require, module, module.exports);
    loaded.set(file, module.exports);
  }
  return loaded.get(file);
}

test('task progress and attachments come from server data and ignore retired local storage', () => {
  const mod = loadTypeScript(path.resolve('apps/staff/src/taskEnhancements.ts'));
  const before = globalThis.window;
  globalThis.window = { localStorage: { getItem: () => { throw new Error('Must not read shared cache'); } } };
  try {
    assert.deepEqual(mod.getTaskEnhancement({ status: 'todo' }), { progressPercent: 0, attachments: [] });
    assert.equal(mod.getTaskEnhancement({ status: 'completed' }).progressPercent, 100);
    const file = { id: 'f1', taskId: 1, fileName: 'brief.pdf', url: '/staff-api/v1/files/' + 'a'.repeat(32) };
    const task = { status: 'in_progress', enhancement: { progressPercent: 65, attachments: [file], version: 3 } };
    assert.equal(mod.getTaskEnhancement(task).progressPercent, 65);
    assert.deepEqual(mod.getTaskEnhancement(task).attachments, [file]);
    assert.equal(mod.getTaskEnhancement(task).version, 3);
    assert.equal(mod.resolveTaskFileDirection('marketing_manager', 'detail', false), 'review');
    assert.equal(mod.resolveTaskFileDirection('architect', 'detail', true), 'submission');
  } finally { globalThis.window = before; }
});

test('task upload rejection is propagated, successful metadata is server-issued, and files over 8 MiB are rejected', async () => {
  const mod = loadTypeScript(path.resolve('apps/staff/src/taskEnhancements.ts'));
  const before = globalThis.FileReader;
  globalThis.FileReader = class {
    readAsDataURL() { this.result = 'data:application/pdf;base64,AA=='; this.onload(); }
  };
  try {
    const file = { name: 'brief.pdf', size: 1 };
    await assert.rejects(mod.uploadTaskFile(file, 'assignment', '', async () => { throw new Error('403 Denied'); }), /403 Denied/);
    let payload;
    const expected = { progressPercent: 25, attachments: [{ id: 'server-id' }], version: 4 };
    assert.equal(await mod.uploadTaskFile(file, 'review', '  amend  ', async body => { payload = body; return expected; }), expected);
    assert.deepEqual(payload, { dataUrl: 'data:application/pdf;base64,AA==', fileName: 'brief.pdf', direction: 'review', note: 'amend' });
    await assert.rejects(mod.uploadTaskFile({ name: 'large.pdf', size: 8 * 1024 * 1024 + 1 }, 'submission', '', async () => { throw new Error('must not upload'); }), /8 MB/);
  } finally { globalThis.FileReader = before; }
});

test('WorkspaceTaskRow renders task progress percentage and file count for CEO visibility', () => {
  const { WorkspaceTaskRow } = loadTypeScript(
    path.resolve('apps/staff/src/components/WorkspaceTaskRow.tsx'),
  );
  const task = {
    id: 301,
    title: 'Prepare structural layout',
    instructions: 'Upload CAD and PDF',
    priority: 'high',
    assigneeId: 12,
    assigneeName: 'Eng. Farhad',
    assignedBy: 'CEO',
    deadlineAt: '2026-12-10T10:00:00.000Z',
    status: 'in_progress',
    version: 1,
  };
  const enhancement = {
    progressPercent: 72,
    attachments: [
      {
        id: 'att-1',
        taskId: 301,
        fileName: 'brief.pdf',
        url: 'data:application/pdf;base64,AA==',
        direction: 'assignment',
        uploadedByName: 'CEO',
        uploadedByRole: 'ceo',
        uploadedAt: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 'att-2',
        taskId: 301,
        fileName: 'cad-v1.pdf',
        url: 'data:application/pdf;base64,BB==',
        direction: 'submission',
        uploadedByName: 'Eng. Farhad',
        uploadedByRole: 'architect',
        uploadedAt: '2026-12-01T11:00:00.000Z',
      },
    ],
  };

  const html = renderToStaticMarkup(
    React.createElement(WorkspaceTaskRow, {
      task,
      language: 'en',
      assigneeName: 'Eng. Farhad',
      format: (v) => v.slice(0, 10),
      onOpen: () => {},
      enhancement,
    }),
  );

  assert.match(html, /72%/);
  assert.match(html, /2 files/);
  assert.match(html, /role="progressbar"/);
});

test('AssignForm includes optional file upload and TaskDetail exposes progress and bidirectional file submission', () => {
  const { AssignForm, TaskDetail } = loadTypeScript(
    path.resolve('apps/staff/src/components/StaffLeadModals.tsx'),
  );
  const t = (s) => s;
  const ceo = { id: 1, name: 'CEO', role: 'ceo', email: 'ceo@attaie.af' };
  const engineer = { id: 12, name: 'Eng. Farhad', role: 'architect', email: 'farhad@attaie.af' };
  const task = {
    id: 401,
    title: 'Structural CAD review',
    instructions: 'Attach revised CAD',
    priority: 'high',
    assigneeId: 12,
    assigneeName: 'Eng. Farhad',
    assignedBy: 'CEO',
    assignedById: 1,
    deadlineAt: '2026-12-10T10:00:00.000Z',
    status: 'in_progress',
    version: 1,
  };

  const assignHtml = renderToStaticMarkup(
    React.createElement(AssignForm, {
      t,
      users: [ceo, engineer],
      projects: [],
      self: ceo,
      done: async () => {},
    }),
  );
  assert.match(assignHtml, /type="file"/);

  const engineerDetailHtml = renderToStaticMarkup(
    React.createElement(TaskDetail, {
      t,
      task,
      self: engineer,
      done: async () => {},
      format: (v) => v.slice(0, 10),
    }),
  );
  assert.match(engineerDetailHtml, /role="progressbar"/);
  assert.match(engineerDetailHtml, /type="range"/);
  assert.match(engineerDetailHtml, /Save progress/);
  assert.match(engineerDetailHtml, /type="file"/);
  assert.match(engineerDetailHtml, /Submit file for review/);

  const ceoDetailHtml = renderToStaticMarkup(
    React.createElement(TaskDetail, {
      t,
      task,
      self: ceo,
      done: async () => {},
      format: (v) => v.slice(0, 10),
    }),
  );
  assert.match(ceoDetailHtml, /role="progressbar"/);
  assert.match(ceoDetailHtml, /type="file"/);
  assert.match(ceoDetailHtml, /Send file to assignee/);
});

// Execute the real component event callbacks with deterministic hooks and transport.
// The browser fixture separately verifies React DOM dispatch and native form controls.
const testTask = { id: 9, title: 'Fictional review', instructions: 'Check file', priority: 'normal', assigneeId: 12, assignedById: 1, assignedBy: 'CEO', deadlineAt: '2026-12-05T10:00:00Z', status: 'in_progress', version: 4, enhancement: { progressPercent: 20, attachments: [], version: 4 } };
const engineerProps = { t: s => s, task: testTask, self: { id: 12, name: 'Fictional Engineer', role: 'architect' }, done: async () => {}, format: s => s };

test('TaskDetail resets the captured form after async dispatch and preserves errors on rejected upload', async () => {
  const oldReader = globalThis.FileReader;
  globalThis.FileReader = class { readAsDataURL() { this.result = 'data:application/pdf;base64,AA=='; this.onload(); } };
  let resolveUpload;
  const client = { taskEnhancement: async () => testTask.enhancement, taskAttachment: () => new Promise(resolve => { resolveUpload = resolve; }) };
  const harness = componentHarness(client);
  try {
    harness.render('TaskDetail', engineerProps); await settled(); harness.render('TaskDetail', engineerProps);
    harness.find(node => node.props?.name === 'taskAttachment').props.onChange({ currentTarget: { files: [{ name: 'report.pdf', size: 1 }] } });
    harness.render('TaskDetail', engineerProps);
    let resets = 0;
    const event = { preventDefault() {}, currentTarget: { reset() { resets++; } } };
    const pending = harness.find(node => node.type === 'form').props.onSubmit(event);
    event.currentTarget = null;
    await settled();
    resolveUpload({ progressPercent: 20, attachments: [{ id: 'attachment-1', fileName: 'report.pdf', url: '/staff-api/v1/files/' + 'a'.repeat(32), direction: 'submission', uploadedByName: 'Fictional Engineer' }], version: 4 });
    await pending;
    const tree = harness.render('TaskDetail', engineerProps);
    assert.equal(resets, 1);
    assert.match(elementText(tree), /File attached to task/);
    assert.doesNotMatch(elementText(tree), /Cannot read properties/);
    client.taskAttachment = async () => { throw new Error('Upload denied'); };
    harness.find(node => node.props?.name === 'taskAttachment').props.onChange({ currentTarget: { files: [{ name: 'rejected.pdf', size: 1 }] } });
    harness.render('TaskDetail', engineerProps);
    await harness.find(node => node.type === 'form').props.onSubmit({ preventDefault() {}, currentTarget: { reset() { resets++; } } });
    harness.render('TaskDetail', engineerProps);
    assert.equal(harness.find(node => node.props?.message === 'Upload denied').props.message, 'Upload denied');
    assert.equal(resets, 1);
  } finally { globalThis.FileReader = oldReader; }
});

test('TaskDetail uses returned versions and never displays success or 100 percent after rejected writes', async () => {
  const calls = [];
  const client = {
    taskEnhancement: async () => ({ ...testTask.enhancement, version: 5 }),
    taskProgress: async (...args) => { calls.push(args); throw new Error('409 Conflict'); },
    taskStatus: async (...args) => { calls.push(args); throw new Error('Completion denied'); },
  };
  const harness = componentHarness(client);
  harness.render('TaskDetail', engineerProps); await settled(); harness.render('TaskDetail', engineerProps);
  harness.find(node => node.type === 'input' && node.props.type === 'range').props.onChange({ currentTarget: { value: '65' } });
  harness.render('TaskDetail', engineerProps);
  harness.find(node => node.type === 'button' && elementText(node) === 'Save progress').props.onClick(); await settled();
  harness.render('TaskDetail', engineerProps);
  assert.equal(harness.find(node => node.props?.role === 'progressbar').props['aria-valuenow'], 20);
  assert.equal(calls[0][2], 5);
  harness.find(node => node.type === 'button' && /Mark complete/.test(elementText(node))).props.onClick(); await settled();
  harness.render('TaskDetail', engineerProps);
  assert.equal(harness.find(node => node.props?.message === 'Completion denied').props.message, 'Completion denied');
  assert.equal(harness.find(node => node.props?.role === 'progressbar').props['aria-valuenow'], 20);
  client.taskProgress = async () => ({ progressPercent: 65, attachments: [], version: 6 });
  harness.find(node => node.type === 'button' && elementText(node) === 'Save progress').props.onClick(); await settled();
  harness.render('TaskDetail', engineerProps);
  assert.equal(harness.find(node => node.props?.role === 'progressbar').props['aria-valuenow'], 65);
  harness.find(node => node.type === 'button' && /Mark complete/.test(elementText(node))).props.onClick(); await settled();
  const tree = harness.render('TaskDetail', engineerProps);
  assert.equal(harness.find(node => node.props?.role === 'progressbar').props['aria-valuenow'], 65);
  assert.equal(calls.at(-1)[2], 6);
  assert.equal(harness.find(node => node.props?.message === 'Completion denied').props.message, 'Completion denied');
});

test('AssignForm retries a failed attachment without creating a duplicate task', async () => {
  const oldReader = globalThis.FileReader; const oldFormData = globalThis.FormData;
  globalThis.FileReader = class { readAsDataURL() { this.result = 'data:application/pdf;base64,AA=='; this.onload(); } };
  globalThis.FormData = class { constructor(form) { this.fields = form; } get(key) { return this.fields[key] ?? null; } };
  let creates = 0; let uploads = 0; let completed = 0;
  const client = { createTask: async () => { creates++; return { id: 88 }; }, taskAttachment: async id => { assert.equal(id, 88); if (++uploads === 1) throw new Error('Upload unavailable'); return { progressPercent: 0, attachments: [], version: 1 }; } };
  const harness = componentHarness(client);
  const props = { t: s => s, users: [], projects: [], self: { id: 1, name: 'CEO', role: 'ceo' }, done: async () => { completed++; } };
  try {
    harness.render('AssignForm', props);
    harness.find(node => node.props?.name === 'attachment').props.onChange({ currentTarget: { files: [{ name: 'brief.pdf', size: 1 }] } });
    harness.render('AssignForm', props);
    const fields = { title: 'Fictional assignment', instructions: 'Check fixture', assigneeId: '12', priority: 'normal', deadlineAt: '2026-12-06T10:00' };
    harness.find(node => node.type === 'form').props.onSubmit({ preventDefault() {}, currentTarget: fields }); await settled();
    assert.equal(creates, 1); assert.equal(completed, 0);
    harness.render('AssignForm', props);
    assert.equal(harness.find(node => node.type === 'fieldset').props.disabled, true);
    harness.find(node => node.type === 'form').props.onSubmit({ preventDefault() {}, currentTarget: fields }); await settled();
    assert.equal(creates, 1); assert.equal(uploads, 2); assert.equal(completed, 1);
  } finally { globalThis.FileReader = oldReader; globalThis.FormData = oldFormData; }
});


test('task download response body cannot trigger a download after its session scope aborts', async () => {
  const { api } = loadTypeScript(path.resolve('apps/staff/src/api.ts'));
  const priorFetch = globalThis.fetch; const priorDocument = globalThis.document;
  const priorCreateUrl = URL.createObjectURL;
  let releaseBody; let fetchSignal; let clicks = 0; let objectUrls = 0;
  globalThis.fetch = async (_url, options) => {
    fetchSignal = options.signal;
    return { ok: true, blob: () => new Promise(resolve => { releaseBody = resolve; }) };
  };
  globalThis.document = { createElement: () => ({ click() { clicks++; }, remove() {} }), body: { append() {} } };
  URL.createObjectURL = () => { objectUrls++; return 'blob:fixture'; };
  const controller = new AbortController();
  try {
    const pending = api.downloadTaskAttachment('/staff-api/v1/files/' + 'a'.repeat(32), 'private.pdf', controller.signal);
    await settled();
    assert.equal(fetchSignal, controller.signal);
    controller.abort();
    releaseBody(new Blob(['fictional']));
    await assert.rejects(pending, error => error.name === 'AbortError');
    assert.equal(clicks, 0); assert.equal(objectUrls, 0);
  } finally { globalThis.fetch = priorFetch; globalThis.document = priorDocument; URL.createObjectURL = priorCreateUrl; }
});

test('TaskDetail aborts its private download when the session ends', async () => {
  let downloadSignal; let finish;
  const file = { id: 'attachment-id', taskId: 9, fileName: 'private.pdf', url: '/staff-api/v1/files/' + 'a'.repeat(32), direction: 'submission', uploadedByName: 'Fictional Engineer' };
  const props = { ...engineerProps, task: { ...testTask, enhancement: { ...testTask.enhancement, attachments: [file] } } };
  const harness = componentHarness({ taskEnhancement: async () => props.task.enhancement, downloadTaskAttachment: async (_url, _name, signal) => { downloadSignal = signal; await new Promise(resolve => { finish = resolve; }); } });
  harness.render('TaskDetail', props); await settled(); harness.render('TaskDetail', props);
  harness.find(node => node.type === 'button' && elementText(node) === 'Open').props.onClick();
  await settled();
  assert.equal(downloadSignal.aborted, false);
  window.dispatchEvent(new Event('attaie-vault-session-ending'));
  assert.equal(downloadSignal.aborted, true);
  finish(); await settled();
});
