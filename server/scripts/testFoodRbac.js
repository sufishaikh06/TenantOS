// Run while the server is running: node scripts/testFoodRbac.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectMasterDB = require('../config/db');
const Account = require('../models/master/Account');
const Tenant = require('../models/master/Tenant');

const BASE = `http://localhost:${process.env.PORT || 5000}/api`;
const PASSWORD = 'Test@123';
const STAMP = Date.now();
const emailFor = (name) => `rbac-test-${name}-${STAMP}@swiggy.com`;
let failed = 0;

const check = (label, pass, got = '') => {
    console.log(pass ? 'PASS' : 'FAIL', label, pass ? '' : got);
    if (!pass) failed += 1;
};

async function call(method, url, body, token, subdomain = 'swiggy') {
    const headers = { 'Content-Type': 'application/json', 'x-tenant-subdomain': subdomain };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${BASE}${url}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
}

const expect = (label, res, status) => check(label, res.status === status, `(got ${res.status}: ${res.data.message || ''})`);

async function run() {
    await connectMasterDB();
    const itemIds = [];
    const tokens = {};
    try {
        const tenant = await Tenant.findOne({ subdomain: 'swiggy', isActive: true });
        if (!tenant) throw new Error('Swiggy tenant not found. Run seedTenants.js first.');

        const passwordHash = await bcrypt.hash(PASSWORD, 10);
        const ids = {};
        for (const role of ['admin', 'manager', 'viewer']) {
            const account = await Account.create({
                email: emailFor(role), name: `Test ${role}`, role, passwordHash,
                domain: 'food', tenantId: tenant._id, subdomain: 'swiggy',
                isEmailVerified: true, registrationStatus: 'active',
            });
            ids[role] = String(account._id);
            const res = await call('POST', '/auth/login', { email: account.email, password: PASSWORD });
            expect(`${role} can log in`, res, 200);
            tokens[role] = res.data.token;
            if (!res.data.token) throw new Error('Login failed, stopping.');
            const claims = JSON.parse(Buffer.from(res.data.token.split('.')[1], 'base64url').toString());
            check(`${role} token has role and tenantId`, claims.role === role && Boolean(claims.tenantId));
        }

        for (const role of ['admin', 'manager', 'viewer']) {
            expect(`${role} can read items`, await call('GET', '/workspace/items', null, tokens[role]), 200);
        }

        const item = { name: 'RBAC-TEST item', status: 'Live' };
        for (const [role, status] of [['admin', 201], ['manager', 201], ['viewer', 403]]) {
            const res = await call('POST', '/workspace/items', item, tokens[role]);
            expect(`${role} create returns ${status}`, res, status);
            if (res.data.item) itemIds.push(res.data.item.id);
        }

        for (const [role, status] of [['admin', 200], ['manager', 403], ['viewer', 403]]) {
            expect(`${role} status change returns ${status}`, await call('PATCH', `/workspace/items/${itemIds[0]}`, { status: 'Paused' }, tokens[role]), status);
        }

        for (const [role, status] of [['admin', 200], ['manager', 403], ['viewer', 403]]) {
            expect(`${role} list users returns ${status}`, await call('GET', '/auth/users', null, tokens[role]), status);
        }

        expect('admin can change a role', await call('PATCH', `/auth/users/${ids.viewer}/role`, { role: 'manager' }, tokens.admin), 200);
        expect('manager cannot change roles', await call('PATCH', `/auth/users/${ids.viewer}/role`, { role: 'admin' }, tokens.manager), 403);

        const reg = await call('POST', '/auth/register', { email: emailFor('new'), password: PASSWORD, domain: 'food', subdomain: 'swiggy' });
        expect('register works', reg, 201);
        const created = await Account.findOne({ email: emailFor('new') });
        check('new member defaults to viewer', created?.role === 'viewer', `(got ${created?.role})`);

        const cross = await call('GET', '/auth/users', null, tokens.admin, 'pw');
        check('swiggy token is rejected on pw', [401, 403].includes(cross.status), `(got ${cross.status})`);
    } finally {
        for (const id of itemIds) await call('DELETE', `/workspace/items/${id}`, null, tokens.admin);
        await Account.deleteMany({ email: { $in: ['admin', 'manager', 'viewer', 'new'].map(emailFor) } });
        await mongoose.disconnect();
    }
    console.log(failed ? `\n${failed} CHECK(S) FAILED` : '\nFOOD RBAC OK');
    process.exitCode = failed ? 1 : 0;
}

run().catch((error) => { console.error(`Test stopped: ${error.message}`); process.exitCode = 1; });