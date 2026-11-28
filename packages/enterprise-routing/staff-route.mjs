import { ACTIVE_INTERNAL_ROLES } from '../staff-contracts/branch-policy.mjs';
import { ROLE_DASHBOARD_LAYOUT_MAP } from '../staff-contracts/role-preference.mjs';

const activeRoles = new Set(ACTIVE_INTERNAL_ROLES);
/** Route only a server-authenticated active staff identity. Not an authorization check. */
export function staffDestination(user) {
  if (!user || user.active !== true || !activeRoles.has(user.role)) return null;
  const role = ROLE_DASHBOARD_LAYOUT_MAP[user.role];
  if (!role || !/^\/(ceo|management|sales-leader|sales|callcenter|finance|marketing|engineering)$/.test(role.workspacePath)) return null;
  return role.workspacePath + '/' + role.defaultPage;
}
