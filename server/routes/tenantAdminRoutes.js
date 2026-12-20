const express = require('express');
const Tenant = require('../models/master/Tenant');
const { resolveTenant } = require('../middleware/tenantResolver');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
const ALLOWED_ADMIN_ROLES = new Set(['admin', 'owner', 'superadmin']);
const THEME_COLOR_FIELDS = [
    'primaryColor',
    'secondaryColor',
    'accentColor',
    'backgroundColor',
    'textColor',
];

const isValidLogoUrl = (value) => {
    if (typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (trimmed === '') return true;
    if (trimmed.startsWith('/')) return !trimmed.startsWith('//');

    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

/**
 * PATCH /api/tenant/branding
 * Updates the active tenant's white-label logo URL and theme color palette in MasterDB.
 * Requires a valid tenant-scoped JWT with an admin role.
 */
router.patch('/branding', resolveTenant, authMiddleware, async (req, res) => {
    try {
        const normalizedRole = String(req.user?.role || '').toLowerCase().trim();
        if (!ALLOWED_ADMIN_ROLES.has(normalizedRole)) {
            return res.status(403).json({
                success: false,
                message: 'Forbidden: only tenant admins can update workspace branding.',
            });
        }

        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const themeInput = body.theme && typeof body.theme === 'object' ? body.theme : {};
        const updates = {};
        const invalidFields = [];

        const hasLogoUrl =
            Object.prototype.hasOwnProperty.call(body, 'logoUrl') ||
            Object.prototype.hasOwnProperty.call(themeInput, 'logoUrl');

        if (hasLogoUrl) {
            const rawLogo = Object.prototype.hasOwnProperty.call(themeInput, 'logoUrl')
                ? themeInput.logoUrl
                : body.logoUrl;

            if (!isValidLogoUrl(rawLogo)) {
                invalidFields.push('logoUrl (must be empty, a relative path, or an http/https URL)');
            } else {
                updates['theme.logoUrl'] = rawLogo.trim();
            }
        }

        for (const field of THEME_COLOR_FIELDS) {
            const hasField =
                Object.prototype.hasOwnProperty.call(themeInput, field) ||
                Object.prototype.hasOwnProperty.call(body, field);

            if (!hasField) continue;

            const rawColor = Object.prototype.hasOwnProperty.call(themeInput, field)
                ? themeInput[field]
                : body[field];

            if (typeof rawColor !== 'string' || !HEX_COLOR_REGEX.test(rawColor.trim())) {
                invalidFields.push(`${field} (must be a valid 3- or 6-digit hex color, e.g. #223A5E)`);
            } else {
                updates[`theme.${field}`] = rawColor.trim().toUpperCase();
            }
        }

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid branding field values.',
                errors: invalidFields,
            });
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message:
                    'Provide at least one branding field to update (logoUrl, primaryColor, secondaryColor, accentColor, backgroundColor, or textColor).',
            });
        }

        const updatedTenant = await Tenant.findByIdAndUpdate(
            req.tenant._id,
            { $set: updates },
            { new: true, runValidators: true }
        ).lean();

        if (!updatedTenant) {
            return res.status(404).json({
                success: false,
                message: 'Active tenant workspace not found.',
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Tenant branding updated successfully.',
            tenant: {
                name: updatedTenant.name,
                subdomain: updatedTenant.subdomain,
                domain: updatedTenant.domain,
                theme: updatedTenant.theme,
            },
        });
    } catch (error) {
        console.error(`[TenantAdminRoutes] Branding update failed: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Failed to update tenant branding.',
        });
    }
});

module.exports = router;
