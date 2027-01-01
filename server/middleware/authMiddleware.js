const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Account = require('../models/master/Account');

const ADMIN_ROLES = ['admin', 'owner', 'superadmin'];

const normalizeRole = (role) => String(role || '').toLowerCase().trim();

/**
 * Verifies the Bearer JWT on protected routes and enforces that the token's
 * tenantId (and optional subdomain) matches the tenant resolved by resolveTenant.
 * Must run after resolveTenant so req.tenant is already populated.
 */
const authMiddleware = async (req, res, next) => {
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

        if (!decoded || !decoded.tenantId || !decoded.subdomain) {
            return res.status(403).json({
                success: false,
                message: 'Cross-tenant access denied: token missing tenant scope',
            });
        }

        const tokenTenantId = String(decoded.tenantId);
        const resolvedTenantId = String(req.tenant._id);

        if (tokenTenantId !== resolvedTenantId) {
            return res.status(403).json({
                success: false,
                message: 'Cross-tenant access denied: tenant mismatch',
            });
        }

        if (decoded.subdomain) {
            const tokenSubdomain = String(decoded.subdomain).toLowerCase().trim();
            const resolvedSubdomain = String(req.tenant.subdomain || '').toLowerCase().trim();

            if (tokenSubdomain !== resolvedSubdomain) {
                return res.status(403).json({
                    success: false,
                    message: 'Cross-tenant access denied: subdomain mismatch',
                });
            }
        }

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
            normalizedRole: normalizeRole(decoded.role),
        };
        if (mongoose.connection.readyState === 1) {
            const accountId = req.user.accountId || req.user.userId;
            if (!mongoose.Types.ObjectId.isValid(accountId)) {
                return res.status(401).json({ success: false, message: 'Authenticated account is inactive.' });
            }
            let account;
            try {
                account = await Account.findById(accountId).select('+passwordHash').lean();
            } catch {
                return res.status(401).json({ success: false, message: 'Authenticated account is inactive.' });
            }
            if (!account || account.registrationStatus !== 'active' || account.isEmailVerified === false) {
                return res.status(401).json({ success: false, message: 'Authenticated account is inactive.' });
            }
            if (String(account.tenantId) !== String(req.tenant._id) || String(account.subdomain).toLowerCase() !== String(req.tenant.subdomain).toLowerCase()) {
                return res.status(403).json({ success: false, message: 'Cross-tenant access denied: account tenant mismatch' });
            }
            req.user.role = account.role || req.user.role;
            req.user.email = account.email;
            req.user.name = account.name || account.companyName || req.user.name;
        }
        next();
    } catch (error) {
        console.error(`[AuthMiddleware] Unexpected verification error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Internal error verifying authentication token.',
        });
    }
};

/**
 * Factory middleware for case-insensitive role-based access control (RBAC).
 * Must run after authMiddleware so req.user is populated.
 * Example: router.patch('/items/:id', resolveTenant, authMiddleware, requireRole('Admin'), handler)
 */
const requireRole = (...allowedRoles) => {
    const normalizedAllowed = allowedRoles.map(normalizeRole).filter(Boolean);

    if (normalizedAllowed.length === 0) {
        throw new Error('requireRole() requires at least one valid role name.');
    }

    const allowedSet = new Set(normalizedAllowed);

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required before role authorization.',
            });
        }

        const userRole = normalizeRole(req.user.role);
        if (!userRole) {
            return res.status(403).json({
                success: false,
                message: 'Access denied: user role claim is missing from token.',
            });
        }

        if (!allowedSet.has(userRole)) {
            return res.status(403).json({
                success: false,
                message: `Insufficient role permissions: requires role [${normalizedAllowed.join(', ')}], but token has role "${userRole}".`,
            });
        }

        return next();
    };
};

/**
 * Shorthand middleware restricting access to tenant admin roles.
 * Permits Admin, Owner, and SuperAdmin (case-insensitive); blocks Manager and other roles with 403.
 */
const requireAdmin = requireRole(...ADMIN_ROLES);

module.exports = {
    authMiddleware,
    requireRole,
    requireAdmin,
    normalizeRole,
    ADMIN_ROLES,
};
