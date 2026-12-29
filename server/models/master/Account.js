const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  companyName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
  domain: { type: String, required: true, enum: ['food', 'cosmetics', 'education'] },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', index: true },
  role: { type: String, enum: ['Admin', 'Manager', 'Viewer'], default: 'Admin' },
  passwordHash: { type: String, required: true },
  subdomain: { type: String, required: true, lowercase: true, trim: true },
  role: { type: String, default: 'admin', lowercase: true, trim: true },
  isEmailVerified: { type: Boolean, default: false },
  registrationStatus: { type: String, enum: ['pending', 'active'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.models.Account || mongoose.model('Account', accountSchema);
