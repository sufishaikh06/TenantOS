// server/scripts/testFoodFlow.js
// End-to-end check of the Food tenant flow against a RUNNING server:
// login -> read -> create -> update -> role limits -> tenant isolation.
//
// Start the server first (node server.js), then run from the server folder:
//   node scripts/testFoodFlow.js
//
// Needs seedFoodData.js to have been run (admin@swiggy.com / manager@swiggy.com).
// Needs "swiggy.localhost" and "pw.localhost" in your hosts file.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const PORT = process.env.PORT || 5000;
const SWIGGY = `http://swiggy.localhost:${PORT}`;
const PW = `http://pw.localhost:${PORT}`;
const PASSWORD = 'Test@123';
const TEST_TITLE = 'E2E-TEST Paneer Roll';

let failed = 0;
function check(label, pass, extra = '') {
  console.log(pass ? '✅' : '❌', label, pass ? '' : extra);
  if (!pass) failed += 1;
}

async function call(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    return { status: res.status, data };
  } catch (err) {
    return { status: 0, data: { message: err.cause?.code || err.message } };
  }
}

const listOf = (data) => (Array.isArray(data) ? data : (data && data.items) || []);
const idOf = (data) =>
  (data && (data._id || (data.item && data.item._id) || (data.data && data.data._id))) || null;

(async () => {
  console.log(`Testing ${SWIGGY}\n`);

  // ---------------- AUTH ----------------
  console.log('--- Auth ---');
  const admin = await call('POST', `${SWIGGY}/api/auth/login`, {
    email: 'admin@swiggy.com',
    password: PASSWORD,
  });
  check('admin login returns 200 and a token', admin.status === 200 && !!admin.data?.token,
    `(got ${admin.status}: ${JSON.stringify(admin.data)})`);
  if (!admin.data?.token) {
    console.log('\nCannot continue without an admin token. Is the server running and swiggy seeded?');
    process.exit(1);
  }
  const adminToken = admin.data.token;

  const manager = await call('POST', `${SWIGGY}/api/auth/login`, {
    email: 'manager@swiggy.com',
    password: PASSWORD,
  });
  check('manager login returns 200 and a token', manager.status === 200 && !!manager.data?.token,
    `(got ${manager.status})`);
  const managerToken = manager.data?.token;

  const wrong = await call('POST', `${SWIGGY}/api/auth/login`, {
    email: 'admin@swiggy.com',
    password: 'wrong-password',
  });
  check('wrong password returns 401', wrong.status === 401, `(got ${wrong.status})`);

  const me = await call('GET', `${SWIGGY}/api/auth/me`, null, adminToken);
  check('/me returns the admin user', me.status === 200 && me.data?.user?.role === 'admin',
    `(got ${me.status})`);
  check('password is never returned', !JSON.stringify(me.data || {}).includes('$2'));

  // ---------------- READ ----------------
  console.log('\n--- Read ---');
  const list = await call('GET', `${SWIGGY}/api/workspace/items`, null, adminToken);
  check('GET /workspace/items returns 200', list.status === 200, `(got ${list.status})`);
  check('seeded Swiggy items are returned', listOf(list.data).length >= 10,
    `(found ${listOf(list.data).length})`);
  check('no Zomato items in the Swiggy list',
    !listOf(list.data).some((i) => String(i.title).includes('#ZM-')));

  const noToken = await call('GET', `${SWIGGY}/api/workspace/items`);
  check('request without a token is rejected (401/403)',
    noToken.status === 401 || noToken.status === 403, `(got ${noToken.status})`);

  // ---------------- CREATE ----------------
  console.log('\n--- Create ---');
  const created = await call(
    'POST',
    `${SWIGGY}/api/workspace/items`,
    { title: TEST_TITLE, type: 'order', status: 'pending', amount: 199, slaMinutes: 20 },
    adminToken
  );
  check('POST creates an item (201/200)', created.status === 201 || created.status === 200,
    `(got ${created.status}: ${JSON.stringify(created.data)})`);
  const newId = idOf(created.data);
  check('the new item has an id', !!newId);

  // ---------------- UPDATE + ROLES ----------------
  console.log('\n--- Update and roles ---');
  if (newId) {
    const upd = await call('PATCH', `${SWIGGY}/api/workspace/items/${newId}`,
      { status: 'completed' }, adminToken);
    check('admin PATCH status returns 200', upd.status === 200,
      `(got ${upd.status}: ${JSON.stringify(upd.data)})`);

    if (managerToken) {
      const mgr = await call('PATCH', `${SWIGGY}/api/workspace/items/${newId}`,
        { status: 'delayed' }, managerToken);
      check('manager PATCH is blocked (403)', mgr.status === 403, `(got ${mgr.status})`);
    }

    const after = await call('GET', `${SWIGGY}/api/workspace/items`, null, adminToken);
    const saved = listOf(after.data).find((i) => String(i._id) === String(newId));
    check('the status change is saved', saved && saved.status === 'completed',
      `(status is ${saved && saved.status})`);
  }

  // ---------------- ISOLATION ----------------
  console.log('\n--- Tenant isolation ---');
  const cross = await call('GET', `${PW}/api/workspace/items`, null, adminToken);
  check('Swiggy token is rejected on the pw tenant (401/403/404)',
    [401, 403, 404].includes(cross.status), `(got ${cross.status})`);
  const crossMe = await call('GET', `${PW}/api/auth/me`, null, adminToken);
  check('Swiggy token fails /me on the pw tenant',
    [401, 403, 404].includes(crossMe.status), `(got ${crossMe.status})`);

  console.log(failed === 0 ? '\n✅ FOOD END-TO-END OK' : `\n❌ ${failed} CHECK(S) FAILED`);
  console.log(`Clean up later: delete the item titled "${TEST_TITLE}" in tenant_swiggy.workspaceitems (Compass).`);
  process.exit(failed === 0 ? 0 : 1);
})();