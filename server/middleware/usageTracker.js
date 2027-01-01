const UsageLog = require('../models/master/UsageLog');
const { PLAN_DEFAULTS, Subscription } = require('../models/master/Subscription');
const { normalizeDomain } = require('../utils/domainUtils');

const QUOTA_CACHE_TTL_MS = 15000;
const quotaCache = new Map();
const DEFAULT_SKIP_PATHS = [
  '/api/health',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/exchange-handoff',
  '/api/tenant/public-config',
  '/api/tenant/public-list',
  '/api/billing/webhook',
];

const getCurrentBillingPeriod = (date = new Date()) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const normalizeEndpoint = (req) => {
  const rawPath = `${req.baseUrl || ''}${req.route?.path || req.path || ''}`;
  const path = rawPath.split('?')[0].trim();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return normalized.slice(0, 200) || '/';
};

const trackUsageEvent = (eventTag, units = 1) => (req, res, next) => {
  req.usageEventTag = eventTag;
  req.usageUnits = Math.max(1, Math.floor(Number(units) || 1));
  return next();
};

const getTenantPeriodUsage = async (tenantId, billingPeriod, UsageLogModel = UsageLog) => {
  const [result = {}] = await UsageLogModel.aggregate([
    { $match: { tenantId, billingPeriod } },
    { $group: { _id: null, usedUnits: { $sum: '$units' }, requestCount: { $sum: 1 } } },
  ]);
  return { usedUnits: result.usedUnits || 0, requestCount: result.requestCount || 0 };
};

const checkTenantQuota = async (tenant, { billingPeriod = getCurrentBillingPeriod(), warningThreshold = 0.8, bypassCache = false, UsageLogModel = UsageLog, SubscriptionModel = Subscription } = {}) => {
  const tenantId = tenant?._id;
  const cacheKey = `${String(tenantId)}:${billingPeriod}`;
  const cached = quotaCache.get(cacheKey);
  if (!bypassCache && cached && Date.now() - cached.cachedAt < QUOTA_CACHE_TTL_MS) {
    return { ...cached.value };
  }

  const subscriptionQuery = SubscriptionModel.findOne({ tenantId, status: { $in: ['active', 'trialing'] } });
  const subscription = typeof subscriptionQuery.lean === 'function' ? await subscriptionQuery.lean() : await subscriptionQuery;
  const planTier = subscription?.planTier || 'free';
  const monthlyQuota = subscription?.monthlyQuota ?? PLAN_DEFAULTS.free;
  const { usedUnits } = await getTenantPeriodUsage(tenantId, billingPeriod, UsageLogModel);
  const remainingUnits = Math.max(0, monthlyQuota - usedUnits);
  const percentUsed = monthlyQuota > 0 ? usedUnits / monthlyQuota : 0;
  const value = {
    billingPeriod,
    planTier,
    status: subscription?.status || 'active',
    billingMode: subscription?.billingMode || 'mock',
    monthlyQuota,
    usedUnits,
    remainingUnits,
    percentUsed,
    warning: percentUsed >= warningThreshold,
    exceeded: monthlyQuota > 0 && usedUnits >= monthlyQuota,
  };
  quotaCache.set(cacheKey, { cachedAt: Date.now(), value });
  return { ...value };
};

const clearQuotaCache = (tenantId) => {
  if (tenantId === undefined || tenantId === null) {
    quotaCache.clear();
    return;
  }
  const prefix = `${String(tenantId)}:`;
  for (const key of quotaCache.keys()) {
    if (key.startsWith(prefix)) quotaCache.delete(key);
  }
};

const deriveEventTag = (req) => {
  const path = normalizeEndpoint(req);
  if (/^\/api\/workspace(?:\/|$)/.test(path)) {
    if (req.method === 'POST') return 'workspace_create';
    if (req.method === 'PUT' || req.method === 'PATCH') return 'workspace_update';
    if (req.method === 'DELETE') return 'workspace_delete';
    return 'workspace_read';
  }
  if (/^\/api\/tenant\/branding(?:\/|$)/.test(path)) return 'branding_update';
  if (/^\/api\/rbac(?:\/|$)/.test(path)) return 'rbac_manage';
  return 'api_call';
};

const usageTracker = (options = {}) => {
  const {
    warningThreshold = 0.8,
    enforceHardLimit = process.env.BILLING_ENFORCE_HARD_LIMIT === 'true',
    defaultEventTag,
    defaultUnits = 1,
    skipPaths = DEFAULT_SKIP_PATHS,
    UsageLogModel = UsageLog,
    SubscriptionModel = Subscription,
  } = options;

  return (req, res, next) => {
    const requestPath = String(req.path || '').split('?')[0];
    const isSkipped = skipPaths.some((path) => requestPath === path || requestPath.startsWith(`${path}/`));
    if (req.method === 'OPTIONS' || isSkipped || !req.tenant?._id) return next();

    const startedAt = process.hrtime.bigint();
    const tenant = req.tenant;
    const billingPeriod = getCurrentBillingPeriod();
    checkTenantQuota(tenant, { billingPeriod, warningThreshold, UsageLogModel, SubscriptionModel })
      .then((quotaStatus) => {
        req.quotaStatus = quotaStatus;
        res.set('X-TenantOS-Plan', String(quotaStatus.planTier));
        res.set('X-TenantOS-Subscription-Status', String(quotaStatus.status));
        res.set('X-TenantOS-Quota-Limit', String(quotaStatus.monthlyQuota));
        res.set('X-TenantOS-Quota-Used', String(quotaStatus.usedUnits));
        res.set('X-TenantOS-Quota-Remaining', String(quotaStatus.remainingUnits));
        if (quotaStatus.warning) res.set('X-TenantOS-Quota-Warning', 'true');
        if (quotaStatus.exceeded) res.set('X-TenantOS-Quota-Exceeded', 'true');

        if (quotaStatus.exceeded && enforceHardLimit) {
          return res.status(429).json({
            success: false,
            code: 'QUOTA_EXCEEDED',
            message: 'Monthly API quota exceeded for this workspace. Please upgrade your plan.',
            quota: {
              planTier: quotaStatus.planTier,
              monthlyQuota: quotaStatus.monthlyQuota,
              usedUnits: quotaStatus.usedUnits,
              remainingUnits: 0,
              billingPeriod: quotaStatus.billingPeriod,
            },
          });
        }

        res.once('finish', () => {
          if (res.locals?.skipUsageLog === true || res.statusCode === 429) return;
          const latencyMs = Math.max(0, Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6));
          const units = Math.max(1, Math.floor(Number(req.usageUnits ?? defaultUnits) || 1));
          const entry = quotaCache.get(`${String(tenant._id)}:${billingPeriod}`);
          if (entry) entry.value.usedUnits += units;
          Promise.resolve().then(() => UsageLogModel.create({
            tenantId: tenant._id,
            subdomain: tenant.subdomain,
            domain: normalizeDomain(tenant.domain),
            billingPeriod,
            method: String(req.method || 'GET').toUpperCase(),
            endpoint: normalizeEndpoint(req),
            eventTag: req.usageEventTag || defaultEventTag || deriveEventTag(req),
            statusCode: res.statusCode,
            latencyMs,
            units,
            userId: req.user?.accountId || req.user?.userId || req.user?.id || null,
            userRole: req.user?.role || null,
            syncedToStripe: false,
          })).catch((err) => console.error(`[UsageTracker] Failed to record usage: ${err.message}`));
        });
        return next();
      })
      .catch((err) => {
        console.error(`[UsageTracker] Quota check failed: ${err.message}`);
        res.once('finish', () => {
          if (res.locals?.skipUsageLog === true || res.statusCode === 429) return;
          const latencyMs = Math.max(0, Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6));
          const units = Math.max(1, Math.floor(Number(req.usageUnits ?? defaultUnits) || 1));
          Promise.resolve().then(() => UsageLogModel.create({
            tenantId: tenant._id,
            subdomain: tenant.subdomain,
            domain: normalizeDomain(tenant.domain),
            billingPeriod,
            method: String(req.method || 'GET').toUpperCase(),
            endpoint: normalizeEndpoint(req),
            eventTag: req.usageEventTag || defaultEventTag || deriveEventTag(req),
            statusCode: res.statusCode,
            latencyMs,
            units,
            userId: req.user?.accountId || req.user?.userId || req.user?.id || null,
            userRole: req.user?.role || null,
            syncedToStripe: false,
          })).catch((logErr) => console.error(`[UsageTracker] Failed to record usage: ${logErr.message}`));
        });
        return next();
      });
  };
};

module.exports = {
  getCurrentBillingPeriod,
  normalizeEndpoint,
  trackUsageEvent,
  getTenantPeriodUsage,
  checkTenantQuota,
  clearQuotaCache,
  usageTracker,
};
