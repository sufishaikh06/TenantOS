const path = require('path');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../.env') });
const { getDefaultPermissionsForRole, hasPermission } = require('../utils/permissionCatalog');

const checks = [
  ['owner aliases admin permissions', hasPermission(getDefaultPermissionsForRole('owner'), 'roles', 'manage', '*')],
  ['superadmin aliases admin permissions', hasPermission(getDefaultPermissionsForRole('superadmin'), 'branding', 'update', '*')],
  ['manager can create education batches', hasPermission(getDefaultPermissionsForRole('manager'), 'education', 'create', 'batch')],
  ['manager cannot update education batches', !hasPermission(getDefaultPermissionsForRole('manager'), 'education', 'update', 'batch')],
  ['viewer is read only', hasPermission(getDefaultPermissionsForRole('viewer'), 'education', 'read', '*') && !hasPermission(getDefaultPermissionsForRole('viewer'), 'education', 'create', 'batch')],
  ['JWT test payload can be signed', Boolean(jwt.sign({ tenantId: 'test' }, process.env.JWT_SECRET || 'tenantos-rbac-test-secret'))],
];
let failed = 0;
for (const [name, passed] of checks) { console.log(`[${passed ? 'PASS' : 'FAIL'}] ${name}`); if (!passed) failed += 1; }
console.log(`Summary: ${checks.length - failed}/${checks.length} passed, ${failed} failed.`);
if (failed) process.exitCode = 1;
