const jwt = require('jsonwebtoken');
const Tenant = require('../models/master/Tenant');
const { getTenantConnection } = require('../utils/connectionManager');
const { extractSubdomainFromHost, isValidSubdomain, sanitizeTenantForClient } = require('../utils/domainUtils');

/**
 * Resolves the active tenant from the `x-tenant-subdomain` header
 * or request hostname, validates cross-tenant JWT claims when a Bearer
 * token is present, and attaches `req.tenant`, `req.tenantDb`, and `req.user`.
 */
const resolveTenantInternal = async (req, res, next, attachDb = true) => {
  try {
    const headerPresent = Object.prototype.hasOwnProperty.call(req.headers, 'x-tenant-subdomain');
    const normalizedHeader = String(req.headers['x-tenant-subdomain'] || '').toLowerCase().trim();
    const isProduction = String(process.env.NODE_ENV || '').toLowerCase() === 'production';
    const hostHeader = String(req.headers.host || req.hostname || '').toLowerCase();
    const isTrustedLocalHost = hostHeader.startsWith('localhost') || hostHeader.startsWith('127.0.0.1') || hostHeader.endsWith('.localhost');
    if (headerPresent && !isValidSubdomain(normalizedHeader)) {
      return res.status(400).json({ success: false, message: 'Tenant subdomain is malformed.' });
    }
    const configuredBaseDomain = String(process.env.TENANT_BASE_DOMAIN || process.env.BASE_DOMAIN || '').trim().toLowerCase();
    const hostSubdomain = configuredBaseDomain
      ? extractSubdomainFromHost(hostHeader)
      : extractSubdomainFromHost(hostHeader);
    if (isProduction && !hostSubdomain && !isTrustedLocalHost) {
      return res.status(400).json({ success: false, message: 'A valid tenant workspace hostname is required.' });
    }
    if (normalizedHeader && hostSubdomain && normalizedHeader !== hostSubdomain) {
      return res.status(403).json({ success: false, message: 'Tenant header does not match the request host.' });
    }
    const subdomain = normalizedHeader || hostSubdomain;

    if (!subdomain) {
      return res.status(400).json({
        success: false,
        message: 'Tenant subdomain is required.',
      });
    }

    const tenantQuery = Tenant.findOne({ subdomain, isActive: true });
    const tenant = typeof tenantQuery.select === 'function'
      ? await tenantQuery.select('+dbUri').lean()
      : await tenantQuery.lean();

    if (!tenant || tenant.isActive === false) {
      return res.status(404).json({
        success: false,
        message: 'Tenant workspace not found or inactive.',
      });
    }

    // Cross-tenant JWT verification when an Authorization Bearer token is supplied
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const jwtSecret = process.env.JWT_SECRET;

      if (!jwtSecret) {
        return res.status(500).json({
          success: false,
          message: 'Server authentication configuration error: JWT_SECRET is not set.',
        });
      }

      let decoded;
      try {
        decoded = jwt.verify(token, jwtSecret);
      } catch (jwtErr) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired authentication token.',
        });
      }

      const tokenTenantId = decoded.tenantId ? String(decoded.tenantId) : null;
      const tokenSubdomain = decoded.subdomain ? String(decoded.subdomain).toLowerCase().trim() : null;
      const resolvedTenantId = String(tenant._id);

      const idMismatch = tokenTenantId !== resolvedTenantId;
      const subdomainMismatch = tokenSubdomain !== String(tenant.subdomain).toLowerCase();

      if (!tokenTenantId || !tokenSubdomain) {
        return res.status(403).json({ success: false, message: 'Cross-tenant access denied: token missing tenant scope' });
      }
      if (idMismatch) {
        return res.status(403).json({
          success: false,
          message: 'Cross-tenant access denied: tenant mismatch',
        });
      }
      if (subdomainMismatch) {
        return res.status(403).json({ success: false, message: 'Cross-tenant access denied: subdomain mismatch' });
      }
    }

    req.tenant = sanitizeTenantForClient(tenant);
    if (attachDb) req.tenantDb = await getTenantConnection(tenant);
    next();
  } catch (error) {
    console.error(`[TenantResolver] Failed to resolve tenant: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal error resolving tenant database connection.',
    });
  }
};

const resolveTenant = (req, res, next) => resolveTenantInternal(req, res, next, true);
const resolveTenantRegistry = (req, res, next) => resolveTenantInternal(req, res, next, false);

module.exports = { resolveTenant, resolveTenantRegistry };
