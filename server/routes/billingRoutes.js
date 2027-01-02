const express = require('express');
const { resolveTenant } = require('../middleware/tenantResolver');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/rbacMiddleware');
const UsageLog = require('../models/master/UsageLog');
const { Subscription, PLAN_DEFAULTS } = require('../models/master/Subscription');
const { getCurrentBillingPeriod, clearQuotaCache } = require('../middleware/usageTracker');

const router = express.Router();
const billingRead = requirePermission('billing', 'read', '*');
const billingManage = requirePermission('billing', 'manage', '*');
const plans = Object.entries(PLAN_DEFAULTS).map(([tier, monthlyQuota]) => ({ tier, monthlyQuota }));

router.get('/plans', resolveTenant, authMiddleware, billingRead, (_req, res) => {
  res.json({ success: true, billingMode: 'mock', plans });
});

router.post('/plan', resolveTenant, authMiddleware, billingManage, async (req, res) => {
  try {
    const tier = String(req.body?.planTier || '').toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(PLAN_DEFAULTS, tier)) {
      return res.status(400).json({ success: false, message: 'Choose a valid plan tier.' });
    }
    const tenant = req.tenant;
    const subscription = await Subscription.findOneAndUpdate(
      { tenantId: tenant._id },
      {
        $set: {
          tenantId: tenant._id,
          subdomain: tenant.subdomain,
          domain: tenant.domain,
          planTier: tier,
          monthlyQuota: PLAN_DEFAULTS[tier],
          billingMode: 'mock',
          status: 'active',
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    clearQuotaCache(tenant._id);
    return res.json({ success: true, message: `Mock plan changed to ${tier}.`, plan: subscription.toPublicSummary() });
  } catch (error) {
    console.error(`[BillingRoutes] Plan update failed: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Unable to update the mock plan.' });
  }
});

router.post('/sync', resolveTenant, authMiddleware, billingManage, async (req, res) => {
  try {
    const tenantId = req.tenant._id;
    const billingPeriod = getCurrentBillingPeriod();
    const now = new Date();
    const result = await UsageLog.updateMany(
      { tenantId, billingPeriod, syncedToStripe: { $ne: true } },
      { $set: { syncedToStripe: true, syncedAt: now, syncBatchId: `mock-${now.getTime()}` } },
    );
    const totals = await UsageLog.aggregate([
      { $match: { tenantId, billingPeriod } },
      { $group: { _id: null, total: { $sum: '$units' } } },
    ]);
    const totalUsage = Number(totals[0]?.total || 0);
    await Subscription.findOneAndUpdate(
      { tenantId },
      { $set: { tenantId, subdomain: req.tenant.subdomain, domain: req.tenant.domain, planTier: 'free', monthlyQuota: PLAN_DEFAULTS.free, billingMode: 'mock', lastSyncedAt: now, lastSyncedUsage: totalUsage } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
    clearQuotaCache(tenantId);
    return res.json({ success: true, mode: 'mock', syncedRecords: result.modifiedCount ?? result.nModified ?? 0, syncedUsage: totalUsage, lastSyncedAt: now, message: 'Usage marked as synced locally. No payment provider was contacted.' });
  } catch (error) {
    console.error(`[BillingRoutes] Mock usage sync failed: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Unable to sync usage locally.' });
  }
});

router.get('/usage', resolveTenant, authMiddleware, billingRead, async (req, res) => {
  try {
    const billingPeriod = getCurrentBillingPeriod();
    const now = new Date();
    const periodStart = new Date(`${billingPeriod}-01T00:00:00.000Z`);
    const subscription = await Subscription.findOne({ tenantId: req.tenant._id }).lean();
    const planTier = subscription?.planTier || 'free';
    const monthlyQuota = Number(subscription?.monthlyQuota ?? PLAN_DEFAULTS[planTier] ?? PLAN_DEFAULTS.free);
    const logs = await UsageLog.aggregate([
      { $match: { tenantId: req.tenant._id, billingPeriod } },
      { $group: { _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } } }, requests: { $sum: '$units' }, events: { $sum: 1 }, synced: { $sum: { $cond: ['$syncedToStripe', '$units', 0] } }, unsynced: { $sum: { $cond: ['$syncedToStripe', 0, '$units'] } } } },
      { $sort: { '_id.day': 1 } },
    ]);
    const totals = await UsageLog.aggregate([
      { $match: { tenantId: req.tenant._id, billingPeriod } },
      { $group: { _id: null, totalRequests: { $sum: '$units' }, eventCount: { $sum: 1 }, syncedRequests: { $sum: { $cond: ['$syncedToStripe', '$units', 0] } }, unsyncedRequests: { $sum: { $cond: ['$syncedToStripe', 0, '$units'] } } } },
    ]);
    const total = totals[0] || { totalRequests: 0, eventCount: 0, syncedRequests: 0, unsyncedRequests: 0 };
    const used = Number(total.totalRequests || 0);
    const remaining = Math.max(0, monthlyQuota - used);
    const percentUsed = monthlyQuota > 0 ? Math.round((used / monthlyQuota) * 1000) / 10 : 0;
    const overage = Math.max(0, used - monthlyQuota);
    const dailyMap = new Map(logs.map((row) => [row._id.day, row]));
    const daily = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
      const key = day.toISOString().slice(0, 10);
      const row = dailyMap.get(key);
      daily.push({ date: key, requests: Number(row?.requests || 0), events: Number(row?.events || 0), synced: Number(row?.synced || 0), unsynced: Number(row?.unsynced || 0) });
    }
    return res.json({
      success: true, period: billingPeriod,
      plan: { tier: planTier, status: subscription?.status || 'active', billingMode: 'mock', monthlyQuota, periodStart: subscription?.currentPeriodStart || periodStart, periodEnd: subscription?.currentPeriodEnd || null, overageRateCents: Number(subscription?.overageRateCents || 0) },
      usage: { totalRequests: used, eventCount: Number(total.eventCount || 0), syncedRequests: Number(total.syncedRequests || 0), unsyncedRequests: Number(total.unsyncedRequests || 0), remaining, percentUsed, overage, exceeded: monthlyQuota > 0 && used > monthlyQuota, warning: monthlyQuota > 0 && used / monthlyQuota >= 0.8 },
      daily, sync: { lastSyncedAt: subscription?.lastSyncedAt || null, lastSyncedUsage: Number(subscription?.lastSyncedUsage || 0) }, generatedAt: now.toISOString(),
    });
  } catch (error) {
    console.error(`[BillingRoutes] Usage summary failed: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Unable to load billing usage.' });
  }
});

module.exports = router;
