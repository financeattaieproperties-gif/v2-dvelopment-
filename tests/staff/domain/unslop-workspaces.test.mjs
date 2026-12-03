import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { getMobilePrimaryTabs } from '../../../packages/staff-contracts/role-preference.mjs';

const staffRequire = createRequire(path.resolve('apps/staff/package.json'));
const React = staffRequire('react');
const { renderToStaticMarkup } = staffRequire('react-dom/server');
const loaded = new Map();
function loadTypeScript(file) {
  if (!loaded.has(file)) {
    const localRequire = createRequire(file);
    const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    const module = { exports: {} };
    const require = (specifier) => {
      if (specifier.endsWith('.css')) return {};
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
function component(file, name) {
  return loadTypeScript(path.resolve(`apps/staff/src/components/${file}.tsx`))[name];
}
const callbacks = {
  onUpload: async () => ({ url: '/synthetic-upload' }),
  onCreateEntry: async () => {}, onAdvanceEntry: async () => {},
  onUploadVersion: async () => {}, onReviewVersion: async () => {},
  onManageDeposit: async () => {}, onNotice: () => {}, onError: () => {},
};

test('zero-work marketing and engineering show unavailable history rather than invented trends', () => {
  for (const [file, props] of [
    ['MarketingWorkspace', { entries: [], submissions: [], staffUsers: [], actorRole: 'marketing_manager' }],
    ['EngineeringWorkspace', { deliverables: [], actorRole: 'architect' }],
  ]) {
    const html = renderToStaticMarkup(React.createElement(component(file, file), { ...callbacks, ...props }));
    assert.equal((html.match(/class="metric-history-note"/g) || []).length, 4);
    assert.match(html, /Current records; historical snapshots are not available/);
    const htmlWithoutLucideIcons = html.replace(/<svg[^>]*class="[^"]*lucide[^"]*"[^>]*>[\s\S]*?<\/svg>/g, '');
    assert.doesNotMatch(htmlWithoutLucideIcons, /<polyline/);
    assert.doesNotMatch(html, /0% rate/);
  }
});

test('engineering approval share reflects assigned work without pretending to measure history', () => {
  const props = {
    ...callbacks, actorRole: 'ceo',
    deliverables: [
      { id: 1, title: 'Synthetic plan', projectId: 1, projectName: 'Fixture', projectCode: 'FX-1', role: 'architect', versions: [{ versionNumber: 1, status: 'approved' }] },
      { id: 2, title: 'Synthetic design', projectId: 1, projectName: 'Fixture', projectCode: 'FX-1', role: 'architect', versions: [] },
    ],
  };
  const html = renderToStaticMarkup(React.createElement(component('EngineeringWorkspace', 'EngineeringWorkspace'), props));
  assert.match(html, /50% of assigned/);
  assert.equal((html.match(/History unavailable/g) || []).length, 4);
  assert.doesNotMatch(html, /<polyline/);
});

test('finance KPI snapshots have no fabricated trend; real six-month cashflow remains available', () => {
  const html = renderToStaticMarkup(React.createElement(component('FinanceWorkspace', 'FinanceWorkspace'), {
    ...callbacks, contracts: [], deposits: [], actorRole: 'finance_manager',
  }));
  const kpis = html.split('data-testid="finance-kpi-grid"')[1].split('data-testid="finance-cashflow-chart"')[0];
  assert.doesNotMatch(kpis, /<polyline/);
  assert.equal((kpis.match(/History unavailable/g) || []).length, 4);
  assert.doesNotMatch(kpis, /On track/);
  assert.match(html, /Monthly Cashflow/);
});

test('team directory starts collapsed so the task queue precedes the expanded staff list', () => {
  const users = Array.from({ length: 20 }, (_, index) => ({
    id: index + 1, name: `Synthetic colleague ${index + 1}`, role: 'sales', active: true, branchId: 1,
  }));
  const html = renderToStaticMarkup(React.createElement(component('DepartmentRosterStrip', 'DepartmentRosterStrip'), {
    page: 'team', users, branches: [],
  }));
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /View team directory/);
  assert.doesNotMatch(html, /Synthetic colleague/);
  assert.match(html, /20/);
});

test('new staff guidance has real Dari translations and no replacement question marks', () => {
  const dictionary = JSON.parse(fs.readFileSync('apps/staff/src/i18n/fa.json', 'utf8'));
  for (const key of ['History unavailable', 'Current records; historical snapshots are not available', 'Other workspaces', 'View team directory', 'Sent for publishing']) {
    assert.match(dictionary[key], /[\u0600-\u06ff]/);
    assert.doesNotMatch(dictionary[key], /\?{2,}/);
  }
});

const { buildFinanceMetrics, formatFinanceAmount } = loadTypeScript(path.resolve('apps/staff/src/financeMetrics.ts'));
const installment = (amount, status = 'pending', dueDate = '2026-11-20', paidAmount = 0) => ({ scheduledAmount: amount, paidAmount, status, dueDate });
const agreement = (id, currency, status, installments) => ({ id, currency, status, installments });
const deposit = (contractId, currency, amount, status = 'posted', paymentDate = '2026-11-20') => ({ contractId, currency, amount, status, paymentDate });

test('finance keeps currencies separate and excludes draft/cancelled obligations without deleting actual cashflow', () => {
  const contracts = [
    agreement(1, 'USD', 'issued', [installment(100, 'overdue', '2026-11-20', 20)]),
    agreement(2, 'USD', 'amended', [installment(200)]),
    agreement(3, 'USD', 'draft', [installment(999, 'overdue')]),
    agreement(4, 'USD', 'cancelled', [installment(888, 'overdue')]),
    agreement(5, 'AFN', 'issued', [installment(5000, 'overdue')]),
  ];
  const deposits = [deposit(1, 'USD', 0.1), deposit(1, 'USD', 0.2), deposit(4, 'USD', 55), deposit(5, 'AFN', 5000), deposit(1, 'USD', 8, 'draft'), deposit(5, 'AFN', 50, 'draft')];
  const original = JSON.stringify({ contracts, deposits });
  const now = new Date('2026-11-30T12:00:00Z');
  const usd = buildFinanceMetrics(contracts, deposits, 'USD', now);
  const afn = buildFinanceMetrics(contracts, deposits, 'AFN', now);
  assert.equal(usd.issuedContracts.length, 2);
  assert.equal(usd.collectedTotal, 55.3);
  assert.equal(usd.pendingTotal, 8);
  assert.equal(usd.overdueTotal, 80);
  assert.equal(usd.monthlyCashflow.at(-1).scheduled, 300);
  assert.equal(usd.monthlyCashflow.at(-1).collected, 55.3);
  assert.equal(afn.collectedTotal, 5000);
  assert.equal(afn.pendingTotal, 50);
  assert.equal(afn.overdueTotal, 5000);
  assert.equal(afn.monthlyCashflow.at(-1).scheduled, 5000);
  assert.match(formatFinanceAmount(5000, 'AFN'), /AFN/);
  assert.doesNotMatch(formatFinanceAmount(5000, 'AFN'), /\$/);
  assert.equal(JSON.stringify({ contracts, deposits }), original);
});

test('finance month buckets use Kabul time and ignore malformed event dates', () => {
  const deposits = [
    deposit(1, 'USD', 5, 'posted', '2026-11-30T20:00:00Z'),
    deposit(1, 'USD', 7, 'posted', '2026-11-30'),
    deposit(1, 'USD', 400, 'posted', '2026-11-31'),
  ];
  const metrics = buildFinanceMetrics([agreement(1, 'USD', 'issued', [installment(999, 'pending', '2026-11-31')])], deposits, 'USD', new Date('2026-11-30T20:00:00Z'));
  assert.deepEqual(metrics.monthlyCashflow.map((month) => month.key), ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
  assert.equal(metrics.monthlyCashflow.at(-1).collected, 5);
  assert.equal(metrics.monthlyCashflow.at(-2).collected, 7);
  assert.equal(metrics.monthlyCashflow.reduce((sum, month) => sum + month.scheduled, 0), 0);
});

test('Dari finance translates table headers, form controls and statuses while preserving user content', () => {
  const contract = {
    ...agreement(1, 'USD', 'issued', [{ ...installment(100, 'partially_paid'), id: 1, number: 1, description: 'User-entered milestone', percentage: 100 }]),
    contractSerial: 'USER-SERIAL', totalPrice: 100, buyers: [{ name: 'User English Name' }], projectName: 'User English Project', apartmentNumber: 'A-101',
  };
  const payment = {
    ...deposit(1, 'USD', 20), id: 1, receiptNumber: 'USER-RECEIPT', notes: 'User English notes', customerName: 'User English Name',
    paymentMethod: 'Bank Transfer', contractSerial: 'USER-SERIAL', installmentNumber: 1, enteredBy: 'User English Staff',
  };
  const html = renderToStaticMarkup(React.createElement(component('FinanceWorkspace', 'FinanceWorkspace'), {
    ...callbacks, contracts: [contract], deposits: [payment], actorRole: 'finance_manager', lang: 'fa',
  }));
  for (const header of html.matchAll(/<th\b[^>]*>(.*?)<\/th>/g)) {
    assert.match(header[1], /[\u0600-\u06ff]/);
    assert.doesNotMatch(header[1], /[A-Za-z]/);
  }
  for (const label of html.matchAll(/<label\b[^>]*>(.*?)<\/label>/g)) {
    assert.doesNotMatch(label[1].replace(/<[^>]+>/g, '').replace(/USD|AFN|USER-SERIAL|User English Name|User English Project|A-101/g, ''), /Select|Target|Deposit|Payment|Receipt|Verification/);
  }
  assert.match(html, /User English Name/);
  assert.match(html, /User English notes/);
  assert.match(html, /User-entered milestone/);
  assert.doesNotMatch(html, />posted<|>partially_paid<|>Bank Transfer<|>Approve &amp; Post</);
});

test('all mobile navigation labels and canonical role keys resolve to Dari', () => {
  const fa = JSON.parse(fs.readFileSync('apps/staff/src/i18n/fa.json', 'utf8'));
  for (const id of ['overview', 'leaderboard', 'followups', 'leads', 'customers', 'projects', 'tasks', 'finance', 'contracts', 'marketing', 'deliverables', 'profile']) {
    const [tab] = getMobilePrimaryTabs([{ id, label: id }]);
    assert.match(fa[tab.mobileLabel], /[\u0600-\u06ff]/, `Missing mobile translation: ${tab.mobileLabel}`);
  }
  for (const role of ['ceo', 'manager', 'sales_leader', 'sales', 'callcenter', 'marketing_manager', 'videographer', 'editor', 'finance_manager', 'architect', 'graphic_designer', 'visual_designer_3d']) {
    assert.match(fa[role], /[\u0600-\u06ff]/, `Missing role translation: ${role}`);
  }
});
