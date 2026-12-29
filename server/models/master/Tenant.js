const mongoose = require('mongoose');
const { isValidSubdomain } = require('../../utils/domainUtils');

const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subdomain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 50,
      validate: { validator: isValidSubdomain, message: 'Subdomain must be a valid non-reserved DNS label.' },
    },
    domain: {
      type: String,
      required: true,
      enum: ['Food', 'Cosmetics', 'Education'],
    },
    dbUri: { type: String, required: true, trim: true, select: false },
    theme: {
      primaryColor: { type: String, default: '#223A5E' },
      secondaryColor: { type: String, default: '#335484' },
      accentColor: { type: String, default: '#4A7AB5' },
      backgroundColor: { type: String, default: '#F3F8FD' },
      textColor: { type: String, default: '#16263E' },
      logoUrl: { type: String, default: '' },
      brandName: { type: String, default: '' },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Tenant', tenantSchema);
