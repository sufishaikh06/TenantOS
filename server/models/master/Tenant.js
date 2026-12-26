const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subdomain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    domain: {
      type: String,
      required: true,
      enum: ['Food', 'Cosmetics', 'Education'],
    },
    dbUri: { type: String, required: true, trim: true },
    theme: {
      primaryColor: { type: String, default: '#223A5E' },
      logoUrl: { type: String, default: '' },
      brandName: { type: String, default: '' },
      brandName: { type: String, default: '' },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Tenant', tenantSchema);
