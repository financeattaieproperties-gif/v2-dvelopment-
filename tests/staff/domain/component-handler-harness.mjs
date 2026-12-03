import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const staffRequire = createRequire(path.resolve('apps/staff/package.json'));
const React = staffRequire('react');
export function componentHarness(client, componentFile = 'apps/staff/src/components/StaffLeadModals.tsx') {
  if (!globalThis.window) globalThis.window = new EventTarget();
  const slots = []; let cursor = 0; let pendingEffects = []; const cleanups = [];
  const hookReact = {
    ...React,
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ??= { current: initial }; },
    useEffect(effect, deps) {
      const index = cursor++; const prior = slots[index];
      if (!prior || deps?.some((value, i) => !Object.is(value, prior[i]))) {
        slots[index] = deps; pendingEffects.push(effect);
      }
    },
    useId() { return 'fixture-id'; },
    useMemo(factory) { cursor++; return factory(); },
  };
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file);
    const localRequire = createRequire(file);
    const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8').replace(/\bimport\.meta\.env\b/g, '({})'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
    const module = { exports: {} };
    const require = specifier => {
      if (specifier === 'react') return hookReact;
      if (specifier.endsWith('.css')) return {};
      if (specifier === '../staffConfig') return { client, ROLE_LABELS: {}, labels: { todo: 'To do', in_progress: 'In progress', completed: 'Completed' }, localInputNow: () => '2026-12-02T10:00', panelSpec: { panelId: 'management' }, toUtc: value => String(value || '') };
      if (specifier.startsWith('.')) {
        const base = path.resolve(path.dirname(file), specifier);
        const source = [base, `${base}.tsx`, `${base}.ts`].find(value => fs.existsSync(value));
        if (/\.tsx?$/.test(source || '')) return load(source);
      }
      return localRequire(specifier);
    };
    new Function('require', 'module', 'exports', outputText)(require, module, module.exports);
    cache.set(file, module.exports); return module.exports;
  }
  const components = load(path.resolve(componentFile));
  let tree;
  return {
    render(name, props) { cursor = 0; tree = components[name](props); const effects = pendingEffects; pendingEffects = []; effects.forEach(effect => { const cleanup = effect(); if (typeof cleanup === 'function') cleanups.push(cleanup); }); return tree; },
    dispose() { cleanups.forEach(cleanup => cleanup()); },
    find(predicate) {
      function walk(node) {
        if (!node || typeof node !== 'object') return undefined;
        if (predicate(node)) return node;
        const children = Array.isArray(node) ? node : [node.props?.children];
        for (const child of children.flat(Infinity)) { const found = walk(child); if (found) return found; }
      }
      const node = walk(tree); assert.ok(node, 'Expected control was rendered'); return node;
    },
  };
}
export const settled = () => new Promise(resolve => setTimeout(resolve, 0));
export const elementText = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(elementText).join('') : elementText(node?.props?.children || '');
