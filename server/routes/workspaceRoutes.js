const express = require('express');
const mongoose = require('mongoose');
const getCosmeticsProductModel = require('../models/tenant/CosmeticsProduct');
const getEducationItemModel = require('../models/tenant/EducationItem');
const getFoodItemModel = require('../models/tenant/FoodWorkspaceItem');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/authMiddleware');
const { requireWorkspacePermission } = require('../middleware/rbacMiddleware');

const router = express.Router();

function getModel(req) {
    const domain = String(req.tenant?.domain || '').toLowerCase();
    if (domain === 'education') return getEducationItemModel(req.tenantDb);
    if (domain === 'food') return getFoodItemModel(req.tenantDb);
    if (domain === 'cosmetics') return getCosmeticsProductModel(req.tenantDb);
    const error = new Error('Unsupported tenant domain');
    error.status = 400;
    throw error;
}

function serialize(record) {
    const value = record?.toObject ? record.toObject() : record;
    return { ...value, id: value?.id || String(value?._id) };
}

function isManager(req) {
    return String(req.user?.role || '').toLowerCase() === 'manager';
}

function scopedFilter(req, id) {
    const filter = mongoose.Types.ObjectId.isValid(id) ? { $or: [{ _id: id }, { id }] } : { id };
    if (isManager(req)) {
        if (!req.user.outletId) return null;
        return { $and: [filter, { outletId: req.user.outletId }] };
    }
    return filter;
}

const immutableFields = new Set(['_id', 'id', 'domain', 'createdAt', 'updatedAt', 'createdBy']);
function cleanUpdate(req) {
    const update = { ...(req.body || {}) };
    for (const field of immutableFields) delete update[field];
    if (Object.prototype.hasOwnProperty.call(update, 'outletId') && isManager(req) && update.outletId !== req.user.outletId) {
        const error = new Error('Managers may only use their assigned outlet.'); error.status = 403; throw error;
    }
    return update;
}

router.use(authMiddleware);

router.get('/items', requireWorkspacePermission('read', '*'), async (req, res) => {
    try {
        const Model = getModel(req);
        const query = req.query.itemType ? { itemType: String(req.query.itemType) } : {};
        if (isManager(req)) {
            if (!req.user.outletId) return res.status(403).json({ success: false, message: 'Manager outlet scope is missing.' });
            query.outletId = req.user.outletId;
        }
        const records = await Model.find(query).sort({ createdAt: -1 }).lean();
        const items = records.map(serialize);
        return res.json({ success: true, domain: req.tenant.domain, subdomain: req.tenant.subdomain, count: items.length, data: items, items });
    } catch (error) {
        console.error(`[WorkspaceRoutes] GET failed: ${error.message}`);
        return res.status(error.status || 500).json({ success: false, message: 'Failed to retrieve workspace items.' });
    }
});

router.post('/items', requireWorkspacePermission('create', '*'), async (req, res) => {
    try {
        const Model = getModel(req);
        const body = { ...(req.body || {}) };
        const domain = String(req.tenant.domain || '').toLowerCase();
        if (body.domain && String(body.domain).toLowerCase() !== domain) return res.status(400).json({ success: false, message: 'Payload domain does not match the tenant domain.' });
        body.domain = domain;
        if (!body.id) body.id = `${domain}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        if (isManager(req)) {
            if (!req.user.outletId) return res.status(403).json({ success: false, message: 'Manager outlet scope is missing.' });
            if (body.outletId && body.outletId !== req.user.outletId) return res.status(403).json({ success: false, message: 'Managers may only create records for their assigned outlet.' });
            body.outletId = req.user.outletId;
        }

        if (domain === 'education') {
            if (!['batch', 'faculty'].includes(body.itemType) || !String(body.name || '').trim()) {
                return res.status(400).json({ success: false, message: 'Education itemType (batch or faculty) and name are required.' });
            }
            body.domain = 'education';
        } else if (domain === 'food') {
            if (!String(body.name || '').trim()) {
                return res.status(400).json({ success: false, message: 'Food item name is required.' });
            }
            body.domain = 'food';
        } else if (!body.id || !body.name || !body.brandId || !body.categoryId) {
            return res.status(400).json({ success: false, message: 'Product ID, name, brand ID and category ID are required.' });
        }

        const item = serialize(await Model.create(body));
        return res.status(201).json({ success: true, message: 'Workspace item created successfully.', data: item, item });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ success: false, message: 'An item with this identifier already exists.' });
        if (error.name === 'ValidationError') return res.status(400).json({ success: false, message: error.message });
        console.error(`[WorkspaceRoutes] POST failed: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Failed to create workspace item.' });
    }
});

router.patch('/items/:id', requireWorkspacePermission('update', '*'), async (req, res) => {
    try {
        const Model = getModel(req);
        const id = String(req.params.id || '');
        const filter = scopedFilter(req, id);
        if (!filter) return res.status(403).json({ success: false, message: 'Manager outlet scope is missing.' });
        const item = await Model.findOneAndUpdate(filter, { $set: cleanUpdate(req) }, { new: true, runValidators: true }).lean();
        if (!item) return res.status(404).json({ success: false, message: 'Workspace item not found.' });
        const serialized = serialize(item);
        return res.json({ success: true, data: serialized, item: serialized });
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ success: false, message: 'Invalid workspace item update.' });
        console.error(`[WorkspaceRoutes] PATCH failed: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Failed to update workspace item.' });
    }
});

router.delete('/items/:id', requireWorkspacePermission('delete', '*'), async (req, res) => {
    try {
        const Model = getModel(req);
        const id = String(req.params.id || '');
        const filter = scopedFilter(req, id);
        if (!filter) return res.status(403).json({ success: false, message: 'Manager outlet scope is missing.' });
        const result = await Model.deleteOne(filter);
        if (!result.deletedCount) return res.status(404).json({ success: false, message: 'Workspace item not found.' });
        return res.json({ success: true, message: 'Workspace item deleted successfully.', deletedId: id });
    } catch (error) {
        console.error(`[WorkspaceRoutes] DELETE failed: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Failed to delete workspace item.' });
    }
});

module.exports = router;
