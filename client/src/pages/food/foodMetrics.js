// client/src/pages/food/foodMetrics.js
// Pure helpers that turn raw workspace items into Food dashboard numbers.
// No React and no API calls in here, so they are easy to test.

export const DELAYED = 'delayed';
export const COMPLETED = 'completed';

/** Only the items that are orders. */
export function getOrders(items = []) {
  return items.filter((item) => item && item.type === 'order').map((item) => ({
    ...item,
    id: String(item._id || item.id || ''),
    title: item.title || item.name || 'Untitled order',
    slaMinutes: Number(item.slaMinutes ?? item.data?.slaMinutes) || 0,
    assignedTo: item.assignedTo || item.data?.assignedTo || '',
    total: Number(item.total ?? item.amount) || 0,
    outletId: item.outletId || null,
    items: Array.isArray(item.items) ? item.items : (Array.isArray(item.data?.items) ? item.data.items : []),
    createdAt: item.createdAt || null,
  }));
}

/** Total revenue of all non-cancelled orders. */
export function calcRevenue(orders = []) {
  return orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
}

/** Average order value, rounded to a whole number. */
export function calcAverageOrderValue(orders = []) {
  const valid = orders.filter((o) => o.status !== 'cancelled');
  if (valid.length === 0) return 0;
  return Math.round(calcRevenue(valid) / valid.length);
}

/** Percentage of orders that were NOT delayed (SLA met). */
export function calcOnTimePercent(orders = []) {
  if (orders.length === 0) return 0;
  const delayed = orders.filter((o) => o.status === DELAYED).length;
  return Math.round(((orders.length - delayed) / orders.length) * 100);
}

/** Count of orders per status, for example { pending: 2, delayed: 1 }. */
export function countByStatus(orders = []) {
  return orders.reduce((acc, o) => {
    const key = o.status || 'unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

/** Minutes since the order was created. */
export function minutesSince(dateValue) {
  if (!dateValue) return 0;
  const diff = Date.now() - new Date(dateValue).getTime();
  return Math.max(0, Math.round(diff / 60000));
}

/** SLA state of one order: 'met', 'at-risk', 'breached' or 'done'. */
export function getSlaState(order) {
  if (order.status === COMPLETED) return 'done';
  if (order.status === DELAYED) return 'breached';
  const limit = Number(order.slaMinutes) || 0;
  if (!limit) return 'met';
  const used = minutesSince(order.createdAt);
  if (used > limit) return 'breached';
  if (used >= limit * 0.8) return 'at-risk';
  return 'met';
}

/** The N newest orders, each with its SLA state, for the order/SLA feed. */
export function buildSlaFeed(orders = [], limit = 8) {
  return [...orders]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, limit)
    .map((o) => ({
      id: o._id,
      title: o.title,
      amount: Number(o.amount) || 0,
      status: o.status,
      slaMinutes: Number(o.slaMinutes) || 0,
      slaState: getSlaState(o),
      createdAt: o.createdAt,
    }));
}

/** All dashboard numbers in one object. */
export function buildMetrics(items = []) {
  const orders = getOrders(items);
  return {
    totalOrders: orders.length,
    revenue: calcRevenue(orders),
    averageOrderValue: calcAverageOrderValue(orders),
    onTimePercent: calcOnTimePercent(orders),
    delayedCount: orders.filter((o) => o.status === DELAYED).length,
    byStatus: countByStatus(orders),
  };
}
