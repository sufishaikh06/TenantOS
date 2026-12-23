<<<<<<< HEAD
// server/routes/authRoutes.js
// Company email + password authentication with JWT.
//
//   POST /api/auth/register  -> first admin of a tenant (public), or an admin
//                               creating another user (needs an admin token)
//   POST /api/auth/login     -> returns a JWT
//   GET  /api/auth/me        -> returns the logged-in user (needs a token)
//
// Needs the tenantResolver middleware to run BEFORE this router, so that
// req.tenantDb (the tenant's own database connection) is available.
//
// Needs these environment variables (see .env.example):
//   JWT_SECRET      a long random string
//   JWT_EXPIRES_IN  optional, default "1d"

const express = require('express');
const jwt = require('jsonwebtoken');
const getUserModel = require('../models/tenant/User');

const router = express.Router();
router.use(express.json());

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

/* ----------------------------- helpers ----------------------------- */

// Name of the current tenant (for example "swiggy"), if the resolver set it.
function tenantName(req) {
  return req.tenant && req.tenant.subdomain ? req.tenant.subdomain : null;
}

// Database id of the current tenant (used by the cross-tenant check).
function tenantId(req) {
  return req.tenant && req.tenant._id ? String(req.tenant._id) : null;
}

function signToken(user, req) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set in the environment');
  }
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      outletId: user.outletId,
      tenantId: tenantId(req),
      tenant: tenantName(req),
    },
    process.env.JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// Reads "Authorization: Bearer <token>" and returns the payload, or null.
function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);

    // A token from one tenant must never work on another tenant.
    const currentName = tenantName(req);
    if (currentName && payload.tenant && payload.tenant !== currentName) return null;

    const currentId = tenantId(req);
    if (currentId && payload.tenantId && payload.tenantId !== currentId) return null;

    return payload;
  } catch (err) {
    return null;
  }
}

function handleError(res, err) {
  if (err.name === 'ValidationError') {
    const errors = {};
    Object.keys(err.errors).forEach((field) => {
      errors[field] = err.errors[field].message;
    });
    return res.status(400).json({ message: 'Validation failed', errors });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'A user with this email already exists' });
  }
  console.error('Auth error:', err.message);
  return res.status(500).json({ message: 'Server error' });
}

// Every auth request must belong to a resolved tenant.
router.use((req, res, next) => {
  if (!req.tenantDb) {
    return res.status(400).json({ message: 'Tenant could not be resolved' });
  }
  next();
});

/* ----------------------------- register ---------------------------- */

router.post('/register', async (req, res) => {
  try {
    const User = getUserModel(req.tenantDb);
    const { name, email, password, role, outletId } = req.body || {};

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: 'Name, email and password are required' });
    }

    const userCount = await User.countDocuments();
    const isFirstUser = userCount === 0;

    let newRole;
    let newOutletId;

    if (isFirstUser) {
      // The first account of a tenant is always its admin.
      newRole = 'admin';
      newOutletId = null;
    } else {
      // After that, only a logged-in admin can create users.
      const caller = readToken(req);
      if (!caller) {
        return res.status(401).json({ message: 'Login required' });
      }
      if (caller.role !== 'admin') {
        return res.status(403).json({ message: 'Only an admin can create users' });
      }
      newRole = role || 'manager';
      newOutletId = outletId || null;
    }

    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: newRole,
      outletId: newOutletId,
    });

    const body = { message: 'User registered', user };
    if (isFirstUser) body.token = signToken(user, req); // first admin is logged in
    return res.status(201).json(body);
  } catch (err) {
    return handleError(res, err);
  }
});

/* ------------------------------- login ----------------------------- */

router.post('/login', async (req, res) => {
  try {
    const User = getUserModel(req.tenantDb);
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // password is hidden by default, so ask for it explicitly
    const user = await User.findOne({
      email: String(email).toLowerCase(),
    }).select('+password');

    // Same message for "no such user" and "wrong password"
    const invalid = () =>
      res.status(401).json({ message: 'Invalid email or password' });

    if (!user) return invalid();

    const matches = await user.comparePassword(password);
    if (!matches) return invalid();

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'This account is inactive' });
    }

    await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() });

    return res.json({
      message: 'Login successful',
      token: signToken(user, req),
      user, // toJSON removes the password
    });
  } catch (err) {
    return handleError(res, err);
  }
});

/* -------------------------------- me ------------------------------- */

router.get('/me', async (req, res) => {
  try {
    const caller = readToken(req);
    if (!caller) return res.status(401).json({ message: 'Login required' });

    const User = getUserModel(req.tenantDb);
    const user = await User.findById(caller.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    return res.json({ user });
  } catch (err) {
    return handleError(res, err);
  }
});

module.exports = router;
=======
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Account = require('../models/master/Account');
const { provisionTenantForAccount } = require('../utils/tenantProvisioning');

const router = express.Router();
const allowedDomains = ['food', 'cosmetics', 'education'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeSubdomain(companyName) {
  return companyName.toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'workspace';
}

// Step 1: Save company registration details in the master database.
router.post('/register', async (req, res) => {
  try {
    const companyName = String(req.body.companyName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const domain = String(req.body.domain || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!companyName || companyName.length > 120 || !emailPattern.test(email) ||
        !allowedDomains.includes(domain) || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Enter valid company details, domain, email and a password of at least 8 characters.' });
    }

    const existing = await Account.findOne({ email });
    if (existing?.isEmailVerified) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists. Please log in.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const base = makeSubdomain(companyName);
    const emailSuffix = email.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 8) || 'team';
    const subdomain = existing?.subdomain || `${base}-${emailSuffix}`;

    const account = existing || new Account({ companyName, email, domain, passwordHash, subdomain });
    account.companyName = companyName;
    account.domain = domain;
    account.passwordHash = passwordHash;
    account.isEmailVerified = false;
    account.registrationStatus = 'pending';
    await account.save();

    return res.status(201).json({
      success: true,
      message: 'Registration details saved. Continue to the demo OTP verification.',
      registrationId: String(account._id),
      email: account.email,
      subdomain: account.subdomain,
    });
  } catch (error) {
    console.error('[Auth:Register]', error);
    return res.status(500).json({ success: false, message: 'Could not save registration details.' });
  }
});

// Step 2: DEMO ONLY. Any six numeric digits are accepted; no email is sent.
router.post('/verify-demo-otp', async (req, res) => {
  try {
    const registrationId = String(req.body.registrationId || '');
    const otp = String(req.body.otp || '');
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: 'Enter any six-digit demo OTP.' });
    }

    const account = await Account.findById(registrationId);
    if (!account) return res.status(404).json({ success: false, message: 'Registration not found. Please start again.' });

    // Provision the isolated tenant workspace before activating the account.
    // If provisioning fails, the account remains pending and can be retried safely.
    const tenant = await provisionTenantForAccount(account);
    account.isEmailVerified = true;
    account.registrationStatus = 'active';
    await account.save();

    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ success: false, message: 'JWT_SECRET is not configured on the server.' });

    const token = jwt.sign({
      accountId: String(account._id),
      role: "Admin",
      tenantId: String(tenant._id),
      subdomain: account.subdomain,
      businessDomain: account.domain,
      email: account.email,
    }, secret, { expiresIn: '8h' });

    return res.json({
      success: true,
      message: 'Demo email verification successful and tenant workspace is ready.',
      token,
      user: { id: String(account._id), name: account.companyName, email: account.email, role: 'Admin' },
      tenant: {
        id: String(tenant._id),
        name: tenant.name,
        subdomain: tenant.subdomain,
        domain: account.domain,
        theme: tenant.theme,
      },
      businessDomain: account.domain,
    });
  } catch (error) {
    console.error('[Auth:DemoOTP]', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Could not verify the demo registration or provision its workspace.',
    });
  }
});

// Login checks the master account and ensures older active accounts have a workspace.
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const domain = String(req.body.domain || '').trim().toLowerCase();
    if (!emailPattern.test(email) || !password || !allowedDomains.includes(domain)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email, password and business domain.' });
    }

    const account = await Account.findOne({ email });
    if (!account || !(await bcrypt.compare(password, account.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!account.isEmailVerified || account.registrationStatus !== 'active') {
      return res.status(403).json({ success: false, message: 'Please complete account verification before logging in.' });
    }
    if (account.domain !== domain) {
      return res.status(403).json({ success: false, message: `This account is registered for the ${account.domain} domain.` });
    }

    // Backfill a missing tenant record for accounts registered before provisioning was added.
    const tenant = await provisionTenantForAccount(account);

    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ success: false, message: 'JWT_SECRET is not configured on the server.' });
    const token = jwt.sign({
      accountId: String(account._id),
      role: "Admin",
      tenantId: String(tenant._id),
      subdomain: account.subdomain,
      businessDomain: account.domain,
      email: account.email,
    }, secret, { expiresIn: '8h' });

    return res.json({
      success: true,
      token,
      user: { id: String(account._id), name: account.companyName, email: account.email, role: 'Admin' },
      tenant: {
        id: String(tenant._id),
        name: tenant.name,
        subdomain: tenant.subdomain,
        domain: account.domain,
        theme: tenant.theme,
      },
      businessDomain: account.domain,
    });
  } catch (error) {
    console.error('[Auth:Login]', error);
    return res.status(500).json({ success: false, message: error.message || 'Login failed. Please try again.' });
  }
});

module.exports = router;
>>>>>>> origin/main
