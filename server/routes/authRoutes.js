
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Account = require('../models/master/Account');
const Tenant = require('../models/master/Tenant');
const { provisionTenantForAccount } = require('../utils/tenantProvisioning');
const { normalizeDomain, toDomainSlug, slugifySubdomain } = require('../utils/domainUtils');
const { resolveTenant } = require('../middleware/tenantResolver');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
const allowedDomains = ['food', 'cosmetics', 'education'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeSubdomain(companyName) {
  return slugifySubdomain(companyName);
}

function publicTenant(tenant) {
  return {
    id: String(tenant._id), name: tenant.name, subdomain: tenant.subdomain,
    domain: tenant.domain, theme: tenant.theme,
  };
}

function publicUser(account) {
  return { id: String(account._id), email: account.email, name: account.companyName, role: account.role || 'Admin' };
}

// Step 1: Save company registration details in the master database.
router.post('/register', async (req, res) => {
  try {
    const companyName = String(req.body.companyName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const domain = toDomainSlug(req.body.domain);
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
    account.role = account.role || 'Admin';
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
    return res.status(500).json({ success: false, message: 'Could not save registration details.' });
  }
});

// Step 2: DEMO ONLY. Any six numeric digits are accepted; no email is sent.
router.post('/verify-demo-otp', async (req, res) => {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ success: false, message: 'JWT_SECRET is not configured on the server.' });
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
    account.tenantId = tenant._id;
    account.isEmailVerified = true;
    account.registrationStatus = 'active';
    await account.save();

    const token = jwt.sign({
      accountId: String(account._id),
      userId: String(account._id),
      role: account.role || 'Admin',
      tenantId: String(tenant._id),
      subdomain: account.subdomain,
      domain: toDomainSlug(tenant.domain),
      email: account.email,
    }, secret, { expiresIn: '8h' });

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
      message: error.message || 'Could not verify the demo registration or provision its workspace.',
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
      return res.status(400).json({ success: false, message: 'Enter a valid email, password and business domain.' });
    }

    const account = await Account.findOne({ email });
    if (!account || !(await bcrypt.compare(password, account.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!account.isEmailVerified || account.registrationStatus !== 'active') {
      return res.status(403).json({ success: false, message: 'Please complete account verification before logging in.' });
    }
    if (String(account.domain).toLowerCase() !== domain) {
      return res.status(403).json({ success: false, message: `This account is registered for the ${account.domain} domain.` });
    }

    // Backfill a missing tenant record for accounts registered before provisioning was added.
    const tenant = await provisionTenantForAccount(account);

    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ success: false, message: 'JWT_SECRET is not configured on the server.' });
    const token = jwt.sign({
      accountId: String(account._id),
      userId: String(account._id),
      role: account.role || 'Admin',
      tenantId: String(tenant._id),
      subdomain: account.subdomain,
      domain: toDomainSlug(tenant.domain),
      email: account.email,
    }, secret, { expiresIn: '8h' });

    return res.json({
      success: true,
      token,
      user: publicUser(account),
      tenant: publicTenant(tenant),
      businessDomain: account.domain,
    });
  } catch (error) {
    console.error('[Auth:Login]', error);
    return res.status(500).json({ success: false, message: error.message || 'Login failed. Please try again.' });
  }
});

router.get('/me', resolveTenant, authMiddleware, async (req, res) => {
  const account = await Account.findById(req.user.accountId || req.user.userId).lean();
  if (!account) return res.status(404).json({ success: false, message: 'Authenticated account not found.' });
  return res.json({ success: true, user: publicUser(account), tenant: { id: String(req.tenant._id), name: req.tenant.name, subdomain: req.tenant.subdomain, domain: req.tenant.domain, theme: req.tenant.theme } });
});

module.exports = router;
