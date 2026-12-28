const express = require('express');
const getCosmeticsProductModel = require('../models/tenant/CosmeticsProduct');
const getWorkspaceItemModel = require('../models/tenant/WorkspaceItem');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Workspace endpoints are tenant scoped and require a valid login.
const checkCosmeticsTenant = (req, res, next) => {
    if (!req.tenant || String(req.tenant.domain).toLowerCase() !== 'cosmetics') {
        return res.status(403).json({
            success: false,
            message: 'This workspace is available only to Cosmetics tenants.',
        });
    }

    next();
};

// Apply Cosmetics tenant validation to workspace routes
router.use(authMiddleware);

const requireFoodAdmin = (req, res, next) => {
    if (String(req.tenant?.domain).toLowerCase() !== 'food') return next();
    return requireRole('admin', 'owner', 'superadmin')(req, res, next);
};

router.get('/items', async (req, res, next) => {
    if (String(req.tenant?.domain).toLowerCase() !== 'food') return next();
    try {
        const WorkspaceItem = getWorkspaceItemModel(req.tenantDb);
        const items = await WorkspaceItem.find({ domain: 'food' }).sort({ createdAt: -1 }).lean();
        return res.json({ success: true, count: items.length, items });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Failed to retrieve food workspace items.' });
    }
});

router.post('/items', requireFoodAdmin, async (req, res, next) => {
    if (String(req.tenant?.domain).toLowerCase() !== 'food') return next();
    const { title, type = 'order', status = 'new', amount = 0, slaMinutes = 0, assignedTo = '' } = req.body || {};
    if (!String(title || '').trim()) return res.status(400).json({ success: false, message: 'Item name is required.' });
    if (type !== 'order') return res.status(400).json({ success: false, message: 'Food workspace items must be orders.' });
    if (!['new', 'preparing', 'ready', 'completed', 'delayed', 'cancelled'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid order status.' });
    if (!Number.isFinite(Number(amount)) || Number(amount) < 0 || !Number.isFinite(Number(slaMinutes)) || Number(slaMinutes) < 0) return res.status(400).json({ success: false, message: 'Amount and SLA must be non-negative numbers.' });
    try {
        const WorkspaceItem = getWorkspaceItemModel(req.tenantDb);
        const item = await WorkspaceItem.create({ domain: 'food', type: 'order', name: String(title).trim(), status, amount: Number(amount), data: { slaMinutes: Number(slaMinutes), assignedTo: String(assignedTo).trim() }, createdBy: req.user.accountId || null });
        return res.status(201).json({ success: true, item });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Could not create order.' });
    }
});

router.patch('/items/:id', requireFoodAdmin, async (req, res, next) => {
    if (String(req.tenant?.domain).toLowerCase() !== 'food') return next();
    if (!['new', 'preparing', 'ready', 'completed', 'delayed', 'cancelled'].includes(req.body?.status)) return res.status(400).json({ success: false, message: 'Invalid order status.' });
    try {
        const WorkspaceItem = getWorkspaceItemModel(req.tenantDb);
        const item = await WorkspaceItem.findOneAndUpdate({ _id: req.params.id, domain: 'food', type: 'order' }, { status: req.body.status }, { new: true, runValidators: true });
        if (!item) return res.status(404).json({ success: false, message: 'Order not found.' });
        return res.json({ success: true, item });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Could not update order.' });
    }
});

// Cosmetics routes below retain their existing product behavior.
router.use(checkCosmeticsTenant);

// GET: Retrieve Cosmetics products
router.get('/items', async (req, res) => {
    try {
        const CosmeticsProduct = getCosmeticsProductModel(req.tenantDb);

        const products = await CosmeticsProduct.find().sort({
            createdAt: -1,
        });

        res.status(200).json({
            success: true,
            count: products.length,
            data: products,
        });
    } catch (error) {
        console.error('Error retrieving Cosmetics products:', error.message);

        res.status(500).json({
            success: false,
            message: 'Failed to retrieve Cosmetics products.',
        });
    }
});

// POST: Create a new Cosmetics product
router.post('/items', async (req, res) => {
    try {
        const {
            id,
            name,
            brandId,
            categoryId,
            description,
            ingredients,
            skinType,
            hairType,
            variants,
        } = req.body;

        if (!id || !name || !brandId || !categoryId) {
            return res.status(400).json({
                success: false,
                message: 'Product ID, name, brand ID and category ID are required.',
            });
        }

        const CosmeticsProduct = getCosmeticsProductModel(req.tenantDb);

        const product = await CosmeticsProduct.create({
            id,
            name,
            brandId,
            categoryId,
            description,
            ingredients,
            skinType,
            hairType,
            variants,
        });

        res.status(201).json({
            success: true,
            message: 'Cosmetics product created successfully.',
            data: product,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'A product with this ID already exists.',
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        console.error('Error creating Cosmetics product:', error.message);

        res.status(500).json({
            success: false,
            message: 'Failed to create Cosmetics product.',
        });
    }
});

module.exports = router;
