const express = require('express');
const { resolveTenant } = require('../middleware/tenantResolver');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/rbacMiddleware');
const UsageLog = require('../models/master/UsageLog');
const { Subscription, PLAN_DEFAULTS } = require('../models/master/Subscription');
const { getCurrentBillingPeriod } = require('../middleware/usageTracker');

const router = express.Router();

const startOfUtcDay = (date) => new Date(Date.UTC(
  date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()
));

router.get('/usage', resolveTenant, authMiddleware, requirePermission('billing', 'read', '*'), async (req, res) => {
  try {
    const billingPeriod = getCurrentBillingPeriod();
    const now = new Date();
    const periodStart = new Date(`${billingPeriod}-01T00:00:00.000Z`);
    const subscription = await Subscription.findOne({ tenantId: req.tenant._id }).lean();
    const planTier = subscription?.planTier || 'free';
    const monthlyQuota = Number(subscription?.monthlyQuota ?? PLAN_DEFAULTS[planTier] ?? PLAN_DEFAULTS.free);

    const logs = await UsageLog.aggregate([
      { $match: { tenantId: req.tenant._id, billingPeriod } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } },
          },
          requests: { $sum: '$units' },
          events: { $sum: 1 },
          synced: { $sum: { $cond: ['$syncedToStripe', '$units', 0] } },
          unsynced: { $sum: { $cond: ['$syncedToStripe', 0, '$units'] } },
        },
      },
      { $sort: { '_id.day': 1 } },
    ]);

    const totals = await UsageLog.aggregate([
      { $match: { tenantId: req.tenant._id, billingPeriod } },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: '$units' },
          eventCount: { $sum: 1 },
          syncedRequests: { $sum: { $cond: ['$syncedToStripe', '$units', 0] } },
          unsyncedRequests: { $sum: { $cond: ['$syncedToStripe', 0, '$units'] } },
        },
      },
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
      daily.push({
        date: key,
        requests: Number(row?.requests || 0),
        events: Number(row?.events || 0),
        synced: Number(row?.synced || 0),
        unsynced: Number(row?.unsynced || 0),
      });
    }

    return res.status(200).json({
      success: true,
      period: billingPeriod,
      plan: {
        tier: planTier,
        status: subscription?.status || 'active',
        billingMode: subscription?.billingMode || 'mock',
        monthlyQuota,
        periodStart: subscription?.currentPeriodStart || periodStart,
        periodEnd: subscription?.currentPeriodEnd || null,
        overageRateCents: Number(subscription?.overageRateCents || 0),
      },
      usage: {
        totalRequests: used,
        eventCount: Number(total.eventCount || 0),
        syncedRequests: Number(total.syncedRequests || 0),
        unsyncedRequests: Number(total.unsyncedRequests || 0),
        remaining,
        percentUsed,
        overage,
        exceeded: monthlyQuota > 0 && used > monthlyQuota,
        warning: monthlyQuota > 0 && used / monthlyQuota >= 0.8,
      },
      daily,
      sync: {
        lastSyncedAt: subscription?.lastSyncedAt || null,
        lastSyncedUsage: Number(subscription?.lastSyncedUsage || 0),
      },
      generatedAt: now.toISOString(),
    });
  } catch (error) {
    console.error(`[BillingRoutes] Usage summary failed: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Unable to load billing usage.' });
  }
});

module.exports = router;
