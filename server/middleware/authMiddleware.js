const jwt = require('jsonwebtoken');

/**
 * Verifies the Bearer JWT on protected routes and enforces that the token's
 * tenantId (and optional subdomain) matches the tenant resolved by resolveTenant.
 * Must run after resolveTenant so req.tenant is already populated.
 */
const authMiddleware = (req, res, next) => {
    try {
        if (!req.tenant || !req.tenant._id) {
            return res.status(400).json({
                success: false,
                message: 'Tenant context missing. Ensure resolveTenant runs before authMiddleware.',
            });
        }

        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Provide a valid Bearer token.',
            });
        }

        const token = authHeader.slice(7).trim();
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication token is empty.',
            });
        }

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
        } catch (jwtError) {
            const message =
                jwtError.name === 'TokenExpiredError'
                    ? 'Authentication token has expired.'
                    : 'Invalid authentication token.';
            return res.status(401).json({
                success: false,
                message,
            });
        }

        if (!decoded || !decoded.tenantId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied: token is missing tenantId scope.',
            });
        }

        const tokenTenantId = String(decoded.tenantId);
        const resolvedTenantId = String(req.tenant._id);

        if (tokenTenantId !== resolvedTenantId) {
            return res.status(403).json({
                success: false,
                message: `Cross-tenant access denied: token does not belong to workspace "${req.tenant.subdomain}".`,
            });
        }

        if (decoded.subdomain) {
            const tokenSubdomain = String(decoded.subdomain).toLowerCase().trim();
            const resolvedSubdomain = String(req.tenant.subdomain || '').toLowerCase().trim();

            if (tokenSubdomain !== resolvedSubdomain) {
                return res.status(403).json({
                    success: false,
                    message: `Cross-tenant access denied: subdomain mismatch for workspace "${req.tenant.subdomain}".`,
                });
            }
        }

        req.user = decoded;
        next();
    } catch (error) {
        console.error(`[AuthMiddleware] Unexpected verification error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Internal error verifying authentication token.',
        });
    }
};

module.exports = { authMiddleware };
