const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Account = require('../models/master/Account');
const Tenant = require('../models/master/Tenant');
const { normalizeDomain, toDomainSlug, isValidSubdomain, sanitizeTenantForClient } = require('../utils/domainUtils');
const { resolveTenant, resolveTenantRegistry } = require('../middleware/tenantResolver');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const handoffStore = new Map();
const HANDOFF_TTL_MS = 60 * 1000;

function cleanupHandoffs() {
  const now = Date.now();
  for (const [code, entry] of handoffStore) if (entry.expiresAt <= now) handoffStore.delete(code);
}
const handoffCleanupTimer = setInterval(cleanupHandoffs, 15 * 1000);
if (typeof handoffCleanupTimer.unref === 'function') handoffCleanupTimer.unref();

function createHandoff(account, tenant, remember) {
  cleanupHandoffs();
  const code = crypto.randomBytes(32).toString('hex');
  handoffStore.set(code, {
    accountId: String(account._id),
    tenantId: String(tenant._id),
    subdomain: String(tenant.subdomain).toLowerCase(),
    domain: toDomainSlug(tenant.domain),
    role: account.role || 'Admin',
    remember: remember === true,
    expiresAt: Date.now() + HANDOFF_TTL_MS,
  });
  return code;
}

function publicTenant(tenant) {
  return sanitizeTenantForClient(tenant);
}

function publicUser(account) {
  return {
    id: String(account._id),
    userId: String(account._id),
    accountId: String(account._id),
    email: account.email,
    name: account.name || account.companyName || '',
    role: account.role || 'Admin',
    tenantId: account.tenantId ? String(account.tenantId) : undefined,
    subdomain: account.subdomain,
    domain: toDomainSlug(account.domain),
  };
}

function signAccount(account, tenant) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured.');
  return jwt.sign({
    userId: String(account._id),
    accountId: String(account._id),
    email: account.email,
    name: account.name || account.companyName || '',
    role: account.role || 'Admin',
    tenantId: String(tenant._id),
    subdomain: tenant.subdomain,
    domain: toDomainSlug(tenant.domain),
  }, process.env.JWT_SECRET, { expiresIn: '8h' });
}

router.post('/register', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const domain = normalizeDomain(req.body.domain);
    const subdomain = String(req.body.subdomain || req.headers['x-tenant-subdomain'] || '').trim().toLowerCase();
    if (!emailPattern.test(email) || password.length < 8 || !domain || !isValidSubdomain(subdomain)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email, organization, domain and a password of at least 8 characters.' });
    }

    const tenant = await Tenant.findOne({ subdomain, domain, isActive: true }).select('+dbUri');
    if (!tenant) {
      const sameSubdomain = await Tenant.findOne({ subdomain, isActive: true }).select('+dbUri');
      return res.status(sameSubdomain ? 400 : 404).json({ success: false, message: sameSubdomain ? 'The selected organization does not belong to this domain.' : 'That organization is not available.' });
    }
    const existing = await Account.findOne({ email }).select('+passwordHash');
    if (existing?.isEmailVerified) return res.status(409).json({ success: false, message: 'An account with this email already exists. Please log in.' });

    const account = existing || new Account({ email });
    account.email = email;
    account.name = String(req.body.name || tenant.name).trim();
    account.companyName = tenant.name;
    account.domain = toDomainSlug(domain);
    account.passwordHash = await bcrypt.hash(password, 12);
    account.tenantId = tenant._id;
    account.subdomain = tenant.subdomain;
    account.isEmailVerified = false;
    account.registrationStatus = 'pending';
    account.role = account.role || 'Admin';
    await account.save();

    return res.status(201).json({ success: true, message: 'Registration details saved. Continue to the demo OTP verification.', registrationId: String(account._id), email: account.email, subdomain: account.subdomain, tenant: publicTenant(tenant) });
  } catch (error) {
    console.error(`[Auth:Register] ${error.message}`);
    return res.status(500).json({ success: false, message: 'Could not save registration details.' });
  }
});

router.post('/verify-demo-otp', async (req, res) => {
  try {
    const registrationId = String(req.body.registrationId || '');
    const otp = String(req.body.otp || '');
    if (!/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: 'Enter any six-digit demo OTP.' });
    const account = await Account.findById(registrationId).select('+passwordHash');
    if (!account) return res.status(404).json({ success: false, message: 'Registration not found. Please start again.' });
    if (account.isEmailVerified || account.registrationStatus !== 'pending') {
      return res.status(409).json({ success: false, message: 'This registration is already verified or no longer pending.' });
    }
    const tenant = await Tenant.findOne({ _id: account.tenantId, subdomain: account.subdomain, isActive: true }).select('+dbUri');
    if (!tenant) return res.status(400).json({ success: false, message: 'Registration is not linked to an active organization workspace.' });
    account.isEmailVerified = true;
    account.registrationStatus = 'active';
    await account.save();
    const token = signAccount(account, tenant);
    const handoffCode = createHandoff(account, tenant, false);
    return res.json({ success: true, message: 'Demo email verification successful.', token, handoffCode, user: publicUser(account), tenant: publicTenant(tenant), businessDomain: toDomainSlug(tenant.domain) });
  } catch (error) {
    console.error(`[Auth:DemoOTP] ${error.message}`);
    return res.status(500).json({ success: false, message: 'Could not verify the demo registration.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const requestedDomain = req.body.domain ? normalizeDomain(req.body.domain) : null;
    if (!emailPattern.test(email) || !password || (req.body.domain && !requestedDomain)) return res.status(400).json({ success: false, message: 'Enter a valid email and password.' });
    const account = await Account.findOne({ email }).select('+passwordHash');
    if (!account || !(await bcrypt.compare(password, account.passwordHash))) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    if (!account.isEmailVerified || account.registrationStatus !== 'active') return res.status(403).json({ success: false, message: 'Please complete account verification before logging in.' });
    const tenant = await Tenant.findOne({ _id: account.tenantId, subdomain: account.subdomain, isActive: true }).select('+dbUri');
    if (!tenant) return res.status(400).json({ success: false, message: 'This account is not linked to an active organization workspace.' });
    if (requestedDomain && normalizeDomain(tenant.domain) !== requestedDomain) return res.status(403).json({ success: false, message: `This account belongs to the ${tenant.domain} domain.` });
    const requestedSubdomain = String(req.body.subdomain || req.headers['x-tenant-subdomain'] || '').trim().toLowerCase();
    if (requestedSubdomain && requestedSubdomain !== tenant.subdomain.toLowerCase()) return res.status(403).json({ success: false, message: 'This account belongs to a different organization workspace.' });
    const token = signAccount(account, tenant);
    const handoffCode = createHandoff(account, tenant, req.body.remember === true);
    return res.json({ success: true, token, handoffCode, user: publicUser(account), tenant: publicTenant(tenant), businessDomain: toDomainSlug(tenant.domain) });
  } catch (error) {
    console.error(`[Auth:Login] ${error.message}`);
    return res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
  }
});

router.post('/exchange-handoff', resolveTenantRegistry, async (req, res) => {
  try {
    cleanupHandoffs();
    const code = String(req.body?.code || '').trim();
    const entry = handoffStore.get(code);
    if (!entry || entry.expiresAt <= Date.now()) {
      if (entry) handoffStore.delete(code);
      return res.status(401).json({ success: false, message: 'The sign-in handoff is invalid, expired, or already used.' });
    }
    if (entry.subdomain !== String(req.tenant?.subdomain || '').toLowerCase()) {
      return res.status(403).json({ success: false, message: 'This sign-in handoff belongs to a different organization workspace.' });
    }
    const account = await Account.findOne({ _id: entry.accountId, tenantId: entry.tenantId }).select('+passwordHash');
    if (!account || !account.isEmailVerified || account.registrationStatus !== 'active') {
      return res.status(401).json({ success: false, message: 'The account linked to this handoff is no longer active.' });
    }
    const tenant = await Tenant.findOne({ _id: entry.tenantId, subdomain: entry.subdomain, isActive: true });
    if (!tenant) return res.status(401).json({ success: false, message: 'The organization workspace is no longer active.' });
    const token = signAccount(account, tenant);
    handoffStore.delete(code);
    return res.json({ success: true, token, remember: entry.remember, user: publicUser(account), tenant: publicTenant(tenant) });
  } catch (error) {
    console.error(`[Auth:Handoff] ${error.message}`);
    return res.status(500).json({ success: false, message: 'Could not complete the sign-in handoff.' });
  }
});

router.get('/me', resolveTenant, authMiddleware, async (req, res) => {
  const account = await Account.findById(req.user.accountId || req.user.userId).lean();
  if (!account) return res.status(404).json({ success: false, message: 'Authenticated account not found.' });
  return res.json({ success: true, user: publicUser(account), tenant: publicTenant(req.tenant) });
});
/* ------------------------- admin: user management ------------------------ */

// ADJUST: copy the authentication middleware + requirePermission imports from
// rbacRoutes.js, with the exact names that file uses.
// const { requireAuth } = require('../middleware/authMiddleware');
// const { requirePermission } = require('../middleware/rbacMiddleware');

const callerIdOf = (req) =>
  String(
    (req.user && (req.user.id || req.user._id)) ||
      (req.auth && (req.auth.id || req.auth._id)) ||
      ''
  );

// GET /api/auth/users : every member of this tenant
router.get('/users', requireAuth, requirePermission('users', 'read'), async (req, res) => {
  try {
    const User = getUserModel(req.tenantDb);
    const users = await User.find().sort({ createdAt: -1 });
    return res.json({ users });
  } catch (err) {
    return handleError(res, err);
  }
});

// PATCH /api/auth/users/:id/role  body: { role, outletId? }
router.patch('/users/:id/role', requireAuth, requirePermission('users', 'update'), async (req, res) => {
  try {
    const User = getUserModel(req.tenantDb);
    const nextRole = normalizeRole(req.body && req.body.role, null);
    if (!nextRole) {
      return res.status(400).json({ message: `Role must be one of: ${ROLES.join(', ')}` });
    }
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found' });

    if (String(target._id) === callerIdOf(req)) {
      return res.status(400).json({ message: 'You cannot change your own role' });
    }

    if (target.role === 'admin' && nextRole !== 'admin') {
      const admins = await User.countDocuments({ role: 'admin' });
      if (admins <= 1) {
        return res.status(400).json({ message: 'A tenant must keep at least one admin' });
      }
    }

    if (nextRole === 'manager' && !target.outletId) {
      if (!req.body.outletId) {
        return res.status(400).json({ message: 'A manager must be assigned to an outlet (outletId)' });
      }
      target.outletId = req.body.outletId;
    }

    target.role = nextRole;
    await target.save();
    return res.json({ message: 'Role updated', user: target });
  } catch (err) {
    return handleError(res, err);
  }
});

module.exports = router;
const { ROLES } = getUserModel;

// Returns a clean lowercase role, the fallback when empty, or null if invalid.
function normalizeRole(value, fallback = 'viewer') {
  if (value === undefined || value === null || value === '') return fallback;
  const role = String(value).trim().toLowerCase();
  return ROLES.includes(role) ? role : null;
}