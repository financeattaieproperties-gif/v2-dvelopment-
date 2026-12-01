import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';

// Execute the real callbacks from the TSX source, without starting authenticated services.
const cases = [
  ['public chat', 'src/components/chat/CustomerChatWidget.tsx', 'handleSendMessage'],
  ['admin chat', 'admin-panel/src/pages/ChatInbox.tsx', 'handleSendReply'],
  ['SEO keyword input', 'admin-panel/src/components/SeoContentManagementPanel.tsx', 'handleAdd'],
];
for (const [label, file, action] of cases) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let callback;
  function visit(node) {
    if (ts.isJsxAttribute(node) && node.name.getText(source) === 'onKeyDown' && node.initializer && ts.isJsxExpression(node.initializer)) {
      const candidate = node.initializer.expression;
      if (candidate && ts.isArrowFunction(candidate) && candidate.getText(source).includes(action)) callback = candidate;
    }
    if (action === 'handleAdd' && ts.isVariableDeclaration(node) && node.name.getText(source) === 'handleKeyDown') callback = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(callback, `${label}: find the actual handler`);
  const code = ts.transpileModule(`const handler = ${callback.getText(source)};`, {compilerOptions: {target: ts.ScriptTarget.ES2022}}).outputText;
  function invoke(overrides) {
    let submitted = 0, prevented = 0;
    const handler = new Function(action, `${code}; return handler;`)(() => { submitted++; });
    handler({key: 'Enter', shiftKey: false, nativeEvent: {isComposing: false, keyCode: 13}, preventDefault() { prevented++; }, ...overrides});
    return {submitted, prevented};
  }
  test(`${label}: Enter submits once`, () => assert.deepEqual(invoke({}), {submitted: 1, prevented: 1}));
  test(`${label}: IME candidate confirmation does not submit or cancel composition`, () => assert.deepEqual(invoke({nativeEvent: {isComposing: true, keyCode: 13}}), {submitted: 0, prevented: 0}));
  test(`${label}: Safari composition confirmation (229) does not submit`, () => assert.deepEqual(invoke({nativeEvent: {isComposing: false, keyCode: 229}}), {submitted: 0, prevented: 0}));
  test(`${label}: ordinary typing does not submit`, () => assert.deepEqual(invoke({key: 'a'}), {submitted: 0, prevented: 0}));
  if (action !== 'handleAdd') test(`${label}: Shift+Enter remains a newline`, () => assert.deepEqual(invoke({shiftKey: true}), {submitted: 0, prevented: 0}));
}
