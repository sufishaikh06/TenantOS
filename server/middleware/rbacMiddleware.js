const Role = require('../models/master/Role');
const { normalizeRole } = require('./authMiddleware');
const {
    getDefaultPermissionsForRole,
    hasPermission,
    ROLE_ALIASES,
} = require('../utils/permissionCatalog');

const resolveUserPermissions = async (req) => {
    const roleSlug = normalizeRole(req.user?.role);
    const resolvedSlug = ROLE_ALIASES[roleSlug] || roleSlug;

    if (!roleSlug) {
        return { allowed: false, status: 403, message: 'Access denied: user role claim is missing.' };
    }

    const roleDoc = await Role.findOne({
        tenantId: req.tenant._id,
        slug: resolvedSlug,
    }).lean();

    if (roleDoc) {
        if (roleDoc.isActive === false) {
            return {
                allowed: false,
                status: 403,
                message: `Access denied: role "${resolvedSlug}" is disabled for this workspace.`,
            };
        }

        return {
            allowed: true,
            role: roleSlug,
            resolvedSlug,
            source: 'database',
            permissions: Array.isArray(roleDoc.permissions) ? roleDoc.permissions : [],
        };
    }

    if (!getDefaultPermissionsForRole(resolvedSlug).length) {
        return { allowed: false, status: 403, message: `Access denied: unknown role "${roleSlug}".` };
    }

    return {
        allowed: true,
        role: roleSlug,
        source: 'default-catalog',
        permissions: getDefaultPermissionsForRole(resolvedSlug),
        resolvedSlug,
    };
};

/**
 * Attaches req.permissions and req.roleMeta for downstream handlers
 * (e.g., GET /api/rbac/my-permissions). Must run after resolveTenant and authMiddleware.
 */
const attachPermissions = async (req, res, next) => {
    try {
        if (!req.tenant || !req.tenant._id) {
            return res.status(400).json({
                success: false,
                message: 'Tenant context missing. Ensure resolveTenant runs before rbacMiddleware.',
            });
        }

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required before checking permissions.',
            });
        }

        const resolved = await resolveUserPermissions(req);
        if (!resolved.allowed) {
            return res.status(resolved.status).json({
                success: false,
                message: resolved.message,
            });
        }

        req.permissions = resolved.permissions;
        req.roleMeta = {
            role: resolved.role,
            resolvedSlug: resolved.resolvedSlug,
            source: resolved.source,
        };

        return next();
    } catch (error) {
        console.error(`[RBACMiddleware] Failed to resolve permissions: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Internal error evaluating role permissions.',
        });
    }
};

/**
 * Enforces granular Subject -> Action -> Resource access control on Express routes.
 * Example: router.post('/batches', resolveTenant, authMiddleware, requirePermission('education', 'create', 'batch'), handler)
 */
const requirePermission = (subject, action, resource = '*') => {
    if (!subject || !action) {
        throw new Error('requirePermission(subject, action, resource) requires subject and action.');
    }

    return async (req, res, next) => {
        try {
            if (!req.tenant || !req.tenant._id) {
                return res.status(400).json({
                    success: false,
                    message: 'Tenant context missing. Ensure resolveTenant runs before requirePermission.',
                });
            }

            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required before permission check.',
                });
            }

            if (!Array.isArray(req.permissions)) {
                const resolved = await resolveUserPermissions(req);
                if (!resolved.allowed) {
                    return res.status(resolved.status).json({
                        success: false,
                        message: resolved.message,
                    });
                }

                req.permissions = resolved.permissions;
                req.roleMeta = {
                    role: resolved.role,
                    resolvedSlug: resolved.resolvedSlug,
                    source: resolved.source,
                };
            }

            if (!hasPermission(req.permissions, subject, action, resource)) {
                return res.status(403).json({
                    success: false,
                    message: `Forbidden: role "${req.roleMeta?.role || 'unknown'}" lacks "${subject}:${action}:${resource}" permission.`,
                });
            }

            return next();
        } catch (error) {
            console.error(`[RBACMiddleware] Permission check failed: ${error.message}`);
            return res.status(500).json({
                success: false,
                message: 'Internal error evaluating role permissions.',
            });
        }
    };
};

const requireWorkspacePermission = (action, resource = '*') => async (req, res, next) => {
    try {
        if (!req.tenant || !req.tenant._id) return res.status(400).json({ success: false, message: 'Tenant context missing. Ensure resolveTenant runs before permission check.' });
        if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required before permission check.' });
        if (!Array.isArray(req.permissions)) {
            const resolved = await resolveUserPermissions(req);
            if (!resolved.allowed) return res.status(resolved.status).json({ success: false, message: resolved.message });
            req.permissions = resolved.permissions;
            req.roleMeta = { role: resolved.role, resolvedSlug: resolved.resolvedSlug, source: resolved.source };
        }
        const domainSubject = String(req.tenant?.domain || '').toLowerCase();
        const requestedResource = resource === '*' && action === 'create'
            ? (req.body?.itemType || (domainSubject === 'cosmetics' ? 'product' : domainSubject === 'food' ? 'item' : '*'))
            : resource;
        if (!hasPermission(req.permissions, domainSubject, action, resource)
            && !hasPermission(req.permissions, domainSubject, action, requestedResource)
            && !hasPermission(req.permissions, 'workspace', action, resource)
            && !hasPermission(req.permissions, 'workspace', action, requestedResource)) {
            return res.status(403).json({ success: false, message: `Forbidden: role "${req.roleMeta?.role || 'unknown'}" lacks ${domainSubject || 'workspace'}:${action}:${resource} permission.` });
        }
        return next();
    } catch (error) {
        console.error(`[RBACMiddleware] Workspace permission check failed: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Internal error evaluating workspace permissions.' });
    }
};

module.exports = {
    attachPermissions,
    requirePermission,
    requireWorkspacePermission,
};
