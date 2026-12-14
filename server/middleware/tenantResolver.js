const Tenant = require('../models/master/Tenant');
const { getTenantConnection } = require('../utils/connectionManager');

/**
 * Resolves the active tenant from the `x-tenant-subdomain` header
 * or request hostname, and attaches `req.tenant` and `req.tenantDb`.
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

    const subdomain = (headerSubdomain || hostSubdomain || '').toLowerCase().trim();

    if (!subdomain) {
      return res.status(400).json({
        success: false,
        message: 'Tenant subdomain is required via x-tenant-subdomain header or subdomain host.',
      });
    }

    const tenant = await Tenant.findOne({ subdomain, isActive: true }).lean();

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: `No active tenant workspace found for subdomain "${subdomain}".`,
      });
    }

    const tenantDb = await getTenantConnection(tenant);

    req.tenant = tenant;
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
