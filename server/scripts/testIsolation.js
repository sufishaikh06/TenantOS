const path = require('path');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const args = process.argv.slice(2);
const isLiveMode = args.includes('--live');
const urlArg = args.find((a) => a.startsWith('--url='));
const protectedPathArg = args.find((a) => a.startsWith('--protected-path='));

const BASE_URL = (
    (urlArg ? urlArg.slice('--url='.length) : process.env.TEST_BASE_URL) ||
    'http://localhost:5000'
).replace(/\/+$/, '');

const PROTECTED_PATH = protectedPathArg
    ? protectedPathArg.slice('--protected-path='.length)
    : process.env.TEST_PROTECTED_PATH || '';

const MOCK_TENANTS = [
    {
        _id: '65f000000000000000000001',
        name: 'PhysicsWallah',
        subdomain: 'pw',
        domain: 'education',
        dbUri: 'mongodb://mock/tenant_pw',
        isActive: true,
    },
    {
        _id: '65f000000000000000000002',
        name: 'Swiggy',
        subdomain: 'swiggy',
        domain: 'food',
        dbUri: 'mongodb://mock/tenant_swiggy',
        isActive: true,
    },
    {
        _id: '65f000000000000000000003',
        name: 'Nykaa',
        subdomain: 'nykaa',
        domain: 'cosmetics',
        dbUri: 'mongodb://mock/tenant_nykaa',
        isActive: true,
    },
    {
        _id: '65f000000000000000000004',
        name: 'Archived Tenant',
        subdomain: 'archived',
        domain: 'education',
        dbUri: 'mongodb://mock/tenant_archived',
        isActive: false,
    },
];

const results = [];

function safeErrorMessage(error) {
    return String(error?.message || 'Unknown error')
        .replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '[redacted-db-uri]')
        .replace(/(jwt|password|secret)[^\s:=]*\s*[:=]\s*[^\s]+/gi, '$1=[redacted]');
}

const record = (name, passed, detail) => {
    results.push({ name, passed, detail });
    const tag = passed ? 'PASS' : 'FAIL';
    console.log(`[${tag}] ${name} — ${detail}`);
};

const createMockRes = () => ({
    statusCode: 200,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(payload) {
        this.body = payload;
        return this;
    },
});

const runMiddleware = async (middleware, req) => {
    const res = createMockRes();
    let nextCalled = false;
    await Promise.resolve(
        middleware(req, res, () => {
            nextCalled = true;
        })
    );
    return { nextCalled, statusCode: res.statusCode, body: res.body };
};

const signToken = (payload, secret, options = { expiresIn: '15m' }) =>
    jwt.sign(payload, secret, options);

// Track accounts to cleanup
const cleanupAccountIds = [];

// Helper to create a temporary active account
async function createTempAccount(tenantId, subdomain, role, email) {
    const Account = require('../models/master/Account');
    const passwordHash = await bcrypt.hash('Temp@123456', 10);
    const account = new Account({
        email: email.toLowerCase(),
        name: `Temp Test User`,
        companyName: `Temp Test Company`,
        domain: subdomain === 'swiggy' ? 'food' : subdomain === 'nykaa' ? 'cosmetics' : 'education',
        tenantId,
        subdomain: subdomain.toLowerCase(),
        role,
        passwordHash,
        isEmailVerified: true,
        registrationStatus: 'active',
    });
    await account.save();
    cleanupAccountIds.push(account._id);
    return account;
}

const runUnitIsolationTests = async () => {
    console.log('\n=== TenantOS Cross-Tenant Isolation Suite (Middleware Mode) ===\n');

    const originalJwtSecret = process.env.JWT_SECRET;
    const testSecret = originalJwtSecret || 'tenantos-local-isolation-test-secret';
    process.env.JWT_SECRET = testSecret;

    const tenantModelPath = require.resolve('../models/master/Tenant');
    const connMgrPath = require.resolve('../utils/connectionManager');
    const tenantResolverPath = require.resolve('../middleware/tenantResolver');

    const originalTenantCache = require.cache[tenantModelPath];
    const originalConnMgrCache = require.cache[connMgrPath];
    const originalResolverCache = require.cache[tenantResolverPath];

    const poolHandles = new Map();

    const mockTenantModel = {
        findOne(query = {}) {
            const match =
                MOCK_TENANTS.find(
                    (t) =>
                        t.subdomain === query.subdomain &&
                        (query.isActive === undefined || t.isActive === query.isActive)
                ) || null;
            return {
                lean: async () => match,
            };
        },
    };

    const mockConnectionManager = {
        async getTenantConnection(tenant) {
            if (!poolHandles.has(tenant.subdomain)) {
                poolHandles.set(tenant.subdomain, {
                    name: tenant.subdomain,
                    dbUri: tenant.dbUri,
                    poolId: Symbol(`pool_${tenant.subdomain}`),
                });
            }
            return poolHandles.get(tenant.subdomain);
        },
    };

    try {
        require.cache[tenantModelPath] = {
            id: tenantModelPath,
            filename: tenantModelPath,
            loaded: true,
            exports: mockTenantModel,
        };
        require.cache[connMgrPath] = {
            id: connMgrPath,
            filename: connMgrPath,
            loaded: true,
            exports: mockConnectionManager,
        };
        delete require.cache[tenantResolverPath];

        const { resolveTenant } = require('../middleware/tenantResolver');
        const {
            authMiddleware,
            requireRole,
            requireAdmin,
        } = require('../middleware/authMiddleware');

        const pw = MOCK_TENANTS[0];
        const swiggy = MOCK_TENANTS[1];

        const pwAdminToken = signToken(
            { userId: 'u_pw_1', tenantId: pw._id, subdomain: 'pw', role: 'Admin' },
            testSecret
        );
        const pwManagerToken = signToken(
            { userId: 'u_pw_2', tenantId: pw._id, subdomain: 'pw', role: 'Manager' },
            testSecret
        );
        const expiredToken = signToken(
            { userId: 'u_pw_1', tenantId: pw._id, subdomain: 'pw', role: 'Admin' },
            testSecret,
            { expiresIn: -10 }
        );
        const wrongSignatureToken = signToken(
            { userId: 'u_pw_1', tenantId: pw._id, subdomain: 'pw', role: 'Admin' },
            'wrong-secret-key'
        );
        const unscopedToken = signToken(
            { userId: 'u_no_tenant', role: 'Admin' },
            testSecret
        );
        const subdomainMismatchToken = signToken(
            { userId: 'u_mix', tenantId: swiggy._id, subdomain: 'nykaa', role: 'Admin' },
            testSecret
        );

        // 1. Missing subdomain -> 400
        let out = await runMiddleware(resolveTenant, { headers: {}, hostname: 'localhost' });
        record(
            'Missing subdomain rejected',
            !out.nextCalled && out.statusCode === 400,
            `expected 400, got ${out.statusCode}`
        );

        // 2. Inactive tenant subdomain -> 404
        out = await runMiddleware(resolveTenant, {
            headers: { 'x-tenant-subdomain': 'archived' },
            hostname: 'localhost',
        });
        record(
            'Inactive tenant rejected',
            !out.nextCalled && out.statusCode === 404,
            `expected 404, got ${out.statusCode}`
        );

        // 3. Public route without token -> next() + attaches pw tenant & DB handle
        const pwReq = { headers: { 'x-tenant-subdomain': 'pw' }, hostname: 'localhost' };
        out = await runMiddleware(resolveTenant, pwReq);
        record(
            'Public tenant config resolution (no token)',
            out.nextCalled && pwReq.tenant?.subdomain === 'pw' && Boolean(pwReq.tenantDb),
            `nextCalled=${out.nextCalled}, tenant=${pwReq.tenant?.subdomain}`
        );

        // 4. Invalid signature JWT -> 401
        out = await runMiddleware(resolveTenant, {
            headers: {
                'x-tenant-subdomain': 'pw',
                authorization: `Bearer ${wrongSignatureToken}`,
            },
            hostname: 'localhost',
        });
        record(
            'Invalid JWT signature blocked',
            !out.nextCalled && out.statusCode === 401,
            `expected 401, got ${out.statusCode}`
        );

        // 5. Expired JWT -> 401
        out = await runMiddleware(resolveTenant, {
            headers: {
                'x-tenant-subdomain': 'pw',
                authorization: `Bearer ${expiredToken}`,
            },
            hostname: 'localhost',
        });
        record(
            'Expired JWT blocked',
            !out.nextCalled && out.statusCode === 401,
            `expected 401, got ${out.statusCode}`
        );

        // 6. JWT missing tenant scope -> 403
        out = await runMiddleware(resolveTenant, {
            headers: {
                'x-tenant-subdomain': 'pw',
                authorization: `Bearer ${unscopedToken}`,
            },
            hostname: 'localhost',
        });
        record(
            'Unscoped JWT (missing tenantId/subdomain) blocked',
            !out.nextCalled && out.statusCode === 403,
            `expected 403, got ${out.statusCode}`
        );

        // 7. Cross-tenant header access (pw token -> swiggy header) -> 403
        out = await runMiddleware(resolveTenant, {
            headers: {
                'x-tenant-subdomain': 'swiggy',
                authorization: `Bearer ${pwAdminToken}`,
            },
            hostname: 'localhost',
        });
        record(
            'resolveTenant blocks pw token on swiggy header',
            !out.nextCalled && out.statusCode === 403,
            `expected 403, got ${out.statusCode}`
        );

        // 8. Cross-tenant wildcard hostname (pw token -> swiggy.localhost) -> 403
        out = await runMiddleware(resolveTenant, {
            headers: {
                authorization: `Bearer ${pwAdminToken}`,
            },
            hostname: 'swiggy.localhost',
        });
        record(
            'resolveTenant blocks pw token on swiggy.localhost',
            !out.nextCalled && out.statusCode === 403,
            `expected 403, got ${out.statusCode}`
        );

        // 9. Mismatched subdomain claim (swiggy tenantId + nykaa subdomain) -> 403
        out = await runMiddleware(resolveTenant, {
            headers: {
                'x-tenant-subdomain': 'swiggy',
                authorization: `Bearer ${subdomainMismatchToken}`,
            },
            hostname: 'localhost',
        });
        record(
            'resolveTenant blocks subdomain claim mismatch',
            !out.nextCalled && out.statusCode === 403,
            `expected 403, got ${out.statusCode}`
        );

        // 10. authMiddleware rejects missing Bearer token -> 401
        out = await runMiddleware(authMiddleware, {
            tenant: swiggy,
            headers: {},
        });
        record(
            'authMiddleware blocks missing Bearer token',
            !out.nextCalled && out.statusCode === 401,
            `expected 401, got ${out.statusCode}`
        );

        // 11. authMiddleware rejects cross-tenant token (pw token -> swiggy) -> 403
        out = await runMiddleware(authMiddleware, {
            tenant: swiggy,
            headers: { authorization: `Bearer ${pwAdminToken}` },
        });
        record(
            'authMiddleware blocks pw token on swiggy tenant',
            !out.nextCalled && out.statusCode === 403,
            `expected 403, got ${out.statusCode}`
        );

        // 12. Valid same-tenant Admin passes resolveTenant + authMiddleware + requireAdmin
        const validAdminReq = {
            headers: {
                'x-tenant-subdomain': 'pw',
                authorization: `Bearer ${pwAdminToken}`,
            },
            hostname: 'pw.localhost',
        };
        const r1 = await runMiddleware(resolveTenant, validAdminReq);
        const r2 = await runMiddleware(authMiddleware, validAdminReq);
        const r3 = await runMiddleware(requireAdmin, validAdminReq);
        record(
            'Same-tenant Admin passes full guard chain',
            r1.nextCalled && r2.nextCalled && r3.nextCalled,
            `resolve=${r1.nextCalled}, auth=${r2.nextCalled}, admin=${r3.nextCalled}`
        );

        // 13. Same-tenant Manager blocked by requireAdmin (403) but allowed on shared guard
        const validManagerReq = {
            tenant: pw,
            headers: { authorization: `Bearer ${pwManagerToken}` },
        };
        const mAuth = await runMiddleware(authMiddleware, validManagerReq);
        const mAdmin = await runMiddleware(requireAdmin, validManagerReq);
        const mShared = await runMiddleware(
            requireRole('Admin', 'Manager'),
            validManagerReq
        );
        record(
            'Manager blocked by requireAdmin, allowed by requireRole(Admin, Manager)',
            mAuth.nextCalled && !mAdmin.nextCalled && mAdmin.statusCode === 403 && mShared.nextCalled,
            `auth=${mAuth.nextCalled}, requireAdmin=${mAdmin.statusCode}, shared=${mShared.nextCalled}`
        );

        // 14. Isolated DB connection handles per tenant
        const swiggyReq = {
            headers: { 'x-tenant-subdomain': 'swiggy' },
            hostname: 'localhost',
        };
        await runMiddleware(resolveTenant, swiggyReq);
        record(
            'Isolated tenantDb handles assigned per subdomain',
            Boolean(pwReq.tenantDb && swiggyReq.tenantDb && pwReq.tenantDb.poolId !== swiggyReq.tenantDb.poolId),
            `pw=${pwReq.tenantDb?.name}, swiggy=${swiggyReq.tenantDb?.name}, distinct=${pwReq.tenantDb?.poolId !== swiggyReq.tenantDb?.poolId}`
        );
    } finally {
        if (originalTenantCache) {
            require.cache[tenantModelPath] = originalTenantCache;
        } else {
            delete require.cache[tenantModelPath];
        }

        if (originalConnMgrCache) {
            require.cache[connMgrPath] = originalConnMgrCache;
        } else {
            delete require.cache[connMgrPath];
        }

        if (originalResolverCache) {
            require.cache[tenantResolverPath] = originalResolverCache;
        } else {
            delete require.cache[tenantResolverPath];
        }

        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    }
};

const runLiveHttpTests = async () => {
    console.log(`\n=== TenantOS Cross-Tenant Isolation Suite (Live HTTP: ${BASE_URL}) ===\n`);

    if (typeof fetch !== 'function') {
        console.error('Fatal Error: Global fetch is unavailable. Use Node.js 18 or newer.');
        process.exitCode = 1;
        return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
        console.error('Fatal Error: JWT_SECRET must be set in server/.env for --live mode.');
        process.exitCode = 1;
        return;
    }

    let pwTenantId = null;
    let masterDbError = null;
    let mongooseInstance = null;

    if (process.env.MASTER_DB_URI) {
        try {
            mongooseInstance = require('mongoose');
            await mongooseInstance.connect(process.env.MASTER_DB_URI);
            const Tenant = require('../models/master/Tenant');
            const pwDoc = await Tenant.findOne({ subdomain: 'pw', isActive: true }).lean();
            if (pwDoc?._id) {
                pwTenantId = String(pwDoc._id);
            }
        } catch (err) {
            masterDbError = err;
            console.error(`Could not query MasterDB for live tenant IDs: ${safeErrorMessage(err)}`);
        }
    }

    try {
        if (!pwTenantId) {
            record('Load real pw tenant ID', false, masterDbError ? `MasterDB lookup failed: ${masterDbError.message}` : 'MASTER_DB_URI did not return an active pw tenant.');
            return;
        }

        // Create real temporary accounts that will pass authMiddleware
        const timestamp = Date.now();
        const Account = require('../models/master/Account');

        const pwAdminAccount = await createTempAccount(
            pwTenantId,
            'pw',
            'Admin',
            `tmp_test_iso_admin_${timestamp}@pw.local`
        );
        const pwManagerAccount = await createTempAccount(
            pwTenantId,
            'pw',
            'Manager',
            `tmp_test_iso_mgr_${timestamp}@pw.local`
        );

        // Use tokens with real account IDs that pass authMiddleware
        const pwAdminToken = signToken(
            { accountId: String(pwAdminAccount._id), userId: String(pwAdminAccount._id), tenantId: pwTenantId, subdomain: 'pw', role: 'Admin' },
            secret
        );
        const pwManagerToken = signToken(
            { accountId: String(pwManagerAccount._id), userId: String(pwManagerAccount._id), tenantId: pwTenantId, subdomain: 'pw', role: 'Manager' },
            secret
        );

        const request = async (endpoint, options = {}) => {
            const res = await fetch(`${BASE_URL}${endpoint}`, options);
            let body = null;
            try { body = await res.json(); } catch { /* ignore */ }
            return { status: res.status, body };
        };

        let res = await request('/api/tenant/public-config');
        record(
            'GET /api/tenant/public-config without subdomain -> 400',
            res.status === 400,
            `expected 400, got ${res.status}`
        );

        res = await request('/api/tenant/public-config', {
            headers: { 'x-tenant-subdomain': 'pw' },
        });
        record(
            'GET /api/tenant/public-config for pw (no token) -> 200',
            res.status === 200,
            `expected 200, got ${res.status}`
        );

        res = await request('/api/tenant/public-config', {
            headers: {
                'x-tenant-subdomain': 'pw',
                authorization: 'Bearer invalid.jwt.token',
            },
        });
        record(
            'GET /api/tenant/public-config with invalid token -> 401',
            res.status === 401,
            `expected 401, got ${res.status}`
        );

        res = await request('/api/tenant/public-config', {
            headers: {
                'x-tenant-subdomain': 'swiggy',
                authorization: `Bearer ${pwAdminToken}`,
            },
        });
        record(
            'Cross-tenant GET /api/tenant/public-config (pw token on swiggy) -> 403',
            res.status === 403,
            `expected 403, got ${res.status}`
        );

        res = await request('/api/tenant/branding', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'x-tenant-subdomain': 'pw',
            },
            body: JSON.stringify({ primaryColor: '#223A5E' }),
        });
        record(
            'Unauthenticated PATCH /api/tenant/branding -> 401',
            res.status === 401,
            `expected 401, got ${res.status}`
        );

        res = await request('/api/tenant/branding', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'x-tenant-subdomain': 'swiggy',
                authorization: `Bearer ${pwAdminToken}`,
            },
            body: JSON.stringify({ primaryColor: '#223A5E' }),
        });
        record(
            'Cross-tenant PATCH /api/tenant/branding (pw token on swiggy) -> 403',
            res.status === 403,
            `expected 403, got ${res.status}`
        );

        res = await request('/api/tenant/branding', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'x-tenant-subdomain': 'pw',
                authorization: `Bearer ${pwManagerToken}`,
            },
            body: JSON.stringify({ primaryColor: '#223A5E' }),
        });
        const managerBlocked = res.status === 403;
        record(
            'Manager PATCH /api/tenant/branding on pw -> blocked',
            managerBlocked,
            managerBlocked ? '' : `expected 403 (role/permission denial), got status=${res.status}, message=${res.body?.message || 'N/A'}`
        );

        if (pwTenantId) {
            res = await request('/api/tenant/public-config', {
                headers: {
                    'x-tenant-subdomain': 'pw',
                    authorization: `Bearer ${pwAdminToken}`,
                },
            });
            record(
                'Same-tenant GET /api/tenant/public-config (pw token on pw) -> 200',
                res.status === 200,
                `expected 200, got ${res.status}`
            );
        }

        if (PROTECTED_PATH) {
            res = await request(PROTECTED_PATH, {
                headers: {
                    'x-tenant-subdomain': 'swiggy',
                    authorization: `Bearer ${pwAdminToken}`,
                },
            });
            record(
                `Cross-tenant GET ${PROTECTED_PATH} (pw token on swiggy) -> 403`,
                res.status === 403,
                `expected 403, got ${res.status}`
            );
        }
    } finally {
        // Delete temp accounts
        if (mongooseInstance) {
            const Account = require('../models/master/Account');
            for (const aid of cleanupAccountIds) {
                try {
                    await Account.findByIdAndDelete(aid);
                } catch {
                    // ignore
                }
            }
            await mongooseInstance.disconnect();
        }
    }
};

const main = async () => {
    try {
        if (isLiveMode) {
            await runLiveHttpTests();
        } else {
            await runUnitIsolationTests();
        }
    } catch (error) {
        console.error(`Test runner error: ${error.message}`);
        process.exitCode = 1;
        return;
    }

    const passedCount = results.filter((r) => r.passed).length;
    const failedCount = results.length - passedCount;

    console.log(`\nSummary: ${passedCount}/${results.length} passed, ${failedCount} failed.`);

    if (failedCount > 0) {
        process.exitCode = 1;
    }
};

main();
