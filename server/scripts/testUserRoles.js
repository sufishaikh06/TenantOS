// server/scripts/testUserRoles.js
// Offline check of the User role rules (no DB or server needed).
//   node scripts/testUserRoles.js
const mongoose = require('mongoose');
const getUserModel = require('../models/tenant/User');

const User = getUserModel(mongoose.createConnection());
let failed = 0;
const check = (label, pass) => {
  console.log(pass ? '✅' : '❌', label);
  if (!pass) failed += 1;
};
const base = { name: 'T', email: 't@x.com', password: 'Test@123' };
const errorsOf = (data) => {
  const e = new User({ ...base, ...data }).validateSync();
  return e ? Object.keys(e.errors) : [];
};

check('ROLES lists admin, manager, viewer', JSON.stringify(getUserModel.ROLES) === '["admin","manager","viewer"]');
check('default role is viewer', new User(base).role === 'viewer');
check('viewer is valid without an outlet', errorsOf({ role: 'viewer' }).length === 0);
check('"VIEWER" is normalised to "viewer"', new User({ ...base, role: ' VIEWER ' }).role === 'viewer');
check('admin is valid', errorsOf({ role: 'admin' }).length === 0);
check('manager without outlet is rejected', errorsOf({ role: 'manager' }).includes('outletId'));
check('manager with outlet is valid', errorsOf({ role: 'manager', outletId: 'o1' }).length === 0);
check('unknown role is rejected', errorsOf({ role: 'superuser' }).includes('role'));

console.log(failed === 0 ? '\n✅ USER ROLES OK' : `\n❌ ${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);