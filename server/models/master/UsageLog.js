const mongoose = require('mongoose');

const usageLogSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    subdomain: { type: String, required: true, lowercase: true, trim: true, index: true },
    domain: { type: String, required: true, enum: ['Food', 'Cosmetics', 'Education'] },
    billingPeriod: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    method: { type: String, uppercase: true, enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'] },
    endpoint: { type: String, required: true, trim: true, maxlength: 200 },
    eventTag: { type: String, trim: true, default: 'api_call' },
    statusCode: { type: Number, required: true, min: 100, max: 599 },
    latencyMs: { type: Number, min: 0, default: 0 },
    units: { type: Number, required: true, min: 1, default: 1 },
    userId: { type: String, default: null },
    userRole: { type: String, default: null },
    syncedToStripe: { type: Boolean, default: false, index: true },
    syncBatchId: { type: String, default: null },
    syncedAt: { type: Date, default: null },
    stripeUsageRecordId: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

usageLogSchema.index({ tenantId: 1, createdAt: -1 });
usageLogSchema.index({ tenantId: 1, billingPeriod: 1 });
usageLogSchema.index({ syncedToStripe: 1, tenantId: 1, createdAt: 1 });
usageLogSchema.index({ syncBatchId: 1 }, { sparse: true });

module.exports = mongoose.models.UsageLog || mongoose.model('UsageLog', usageLogSchema);
