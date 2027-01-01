const mongoose = require('mongoose');

const PLAN_DEFAULTS = {
  free: 1000,
  starter: 10000,
  pro: 100000,
  enterprise: 1000000,
};

const subscriptionSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true },
    subdomain: { type: String, required: true, lowercase: true, trim: true, index: true },
    domain: { type: String, required: true, enum: ['Food', 'Cosmetics', 'Education'] },
    planTier: { type: String, enum: ['free', 'starter', 'pro', 'enterprise'], default: 'free' },
    status: { type: String, enum: ['active', 'trialing', 'past_due', 'canceled'], default: 'active' },
    billingMode: { type: String, enum: ['stripe', 'mock'], default: 'mock' },
    monthlyQuota: { type: Number, required: true, min: 0 },
    overageRateCents: { type: Number, min: 0, default: 0 },
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
    stripeCustomerId: { type: String, trim: true, default: '' },
    stripeSubscriptionId: { type: String, trim: true, default: '' },
    stripeSubscriptionItemId: { type: String, trim: true, default: '' },
    lastSyncedAt: { type: Date, default: null },
    lastSyncedUsage: { type: Number, min: 0, default: 0 },
    cancelAtPeriodEnd: { type: Boolean, default: false },
  },
  { timestamps: true },
);

subscriptionSchema.index({ subdomain: 1, status: 1 });
subscriptionSchema.index({ planTier: 1, status: 1 });
subscriptionSchema.methods.toPublicSummary = function toPublicSummary() {
  return {
    planTier: this.planTier,
    status: this.status,
    billingMode: this.billingMode,
    monthlyQuota: this.monthlyQuota,
    currentPeriodStart: this.currentPeriodStart,
    currentPeriodEnd: this.currentPeriodEnd,
    lastSyncedAt: this.lastSyncedAt,
    lastSyncedUsage: this.lastSyncedUsage,
    cancelAtPeriodEnd: this.cancelAtPeriodEnd,
  };
};

module.exports = {
  PLAN_DEFAULTS,
  Subscription: mongoose.models.Subscription || mongoose.model('Subscription', subscriptionSchema),
};
