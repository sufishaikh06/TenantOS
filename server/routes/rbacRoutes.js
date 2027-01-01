const express = require('express');
const mongoose = require('mongoose');
const Role = require('../models/master/Role');
const { resolveTenant } = require('../middleware/tenantResolver');
const { authMiddleware } = require('../middleware/authMiddleware');
const { attachPermissions, requirePermission } = require('../middleware/rbacMiddleware');
const {
    SUBJECTS,
    ACTIONS,
    SYSTEM_ROLES,
    validatePermissionRules,
    hasPermission,
    ROLE_ALIASES,
} = require('../utils/permissionCatalog');

const router = express.Router();

const toSlug = (value) =>
    String(value || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

// GET /api/rbac/catalog — Subjects, actions, and default role matrix for UI rendering
router.get('/catalog', resolveTenant, authMiddleware, (req, res) => {
    return res.status(200).json({
        success: true,
        catalog: {
            subjects: SUBJECTS,
            actions: ACTIONS,
            defaultRoles: Object.values(SYSTEM_ROLES),
        },
    });
});

// GET /api/rbac/my-permissions — Effective permissions for the signed-in user
router.get('/my-permissions', resolveTenant, authMiddleware, attachPermissions, (req, res) => {
    return res.status(200).json({
        success: true,
        role: req.roleMeta.role,
        source: req.roleMeta.source,
        permissions: req.permissions,
    });
});

// GET /api/rbac/roles — List tenant roles merged with unseeded system defaults
router.get(
    '/roles',
    resolveTenant,
    authMiddleware,
    requirePermission('roles', 'read', '*'),
    async (req, res) => {
        try {
            const dbRoles = await Role.find({ tenantId: req.tenant._id })
                .sort({ isSystem: -1, name: 1 })
                .lean();

            const existingSlugs = new Set(dbRoles.map((role) => role.slug));
            const virtualDefaults = Object.values(SYSTEM_ROLES)
                .filter((def) => !existingSlugs.has(def.slug))
                .map((def) => ({
                    _id: null,
                    tenantId: req.tenant._id,
                    name: def.name,
                    slug: def.slug,
                    description: def.description,
                    permissions: def.permissions,
                    isSystem: true,
                    isActive: true,
                    source: 'default-catalog',
                }));

            const persistedRoles = dbRoles.map((role) => ({
                ...role,
                source: 'database',
            }));

            return res.status(200).json({
                success: true,
                roles: [...persistedRoles, ...virtualDefaults],
            });
        } catch (error) {
            console.error(`[RBACRoutes] Failed to list roles: ${error.message}`);
            return res.status(500).json({
                success: false,
                message: 'Failed to retrieve tenant roles.',
            });
        }
    }
);

// POST /api/rbac/roles — Create a custom tenant-scoped role
router.post(
    '/roles',
    resolveTenant,
    authMiddleware,
    requirePermission('roles', 'manage', '*'),
    async (req, res) => {
        try {
            const body = req.body && typeof req.body === 'object' ? req.body : {};
            const name = String(body.name || '').trim();
            const slug = toSlug(body.slug || name);
            const description = String(body.description || '').trim();

            if (!name || !slug) {
                return res.status(400).json({
                    success: false,
                    message: 'A valid role name (producing a non-empty slug) is required.',
                });
            }

            if (SYSTEM_ROLES[slug] || ROLE_ALIASES[slug]) {
                return res.status(409).json({ success: false, message: 'System role slugs are reserved. Modify the system role via PATCH /api/rbac/roles/:roleId.' });
            }

            const validation = validatePermissionRules(body.permissions === undefined ? [] : body.permissions);
            if (!validation.valid) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid permission rules.',
                    errors: validation.errors,
                });
            }

            const role = await Role.create({
                tenantId: req.tenant._id,
                name,
                slug,
                description,
                permissions: validation.normalized,
                isSystem: false,
                isActive: body.isActive === undefined ? true : body.isActive,
            });

            return res.status(201).json({
                success: true,
                message: 'Role created successfully.',
                role,
            });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: 'A role with this slug already exists for this tenant.',
                });
            }
            console.error(`[RBACRoutes] Failed to create role: ${error.message}`);
            return res.status(500).json({
                success: false,
                message: 'Failed to create role.',
            });
        }
    }
);

// PATCH /api/rbac/roles/:roleId — Update a tenant-scoped role
router.patch(
    '/roles/:roleId',
    resolveTenant,
    authMiddleware,
    requirePermission('roles', 'manage', '*'),
    async (req, res) => {
        try {
            const { roleId } = req.params;
            if (!mongoose.Types.ObjectId.isValid(roleId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid roleId format.',
                });
            }

            const existingRole = await Role.findOne({
                _id: roleId,
                tenantId: req.tenant._id,
            });

            if (!existingRole) {
                return res.status(404).json({
                    success: false,
                    message: 'Role not found for this tenant.',
                });
            }

            const body = req.body && typeof req.body === 'object' ? req.body : {};

            if (body.name !== undefined) {
                const nextName = String(body.name).trim();
                if (!nextName) {
                    return res.status(400).json({
                        success: false,
                        message: 'Role name cannot be empty.',
                    });
                }
                existingRole.name = nextName;
            }

            if (body.description !== undefined) {
                existingRole.description = String(body.description).trim();
            }

            if (body.permissions !== undefined) {
                const validation = validatePermissionRules(body.permissions);
                if (!validation.valid) {
                    return res.status(400).json({
                        success: false,
                        message: 'Invalid permission rules.',
                        errors: validation.errors,
                    });
                }
                if (existingRole.isSystem && existingRole.slug === 'admin' && !hasPermission(validation.normalized, 'roles', 'manage', '*')) {
                    return res.status(400).json({ success: false, message: 'The system Admin role must retain roles:manage:* to prevent administrator lockout.' });
                }
                existingRole.permissions = validation.normalized;
            }

            if (body.isActive !== undefined) {
                if (typeof body.isActive !== 'boolean') return res.status(400).json({ success: false, message: 'isActive must be a boolean.' });
                if (existingRole.isSystem && existingRole.slug === 'admin' && body.isActive === false) {
                    return res.status(403).json({
                        success: false,
                        message: 'The system Admin role cannot be disabled.',
                    });
                }
                existingRole.isActive = Boolean(body.isActive);
            }

            await existingRole.save();

            return res.status(200).json({
                success: true,
                message: 'Role updated successfully.',
                role: existingRole,
            });
        } catch (error) {
            console.error(`[RBACRoutes] Failed to update role: ${error.message}`);
            return res.status(500).json({
                success: false,
                message: 'Failed to update role.',
            });
        }
    }
);

// DELETE /api/rbac/roles/:roleId — Delete a non-system tenant role
router.delete(
    '/roles/:roleId',
    resolveTenant,
    authMiddleware,
    requirePermission('roles', 'manage', '*'),
    async (req, res) => {
        try {
            const { roleId } = req.params;
            if (!mongoose.Types.ObjectId.isValid(roleId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid roleId format.',
                });
            }

            const role = await Role.findOne({
                _id: roleId,
                tenantId: req.tenant._id,
            });

            if (!role) {
                return res.status(404).json({
                    success: false,
                    message: 'Role not found for this tenant.',
                });
            }

            if (role.isSystem) {
                return res.status(403).json({
                    success: false,
                    message: 'System roles cannot be deleted.',
                });
            }

            await Role.deleteOne({ _id: role._id, tenantId: req.tenant._id });

            return res.status(200).json({
                success: true,
                message: 'Role deleted successfully.',
            });
        } catch (error) {
            console.error(`[RBACRoutes] Failed to delete role: ${error.message}`);
            return res.status(500).json({
                success: false,
                message: 'Failed to delete role.',
            });
        }
    }
);

module.exports = router;
