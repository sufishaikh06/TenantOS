const express = require('express');
const Tenant = require('../models/master/Tenant');
const { resolveTenant } = require('../middleware/tenantResolver');
const { authMiddleware, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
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
    // Small uploaded logos may be stored as data URLs in the tenant's MasterDB theme.
    if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(trimmed)) return trimmed.length <= 1500000;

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
router.patch('/branding', resolveTenant, authMiddleware, requireAdmin, async (req, res) => {
    try {
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const themeInput = body.theme && typeof body.theme === 'object' ? body.theme : {};
        const updates = {};
        const invalidFields = [];

        const hasBrandName = Object.prototype.hasOwnProperty.call(body, 'brandName') || Object.prototype.hasOwnProperty.call(themeInput, 'brandName');
        if (hasBrandName) {
            const rawName = Object.prototype.hasOwnProperty.call(themeInput, 'brandName') ? themeInput.brandName : body.brandName;
            if (typeof rawName !== 'string' || rawName.length > 120) invalidFields.push('brandName (must be text up to 120 characters)');
            else updates['theme.brandName'] = rawName.trim();
        }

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
