const mongoose = require('mongoose');

// Schema for individual product variants
const variantSchema = new mongoose.Schema(
    {
        variantId: {
            type: String,
            required: true,
        },
        sku: {
            type: String,
            required: true,
            trim: true,
        },
        size: {
            type: String,
            required: true,
            trim: true,
        },
        shade: {
            type: String,
            default: null,
        },
        sellingPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { _id: false }
);

// Schema for Cosmetics products
const cosmeticsProductSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        brandId: {
            type: String,
            required: true,
        },
        categoryId: {
            type: String,
            required: true,
        },
        domain: { type: String, default: 'cosmetics', enum: ['cosmetics'] },
        stock: { type: Number, min: 0, default: 0 },
        status: { type: String, default: 'Active' },
        description: {
            type: String,
            default: '',
        },
        ingredients: {
            type: [String],
            default: [],
        },
        skinType: {
            type: [String],
            default: [],
        },
        hairType: {
            type: [String],
            default: [],
        },
        variants: {
            type: [variantSchema],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

// Register the model on the selected tenant database connection
const getCosmeticsProductModel = (tenantConnection) => {
    if (!tenantConnection) {
        throw new Error('Tenant database connection is required.');
    }

    return (
        tenantConnection.models.CosmeticsProduct ||
        tenantConnection.model('CosmeticsProduct', cosmeticsProductSchema)
    );
};

module.exports = getCosmeticsProductModel;
