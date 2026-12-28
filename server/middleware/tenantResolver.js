const jwt = require('jsonwebtoken');
const Tenant = require('../models/master/Tenant');
const { getTenantConnection } = require('../utils/connectionManager');

/**
 * Resolves the active tenant from the `x-tenant-subdomain` header
 * or request hostname, validates cross-tenant JWT claims when a Bearer
 * token is present, and attaches `req.tenant`, `req.tenantDb`, and `req.user`.
 */
const resolveTenant = async (req, res, next) => {
  try {
    const headerSubdomain = req.headers['x-tenant-subdomain'];
    const host = (req.hostname || '').toLowerCase();
    const hostParts = host.split('.');

    // Supports `<tenant>.localhost` (2 parts) or `<tenant>.tenantos.com` (3+ parts)
    let hostSubdomain = null;
    if (hostParts.length === 2 && hostParts[1] === 'localhost' && hostParts[0] !== 'localhost') {
      hostSubdomain = hostParts[0];
    } else if (hostParts.length >= 3 && !['www', 'api'].includes(hostParts[0])) {
      hostSubdomain = hostParts[0];
    }

    const normalizedHeader = String(headerSubdomain || '').toLowerCase().trim();
    if (normalizedHeader && hostSubdomain && normalizedHeader !== hostSubdomain) {
      return res.status(403).json({ success: false, message: 'Tenant header does not match the request host.' });
    }
    const subdomain = (normalizedHeader || hostSubdomain || '').toLowerCase().trim();

    if (!subdomain) {
      return res.status(400).json({
        success: false,
        message: 'Tenant subdomain is required via x-tenant-subdomain header or subdomain host.',
      });
    }

    const tenantQuery = Tenant.findOne({ subdomain, isActive: true });
    const tenant = typeof tenantQuery.select === 'function'
      ? await tenantQuery.select('+dbUri').lean()
      : await tenantQuery.lean();

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: `No active tenant workspace found for subdomain "${subdomain}".`,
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

      const idMismatch = tokenTenantId && tokenTenantId !== resolvedTenantId;
      const subdomainMismatch = tokenSubdomain && tokenSubdomain !== tenant.subdomain;

      if (idMismatch || subdomainMismatch || (!tokenTenantId && !tokenSubdomain)) {
        return res.status(403).json({
          success: false,
          message: `Cross-tenant access denied: token is not authorized for workspace "${tenant.subdomain}".`,
        });
      }

      req.user = decoded;
    }

    const tenantDb = await getTenantConnection(tenant);

    const { dbUri, ...safeTenant } = tenant;
    req.tenant = safeTenant;
    req.tenantDb = tenantDb;
    next();
  } catch (error) {
    console.error(`[TenantResolver] Failed to resolve tenant: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Internal error resolving tenant database connection.',
    });
  }
};

module.exports = { resolveTenant };
