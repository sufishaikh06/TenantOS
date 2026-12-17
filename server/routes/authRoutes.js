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