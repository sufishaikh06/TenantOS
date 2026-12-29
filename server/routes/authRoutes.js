
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const Account = require('../models/master/Account');
const Tenant = require('../models/master/Tenant');
const Role = require('../models/master/Role');

const { provisionTenantForAccount } = require('../utils/tenantProvisioning');
const { normalizeDomain, toDomainSlug, slugifySubdomain } = require('../utils/domainUtils');
const { resolveTenant } = require('../middleware/tenantResolver');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/rbacMiddleware');
const { SYSTEM_ROLES } = require('../utils/permissionCatalog');

const router = express.Router();

const allowedDomains = ['food', 'cosmetics', 'education'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeSubdomain(companyName) {
  return slugifySubdomain(companyName);
}

function publicTenant(tenant) {
  return {
    id: String(tenant._id),
    name: tenant.name,
    subdomain: tenant.subdomain,
    domain: tenant.domain,
    theme: tenant.theme,
  };
}

function publicUser(account) {
  return {
    id: String(account._id),
    email: account.email,
    name: account.companyName,
    role: account.role || 'admin',
  };
}

// Step 1: Save company registration details in the master database.
router.post('/register', async (req, res) => {
  try {
    const companyName = String(req.body.companyName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const domain = toDomainSlug(req.body.domain);
    const password = String(req.body.password || '');

    if (
      !companyName ||
      companyName.length > 120 ||
      !emailPattern.test(email) ||
      !allowedDomains.includes(domain) ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: 'Enter valid company details, domain, email and a password of at least 8 characters.',
      });
    }

    const existing = await Account.findOne({ email });

    if (existing?.isEmailVerified) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please log in.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const base = makeSubdomain(companyName);
    const emailSuffix =
      email.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 8) || 'team';

    const subdomain = existing?.subdomain || `${base}-${emailSuffix}`;

    const account =
      existing ||
      new Account({ companyName, email, domain, passwordHash, subdomain });

    account.companyName = companyName;
    account.domain = domain;
    account.passwordHash = passwordHash;
    account.isEmailVerified = false;
    account.registrationStatus = 'pending';
    account.role = account.role || 'admin';

    const tenant = await provisionTenantForAccount(account);

    account.tenantId = tenant._id;
    await account.save();

    return res.status(201).json({
      success: true,
      message: 'Registration details saved. Continue to the demo OTP verification.',
      registrationId: String(account._id),
      email: account.email,
      subdomain: account.subdomain,
      tenant: publicTenant(tenant),
    });
  } catch (error) {
    console.error('[Auth:Register]', error);

    return res.status(500).json({
      success: false,
      message: 'Could not save registration details.',
    });
  }
});

// Step 2: DEMO ONLY. Any six numeric digits are accepted; no email is sent.
router.post('/verify-demo-otp', async (req, res) => {
  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'JWT_SECRET is not configured on the server.',
      });
    }

    const registrationId = String(req.body.registrationId || '');
    const otp = String(req.body.otp || '');

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Enter any six-digit demo OTP.',
      });
    }

    const account = await Account.findById(registrationId);

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found. Please start again.',
      });
    }

    // Provision the isolated tenant workspace before activating the account.
    const tenant = await provisionTenantForAccount(account);

    account.tenantId = tenant._id;
    account.isEmailVerified = true;
    account.registrationStatus = 'active';

    await account.save();

    const token = jwt.sign(
      {
        accountId: String(account._id),
        userId: String(account._id),
        role: account.role || 'admin',
        tenantId: String(tenant._id),
        subdomain: account.subdomain,
        domain: toDomainSlug(tenant.domain),
        email: account.email,
      },
      secret,
      { expiresIn: '8h' }
    );

    return res.json({
      success: true,
      message: 'Demo email verification successful and tenant workspace is ready.',
      token,
      user: publicUser(account),
      tenant: publicTenant(tenant),
      businessDomain: account.domain,
    });
  } catch (error) {
    console.error('[Auth:DemoOTP]', error);

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        'Could not verify the demo registration or provision its workspace.',
    });
  }
});

// Login checks the master account and ensures older active accounts have a workspace.
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const domain = toDomainSlug(req.body.domain);

    if (!emailPattern.test(email) || !password || !allowedDomains.includes(domain)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid email, password and business domain.',
      });
    }

    const account = await Account.findOne({ email });

    if (!account || !(await bcrypt.compare(password, account.passwordHash))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!account.isEmailVerified || account.registrationStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Please complete account verification before logging in.',
      });
    }

    if (String(account.domain).toLowerCase() !== domain) {
      return res.status(403).json({
        success: false,
        message: `This account is registered for the ${account.domain} domain.`,
      });
    }

    // Backfill a missing tenant record for older active accounts.
    const tenant = await provisionTenantForAccount(account);

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'JWT_SECRET is not configured on the server.',
      });
    }

    const token = jwt.sign(
      {
        accountId: String(account._id),
        userId: String(account._id),
        role: account.role || 'admin',
        tenantId: String(tenant._id),
        subdomain: account.subdomain,
        domain: toDomainSlug(tenant.domain),
        email: account.email,
      },
      secret,
      { expiresIn: '8h' }
    );

    return res.json({
      success: true,
      token,
      user: publicUser(account),
      tenant: publicTenant(tenant),
      businessDomain: account.domain,
    });
  } catch (error) {
    console.error('[Auth:Login]', error);

    return res.status(500).json({
      success: false,
      message: error.message || 'Login failed. Please try again.',
    });
  }
});

// GET /api/auth/users — tenant-scoped member roster.
router.get(
  '/users',
  resolveTenant,
  authMiddleware,
  requirePermission('users', 'read', '*'),
  async (req, res) => {
    try {
      const members = await Account.find({
        subdomain: req.tenant.subdomain,
      })
        .select('_id companyName email role registrationStatus createdAt')
        .sort({ createdAt: 1 })
        .lean();

      return res.json({
        success: true,
        users: members.map((member) => ({
          id: String(member._id),
          name: member.companyName,
          email: member.email,
          role: member.role || 'admin',
          status: member.registrationStatus || 'active',
          joinedAt: member.createdAt,
        })),
      });
    } catch (error) {
      console.error('[Auth:Users] Failed to list tenant users:', error);

      return res.status(500).json({
        success: false,
        message: 'Could not retrieve workspace members.',
      });
    }
  }
);

// PATCH /api/auth/users/:userId/role — assign an active tenant role.
router.patch(
  '/users/:userId/role',
  resolveTenant,
  authMiddleware,
  requirePermission('users', 'manage', '*'),
  async (req, res) => {
    try {
      const { userId } = req.params;
      const roleSlug = String(req.body?.role || '').toLowerCase().trim();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(roleSlug)) {
        return res.status(400).json({
          success: false,
          message: 'Choose a valid role.',
        });
      }

      const isDefaultRole = Boolean(SYSTEM_ROLES[roleSlug]);

      const tenantRole = await Role.findOne({
        tenantId: req.tenant._id,
        slug: roleSlug,
      }).lean();

      if (!isDefaultRole && !tenantRole) {
        return res.status(404).json({
          success: false,
          message: 'The selected role does not exist in this workspace.',
        });
      }

      if (tenantRole && tenantRole.isActive === false) {
        return res.status(403).json({
          success: false,
          message: 'This role is disabled and cannot be assigned.',
        });
      }

      const member = await Account.findOne({
        _id: userId,
        subdomain: req.tenant.subdomain,
      });

      if (!member) {
        return res.status(404).json({
          success: false,
          message: 'Workspace member not found.',
        });
      }

      member.role = roleSlug;
      await member.save();

      return res.json({
        success: true,
        message:
          'Member role updated. The new permissions apply the next time this member signs in.',
        user: {
          id: String(member._id),
          name: member.companyName,
          email: member.email,
          role: member.role,
          status: member.registrationStatus,
        },
      });
    } catch (error) {
      console.error('[Auth:Users] Failed to assign role:', error);

      return res.status(500).json({
        success: false,
        message: 'Could not update member role.',
      });
    }
  }
);

// GET /api/auth/me — return the currently authenticated account and tenant.
router.get('/me', resolveTenant, authMiddleware, async (req, res) => {
  try {
    const account = await Account.findById(
      req.user.accountId || req.user.userId
    ).lean();

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Authenticated account not found.',
      });
    }

    return res.json({
      success: true,
      user: publicUser(account),
      tenant: publicTenant(req.tenant),
    });
  } catch (error) {
    console.error('[Auth:Me]', error);

    return res.status(500).json({
      success: false,
      message: 'Could not retrieve the authenticated account.',
    });
  }
});

module.exports = router;
