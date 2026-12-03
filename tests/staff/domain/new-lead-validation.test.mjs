import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { componentHarness, settled } from './component-handler-harness.mjs';
import * as workflow from '../../../packages/staff-contracts/workflow.mjs';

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
      if (specifier === '../staffConfig') {
        return {
          ROLE_LABELS: { ceo: 'CEO', callcenter: 'Call Center', sales: 'Sales' },
          client: { draft: async () => ({ id: 1, version: 1 }), entry: async () => ({}) },
          labels: {},
          localInputNow: () => '2026-12-02T10:00',
          panelSpec: { panelId: 'callcenter' },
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

test('validateNewLeadEntry requires customer name, valid phone, inquiry type (project or general), and inquiry details', () => {
  assert.equal(typeof workflow.validateNewLeadEntry, 'function');

  assert.throws(
    () => workflow.validateNewLeadEntry({ customerName: '   ', phone: '0782222279', inquiryType: 'general', requirements: '3 bed' }),
    /Customer name is required/i,
  );
  assert.throws(
    () => workflow.validateNewLeadEntry({ customerName: 'Ahmad', phone: '123', inquiryType: 'general', requirements: '3 bed' }),
    /valid Afghan mobile/i,
  );
  assert.throws(
    () => workflow.validateNewLeadEntry({ customerName: 'Ahmad', phone: '0782222279', inquiryType: 'other', requirements: '3 bed' }),
    /project-related or general/i,
  );
  assert.throws(
    () => workflow.validateNewLeadEntry({ customerName: 'Ahmad', phone: '0782222279', inquiryType: 'project', projectId: '', requirements: '3 bed' }),
    /Select a pre-sale project/i,
  );
  assert.throws(
    () => workflow.validateNewLeadEntry({ customerName: 'Ahmad', phone: '0782222279', inquiryType: 'general', requirements: '   ' }),
    /inquiry details/i,
  );

  const general = workflow.validateNewLeadEntry({
    customerName: '  Ahmad Khan  ',
    phone: '0782222279',
    inquiryType: 'general',
    projectId: 9,
    requirements: '  Looking for a 3-bedroom apartment  ',
  });
  assert.deepEqual(general, {
    customerName: 'Ahmad Khan',
    phone: '+93782222279',
    inquiryType: 'general',
    projectId: undefined,
    requirements: 'Looking for a 3-bedroom apartment',
  });

  const projectRelated = workflow.validateNewLeadEntry({
    customerName: 'Maryam',
    phone: '+93782222279',
    inquiryType: 'project',
    projectId: '4',
    requirements: 'Interested in Tower B unit',
  });
  assert.deepEqual(projectRelated, {
    customerName: 'Maryam',
    phone: '+93782222279',
    inquiryType: 'project',
    projectId: 4,
    requirements: 'Interested in Tower B unit',
  });
});

test('EntryForm exposes customer name, phone, and inquiry type (general vs project-related)', () => {
  const { EntryForm } = loadTypeScript(path.resolve('apps/staff/src/components/StaffLeadModals.tsx'));
  const html = renderToStaticMarkup(
    React.createElement(EntryForm, {
      t: (s) => s,
      users: [{ id: 2, name: 'Sales Agent', role: 'sales', email: 'sales@attaie.af' }],
      projects: [{ id: 10, code: 'ATT-1', name: 'Attaie Heights' }],
      self: { id: 1, name: 'Call Center', role: 'callcenter', email: 'cc@attaie.af' },
      done: async () => {},
    }),
  );
  assert.match(html, /name="customerName"/);
  assert.match(html, /name="phone"/);
  assert.match(html, /name="inquiryType"/);
  assert.match(html, /General inquiry/);
  assert.match(html, /Project-related inquiry/);
});


test('existing project and unit drafts complete with their original property reference', async () => {
  const previous = globalThis.FormData;
  globalThis.FormData = class { constructor(fields) { this.fields = fields; } get(key) { return this.fields[key] ?? null; } };
  try {
    for (const property of [{ kind: 'project', id: 10 }, { kind: 'unit', id: 44 }]) {
      let submitted;
      const client = { entry: async (id, payload) => { submitted = { id, payload }; return {}; }, draft: async () => { throw new Error('Must reuse draft'); } };
      const harness = componentHarness(client);
      const item = { id: 99, serial: 'FIXTURE', projectId: 10, property, phone: '+93782222279', callAt: '2026-12-02T10:00:00Z', version: 3 };
      harness.render('EntryForm', { t: s => s, item, users: [], projects: [], self: { id: 1, name: 'Fictional Caller', role: 'callcenter' }, done: async () => {} });
      // FormData deliberately has no projectId, as in the original regression.
      const fields = { customerName: 'Fictional Customer', requirements: 'Fictional inquiry', nextScheduledAt: '2026-12-04T10:00', nextAssigneeId: '2' };
      harness.find(node => node.type === 'form').props.onSubmit({ preventDefault() {}, currentTarget: fields });
      await settled();
      assert.equal(submitted.id, 99);
      assert.equal(submitted.payload.projectId, 10);
      assert.deepEqual(submitted.payload.property, property);
      assert.equal(submitted.payload.version, 3);
    }
  } finally { globalThis.FormData = previous; }
});
