import test from 'node:test';
import assert from 'node:assert/strict';
import { staffDestination } from './staff-route.mjs';
import { ACTIVE_INTERNAL_ROLES } from '../staff-contracts/branch-policy.mjs';

test('every active backend role resolves to an existing workspace', () => {
  for (const role of ACTIVE_INTERNAL_ROLES) assert.match(staffDestination({role, active:true}), /^\/[a-z-]+\/[a-z-]+$/);
  assert.equal(staffDestination({role:'ceo',active:true}), '/ceo/overview');
  assert.equal(staffDestination({role:'sales',active:true}), '/sales/leads');
});
test('unknown, retired, inactive, missing and forged path-like roles fail closed', () => {
  for (const user of [null, {}, {role:'ceo',active:false}, {role:'customer',active:true}, {role:'admin',active:true}, {role:'https://example.org',active:true}, {role:'__proto__',active:true}]) assert.equal(staffDestination(user), null);
});
