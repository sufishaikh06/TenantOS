
const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  companyName: { type: String, trim: true, maxlength: 120 },
  name: { type: String, trim: true, maxlength: 120 },

  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true,
    index: true
  },

  domain: {
    type: String,
    required: true,
    enum: ['food', 'cosmetics', 'education']
  },

  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },

  role: {
    type: String,
    enum: ['admin', 'Admin', 'Manager', 'Viewer', 'Owner', 'SuperAdmin'],
    default: 'admin',
    trim: true
  },

  password: { type: String, select: false },

  passwordHash: {
    type: String,
    required: true,
    select: false
  },

  subdomain: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },

  isEmailVerified: { type: Boolean, default: false },

  registrationStatus: {
    type: String,
    enum: ['pending', 'active'],
    default: 'pending'
  }

}, { timestamps: true });

module.exports = mongoose.models.Account ||
  mongoose.model('Account', accountSchema);
