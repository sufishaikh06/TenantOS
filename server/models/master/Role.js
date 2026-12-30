const mongoose = require('mongoose');
const { SUBJECTS, ACTIONS, RESOURCE_PATTERN } = require('../../utils/permissionCatalog');

const permissionRuleSchema = new mongoose.Schema(
    {
        subject: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            enum: [...SUBJECTS, '*'],
        },
        action: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            enum: [...ACTIONS, '*'],
        },
        resource: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            default: '*',
            validate: { validator: (value) => RESOURCE_PATTERN.test(String(value || '')), message: 'Resource must be a lowercase slug or *.' },
        },
    },
    { _id: false }
);

const roleSchema = new mongoose.Schema(
    {
        tenantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Tenant',
            required: true,
            index: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 60,
        },
        slug: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            maxlength: 60,
        },
        description: {
            type: String,
            default: '',
            trim: true,
            maxlength: 300,
        },
        permissions: {
            type: [permissionRuleSchema],
            default: [],
        },
        isSystem: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

roleSchema.index({ tenantId: 1, slug: 1 }, { unique: true });

module.exports = mongoose.models.Role || mongoose.model('Role', roleSchema);
