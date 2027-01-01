// server/scripts/testFoodRbac.js
// Admin / Manager / Viewer checks against a RUNNING server.
//   node scripts/testFoodRbac.js
// Needs: seedTenants.js, seedRoles.js, seedFoodData.js already run.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const PORT = process.env.PORT || 5000;
const SWIGGY = `http://swiggy.localhost:${PORT}`;
const PW = `http://pw.localhost:${PORT}`;
const PASSWORD = 'Test@123';

// ADJUST to match the default role matrix that seedRoles.js creates.
const MANAGER_CAN_CREATE = true;
const MANAGER_CAN_UPDATE = true;
const MANAGER_CAN_LIST_USERS = false;

let failed = 0;
const check = (label, pass, extra = '') => {
  console.log(pass ? '✅' : '❌', label, pass ? '' : extra);
  if (!pass) failed += 1;
};
const ok = (s) => s >= 200 && s < 300;

async function call(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    return { status: res.status, data };
  } catch (err) {
    return { status: 0, data: { message: err.cause?.code || err.message } };
  }
}
const decode = (t) => JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString());
const idOf = (d) => (d && (d._id || (d.item && d.item._id) || (d.data && d.data._id))) || null;
const expect = (label, res, allowed) =>
  check(label, allowed ? ok(res.status) : res.status === 403, `(got ${res.status}: ${JSON.stringify(res.data)})`);

async function login(role) {
  const r = await call('POST', `${SWIGGY}/api/auth/login`, { email: `${role}@swiggy.com`, password: PASSWORD });
  return r.data && r.data.token ? r.data.token : null;
}

(async () => {
  console.log(`RBAC test on ${SWIGGY}\n--- Login and token claims ---`);
  const tokens = { admin: await login('admin'), manager: await login('manager'), viewer: await login('viewer') };
  for (const role of ['admin', 'manager', 'viewer']) {
    check(`${role} can log in`, !!tokens[role]);
    if (tokens[role]) {
      const p = decode(tokens[role]);
      check(`${role} token has role "${role}" and a tenantId`, p.role === role && !!p.tenantId, `(${JSON.stringify(p)})`);
    }
  }
  if (!tokens.admin || !tokens.manager || !tokens.viewer) {
    console.log('\nCannot continue. Run seedTenants, seedRoles and seedFoodData, and check the server is running.');
    process.exit(1);
  }

  console.log('\n--- Read ---');
  for (const role of ['admin', 'manager', 'viewer']) {
    const r = await call('GET', `${SWIGGY}/api/workspace/items`, null, tokens[role]);
    check(`${role} can read items`, r.status === 200, `(got ${r.status})`);
  }

  console.log('\n--- Create ---');
  const item = { title: 'RBAC-TEST item', type: 'order', status: 'pending', amount: 99, slaMinutes: 20 };
  const a = await call('POST', `${SWIGGY}/api/workspace/items`, item, tokens.admin);
  expect('admin can create an item', a, true);
  const m = await call('POST', `${SWIGGY}/api/workspace/items`, item, tokens.manager);
  expect(`manager create is ${MANAGER_CAN_CREATE ? 'allowed' : 'blocked'}`, m, MANAGER_CAN_CREATE);
  const v = await call('POST', `${SWIGGY}/api/workspace/items`, item, tokens.viewer);
  expect('viewer create is blocked (403)', v, false);

  console.log('\n--- Update status ---');
  const id = idOf(a.data);
  if (id) {
    const url = `${SWIGGY}/api/workspace/items/${id}`;
    expect('admin can change status', await call('PATCH', url, { status: 'completed' }, tokens.admin), true);
    expect(`manager status change is ${MANAGER_CAN_UPDATE ? 'allowed' : 'blocked'}`,
      await call('PATCH', url, { status: 'active' }, tokens.manager), MANAGER_CAN_UPDATE);
    expect('viewer status change is blocked (403)', await call('PATCH', url, { status: 'delayed' }, tokens.viewer), false);
  } else {
    check('could not read the new item id, skipping status checks', false);
  }

  console.log('\n--- User management ---');
  expect('admin can list users', await call('GET', `${SWIGGY}/api/auth/users`, null, tokens.admin), true);
  expect(`manager list users is ${MANAGER_CAN_LIST_USERS ? 'allowed' : 'blocked'}`,
    await call('GET', `${SWIGGY}/api/auth/users`, null, tokens.manager), MANAGER_CAN_LIST_USERS);
  expect('viewer list users is blocked (403)', await call('GET', `${SWIGGY}/api/auth/users`, null, tokens.viewer), false);

  const email = `rbac-test-${Date.now()}@swiggy.com`;
  const reg = await call('POST', `${SWIGGY}/api/auth/register`, { name: 'RBAC Test', email, password: PASSWORD }, tokens.admin);
  check('admin registers a user with no role (defaults to viewer)',
    reg.status === 201 && reg.data?.user?.role === 'viewer', `(got ${reg.status}: ${JSON.stringify(reg.data)})`);
  const bad = await call('POST', `${SWIGGY}/api/auth/register`,
    { name: 'Bad', email: `bad-${Date.now()}@swiggy.com`, password: PASSWORD, role: 'superuser' }, tokens.admin);
  check('registering an unknown role returns 400', bad.status === 400, `(got ${bad.status})`);

  const newId = reg.data?.user?._id;
  if (newId) {
    const url = `${SWIGGY}/api/auth/users/${newId}/role`;
    check('manager role without outletId returns 400',
      (await call('PATCH', url, { role: 'manager' }, tokens.admin)).status === 400);
    check('manager role with outletId returns 200',
      (await call('PATCH', url, { role: 'manager', outletId: 'swiggy-outlet-1' }, tokens.admin)).status === 200);
    check('role change back to viewer returns 200',
      (await call('PATCH', url, { role: 'viewer' }, tokens.admin)).status === 200);
    expect('manager cannot change roles (403)', await call('PATCH', url, { role: 'admin' }, tokens.manager), false);
  }

  console.log('\n--- Isolation ---');
  const cross = await call('GET', `${PW}/api/auth/users`, null, tokens.admin);
  check('Swiggy admin token is rejected on pw', [401, 403, 404].includes(cross.status), `(got ${cross.status})`);
  const none = await call('GET', `${SWIGGY}/api/workspace/items`);
  check('request without a token is rejected', [401, 403].includes(none.status), `(got ${none.status})`);

  console.log(failed === 0 ? '\n✅ FOOD RBAC OK' : `\n❌ ${failed} CHECK(S) FAILED`);
  console.log('Clean up: delete items titled "RBAC-TEST item" and users "rbac-test-*" in tenant_swiggy (Compass).');
  process.exit(failed === 0 ? 0 : 1);
})();