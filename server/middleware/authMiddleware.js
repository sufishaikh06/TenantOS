const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Account = require('../models/master/Account');

const ADMIN_ROLES = ['admin', 'owner', 'superadmin'];
const normalizeRole = (role) => String(role || '').toLowerCase().trim();
const deny = (res, status, message) => res.status(status).json({ success: false, message });

// Verifies the Bearer JWT and checks it belongs to the resolved tenant.
const authMiddleware = async (req, res, next) => {
    try {
        if (!req.tenant || !req.tenant._id) return deny(res, 400, 'Tenant context missing. Ensure resolveTenant runs before authMiddleware.');

        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) return deny(res, 401, 'Authentication required. Provide a valid Bearer token.');

        const token = authHeader.slice(7).trim();
        if (!token) return deny(res, 401, 'Authentication token is empty.');

        if (!process.env.JWT_SECRET) return deny(res, 500, 'Server authentication configuration error: JWT_SECRET is not set.');

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (jwtError) {
            return deny(res, 401, jwtError.name === 'TokenExpiredError' ? 'Authentication token has expired.' : 'Invalid authentication token.');
        }

        if (!decoded || !decoded.tenantId || !decoded.subdomain) return deny(res, 403, 'Cross-tenant access denied: token missing tenant scope');
        if (String(decoded.tenantId) !== String(req.tenant._id)) return deny(res, 403, 'Cross-tenant access denied: tenant mismatch');

        const resolvedSubdomain = String(req.tenant.subdomain || '').toLowerCase().trim();
        if (String(decoded.subdomain).toLowerCase().trim() !== resolvedSubdomain) return deny(res, 403, 'Cross-tenant access denied: subdomain mismatch');

        req.user = {
            id: decoded.userId || decoded.accountId || decoded.id,
            userId: decoded.userId,
            accountId: decoded.accountId,
            email: decoded.email,
            name: decoded.name,
            role: decoded.role,
            tenantId: decoded.tenantId,
            subdomain: decoded.subdomain,
            domain: decoded.domain,
        };

        if (mongoose.connection.readyState === 1) {
            const accountId = req.user.accountId || req.user.userId;
            if (!mongoose.Types.ObjectId.isValid(accountId)) return deny(res, 401, 'Authenticated account is inactive.');

            let account;
            try {
                account = await Account.findById(accountId).lean();
            } catch {
                return deny(res, 401, 'Authenticated account is inactive.');
            }
            if (!account || account.registrationStatus !== 'active' || account.isEmailVerified === false) return deny(res, 401, 'Authenticated account is inactive.');
            if (String(account.tenantId) !== String(req.tenant._id) || String(account.subdomain).toLowerCase() !== resolvedSubdomain) return deny(res, 403, 'Cross-tenant access denied: account tenant mismatch');

            req.user.role = account.role || req.user.role;
            req.user.email = account.email;
            req.user.name = account.name || account.companyName || req.user.name;
            req.user.outletId = account.outletId;
        }

        req.user.normalizedRole = normalizeRole(req.user.role);
        // A Manager with no assigned outlet gets the workspace's first outlet.
        if (req.user.normalizedRole === 'manager' && !req.user.outletId) {
            req.user.outletId = `${resolvedSubdomain}-outlet-1`;
        }

        return next();
    } catch (error) {
        console.error(`[AuthMiddleware] Unexpected verification error: ${error.message}`);
        return deny(res, 500, 'Internal error verifying authentication token.');
    }
};

// Case-insensitive role check. Must run after authMiddleware.
const requireRole = (...allowedRoles) => {
    const allowed = allowedRoles.map(normalizeRole).filter(Boolean);
    if (!allowed.length) throw new Error('requireRole() requires at least one valid role name.');

    return (req, res, next) => {
        if (!req.user) return deny(res, 401, 'Authentication required before role authorization.');
        const userRole = normalizeRole(req.user.role);
        if (!allowed.includes(userRole)) return deny(res, 403, `Insufficient role permissions: requires role [${allowed.join(', ')}].`);
        return next();
    };
};

const requireAdmin = requireRole(...ADMIN_ROLES);

module.exports = { authMiddleware, requireRole, requireAdmin, normalizeRole, ADMIN_ROLES };