const express = require('express');
const getCosmeticsProductModel = require('../models/tenant/CosmeticsProduct');

const router = express.Router();

// Check whether the selected tenant belongs to the Cosmetics domain
const checkCosmeticsTenant = (req, res, next) => {
    if (!req.tenant || req.tenant.domain !== 'Cosmetics') {
        return res.status(403).json({
            success: false,
            message: 'This workspace is available only to Cosmetics tenants.',
        });
    }

    next();
};

// Apply Cosmetics tenant validation to workspace routes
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