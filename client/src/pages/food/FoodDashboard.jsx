// client/src/pages/food/FoodDashboard.jsx
// Food domain dashboard with restaurant and delivery SLA modules.
// Shows live data from /api/workspace/items when available and falls back
// to mock data (foodMockData.js) when there are no live orders yet.
// Day 12: Admins can change an item's status from the live feed.
//
// Colors follow the team's confirmed blue palette:
//   navy #223A5E | primary #355982 | mid #4D79A8 | sky #6E9ECC
//   light #9FC0E3 | pale #D0E1F2 | background #F3F8FD

import { useMemo, useState } from 'react';
import AddFoodItemForm from './AddFoodItemForm';
import StatusToggle from './StatusToggle';
import useFoodData from './useFoodData';
import { isAdmin } from './useRole';
import {
  tenant,
  outlets,
  orders,
  inventoryItems,
  salesLast7Days,
  deliverySLA,
} from './foodMockData';

/* ------------------------------ helpers ------------------------------ */

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const STATUS_ORDER = ['new', 'preparing', 'ready', 'delayed', 'completed', 'cancelled'];

// Full class names are written out so Tailwind can find them.
const BADGE_STYLES = {
  new: 'bg-[#E0F2FE] text-[#075985]',
  preparing: 'bg-[#FEF3C7] text-[#92400E]',
  ready: 'bg-[#D0E1F2] text-[#223A5E]',
  completed: 'bg-[#DCFCE7] text-[#166534]',
  cancelled: 'bg-[#FEE2E2] text-[#991B1B]',
  delayed: 'bg-[#FEE2E2] text-[#991B1B]',
  ok: 'bg-[#DCFCE7] text-[#166534]',
  low: 'bg-[#FEF3C7] text-[#92400E]',
  out: 'bg-[#FEE2E2] text-[#991B1B]',
};

// SLA states used by the live feed.
const SLA_STYLES = {
  met: 'bg-[#DCFCE7] text-[#166534]',
  'at-risk': 'bg-[#FEF3C7] text-[#92400E]',
  breached: 'bg-[#FEE2E2] text-[#991B1B]',
  done: 'bg-[#D0E1F2] text-[#223A5E]',
};

function summarizeOrders(list) {
  const counted = list.filter((o) => o.status !== 'cancelled');
  const sales = counted.reduce((sum, o) => sum + o.total, 0);

  const byStatus = {};
  STATUS_ORDER.forEach((s) => {
    byStatus[s] = list.filter((o) => o.status === s).length;
  });

  const quantities = {};
  counted.forEach((o) => {
    o.items.forEach((item) => {
      quantities[item.name] = (quantities[item.name] || 0) + item.quantity;
    });
  });
  const topItems = Object.entries(quantities)
    .map(([name, quantity]) => ({ name, quantity }))
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
    .slice(0, 3);

  return { sales, count: list.length, byStatus, topItems };
}

function outletName(id) {
  const found = outlets.find((o) => o.id === id);
  return found ? found.name : 'All outlets';
}

function formatTime(iso) {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function slaColor(percent) {
  if (percent >= 90) return '#16A34A';
  if (percent >= 80) return '#F59E0B';
  return '#DC2626';
}

/* --------------------------- small components -------------------------- */

function Card({ title, subtitle, children, className = '' }) {
  return (
    <section
      className={`rounded-lg border border-[#D0E1F2] bg-white p-6 ${className}`}
    >
      <h2 className="text-xl font-semibold text-[#223A5E]">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-[#4D79A8]">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SummaryCard({ label, value, hint }) {
  return (
    <div className="rounded-lg border border-[#D0E1F2] bg-white p-6">
      <p className="text-sm text-[#4D79A8]">{label}</p>
      <p className="mt-2 text-3xl font-bold text-[#223A5E]">{value}</p>
      {hint && <p className="mt-1 text-sm text-[#4D79A8]">{hint}</p>}
    </div>
  );
}

function Badge({ kind }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm font-medium capitalize ${BADGE_STYLES[kind]}`}
    >
      {kind}
    </span>
  );
}

/* ------------------------------ modules -------------------------------- */

function SalesChart({ data }) {
  const max = Math.max(1, ...data.map((d) => Number(d.sales) || 0));
  return (
    <div
      className="flex h-48 items-end gap-3"
      role="img"
      aria-label="Bar chart of sales for the last 7 days"
    >
      {data.map((d) => (
        <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-sm text-[#4D79A8]">
            {((Number(d.sales) || 0) / 1000).toFixed(1)}k
          </span>
          <div
            className="w-full rounded-t bg-[#355982]"
            style={{ height: `${Math.round(((Number(d.sales) || 0) / max) * 120)}px` }}
          />
          <span className="text-sm font-medium text-[#223A5E]">{d.day}</span>
        </div>
      ))}
    </div>
  );
}

function StatusBreakdown({ byStatus }) {
  return (
    <ul className="space-y-3">
      {STATUS_ORDER.map((status) => (
        <li key={status} className="flex items-center justify-between">
          <Badge kind={status} />
          <span className="text-lg font-semibold text-[#223A5E]">
            {byStatus[status]}
          </span>
        </li>
      ))}
    </ul>
  );
}

function DeliverySLA({ sla }) {
  const withinTarget = sla.averageMinutes <= sla.targetMinutes;
  const color = slaColor(sla.onTimePercent);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="text-sm text-[#4D79A8]">On-time deliveries</p>
        <p className="mt-1 text-4xl font-bold" style={{ color }}>
          {sla.onTimePercent}%
        </p>
        <div
          className="mt-3 h-3 w-full rounded-full bg-[#D0E1F2]"
          role="progressbar"
          aria-valuenow={sla.onTimePercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="On-time delivery percentage"
        >
          <div
            className="h-3 rounded-full"
            style={{ width: `${sla.onTimePercent}%`, backgroundColor: color }}
          />
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-[#F3F8FD] p-3">
            <dt className="text-sm text-[#4D79A8]">Target</dt>
            <dd className="text-lg font-semibold text-[#223A5E]">
              {sla.targetMinutes} min
            </dd>
          </div>
          <div className="rounded-lg bg-[#F3F8FD] p-3">
            <dt className="text-sm text-[#4D79A8]">Average</dt>
            <dd className="text-lg font-semibold text-[#223A5E]">
              {sla.averageMinutes} min
            </dd>
          </div>
          <div className="rounded-lg bg-[#F3F8FD] p-3">
            <dt className="text-sm text-[#4D79A8]">Delayed</dt>
            <dd className="text-lg font-semibold text-[#223A5E]">
              {sla.delayedOrders}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-sm font-medium text-[#223A5E]">
          {withinTarget
            ? 'Average delivery time is within the target.'
            : 'Average delivery time is above the target.'}
        </p>
      </div>

      <div>
        <p className="text-sm text-[#4D79A8]">On-time % for the last 7 days</p>
        <div
          className="mt-3 flex h-40 items-end gap-2"
          role="img"
          aria-label="Bar chart of on-time delivery percentage for the last 7 days"
        >
          {sla.onTimeLast7Days.map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs text-[#4D79A8]">{d.onTimePercent}%</span>
              <div
                className="w-full rounded-t"
                style={{
                  height: `${Math.round(d.onTimePercent * 0.9)}px`,
                  backgroundColor: slaColor(d.onTimePercent),
                }}
              />
              <span className="text-sm font-medium text-[#223A5E]">{d.day}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LowStock({ items }) {
  if (items.length === 0) {
    return <p className="text-[#4D79A8]">All ingredients are well stocked.</p>;
  }
  return (
    <ul className="divide-y divide-[#D0E1F2]">
      {items.map((item) => (
        <li key={item.id} className="flex items-center justify-between py-3">
          <div>
            <p className="font-medium text-[#223A5E]">{item.name}</p>
            <p className="text-sm text-[#4D79A8]">
              {item.quantity} {item.unit} left (minimum {item.minLevel})
            </p>
          </div>
          <Badge kind={item.status} />
        </li>
      ))}
    </ul>
  );
}

function TopItems({ items }) {
  if (items.length === 0) {
    return <p className="text-[#4D79A8]">No orders yet.</p>;
  }
  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        <li key={item.name} className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D0E1F2] font-semibold text-[#223A5E]">
            {index + 1}
          </span>
          <span className="flex-1 text-[#223A5E]">{item.name}</span>
          <span className="text-sm text-[#4D79A8]">{item.quantity} sold</span>
        </li>
      ))}
    </ol>
  );
}

function RecentOrders({ list }) {
  if (list.length === 0) {
    return <p className="text-[#4D79A8]">No orders for this outlet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="bg-[#D0E1F2] text-[#223A5E]">
            <th className="px-4 py-3 font-semibold">Order</th>
            <th className="px-4 py-3 font-semibold">Outlet</th>
            <th className="px-4 py-3 font-semibold">Type</th>
            <th className="px-4 py-3 font-semibold">Time</th>
            <th className="px-4 py-3 font-semibold">Total</th>
            <th className="px-4 py-3 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody>
          {list.map((order) => (
            <tr
              key={order.id}
              className="border-b border-[#D0E1F2] hover:bg-[#F3F8FD]"
            >
              <td className="px-4 py-3 font-medium text-[#223A5E]">
                {order.id}
              </td>
              <td className="px-4 py-3 text-[#223A5E]">
                {outletName(order.outletId)}
              </td>
              <td className="px-4 py-3 capitalize text-[#223A5E]">
                {order.type}
              </td>
              <td className="px-4 py-3 text-[#223A5E]">
                {formatTime(order.createdAt)}
              </td>
              <td className="px-4 py-3 text-[#223A5E]">
                {money.format(order.total)}
              </td>
              <td className="px-4 py-3">
                <Badge kind={order.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Live order / SLA feed built from /api/workspace/items.
// Day 12: each row has a status control. Admins get a dropdown (PATCH),
// managers see a plain label (handled inside StatusToggle).
function LiveSlaFeed({ feed, onChanged }) {
  if (feed.length === 0) {
    return <p className="text-[#4D79A8]">No live orders yet.</p>;
  }
  return (
    <ul className="divide-y divide-[#D0E1F2]">
      {feed.map((o) => (
        <li key={o.id} className="flex items-center justify-between gap-4 py-3">
          <div>
            <p className="font-medium text-[#223A5E]">{o.title}</p>
            <p className="text-sm text-[#4D79A8]">
              {money.format(o.amount)}
              {o.slaMinutes ? ` · SLA ${o.slaMinutes} min` : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-block rounded-full px-3 py-1 text-sm font-medium capitalize ${SLA_STYLES[o.slaState]}`}
            >
              {o.slaState}
            </span>
            <StatusToggle id={o.id} status={o.status} onChanged={onChanged} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------- page ---------------------------------- */

export default function FoodDashboard() {
  const [outletId, setOutletId] = useState('all');
  const canManage = isAdmin();

  // Live data from the tenant's own database.
  const {
    orders: liveOrders,
    metrics,
    slaFeed,
    loading,
    error,
    reload,
  } = useFoodData();
  const isLive = !loading && !error;

  const visibleOrders = useMemo(() => {
    const source = isLive ? liveOrders : orders;
    const list = outletId === 'all' ? source : source.filter((o) => o.outletId === outletId);
    return [...list].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [outletId, isLive, liveOrders]);

  const summary = useMemo(() => summarizeOrders(visibleOrders), [visibleOrders]);

  const lowStock = useMemo(
    () =>
      inventoryItems
        .filter((item) => item.status !== 'ok')
        .sort((a, b) => (a.status === 'out' ? -1 : 1) - (b.status === 'out' ? -1 : 1)),
    []
  );

  // Cards use live numbers when there are live orders, mock numbers otherwise.
  const salesValue = summary.sales;
  const ordersValue = summary.count;
  const ordersHint = isLive
    ? `${metrics.byStatus.new || 0} new, ${metrics.byStatus.preparing || 0} preparing, ${metrics.delayedCount} delayed`
    : `${summary.byStatus.new + summary.byStatus.preparing} in progress`;
  const onTimeValue = isLive ? metrics.onTimePercent : deliverySLA.onTimePercent;
  const displayOutlets = isLive
    ? [...new Set(liveOrders.map((o) => o.outletId).filter(Boolean))].map((id) => ({ id, name: id }))
    : outlets;

  return (
    <main className="min-h-screen bg-[#F3F8FD] p-6 md:p-8">
      <div className="mx-auto max-w-[1200px] space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#223A5E]">Food Dashboard</h1>
            <p className="mt-1 text-[#4D79A8]">{tenant.companyName}</p>
          </div>
          <div>
            <label
              htmlFor="outlet"
              className="mb-1 block text-sm font-medium text-[#223A5E]"
            >
              Outlet
            </label>
            <select
              id="outlet"
              value={outletId}
              onChange={(e) => setOutletId(e.target.value)}
              className="rounded-md border border-[#9FC0E3] bg-white px-4 py-2 text-[#223A5E] focus:border-[#355982] focus:outline-none"
            >
              <option value="all">All outlets</option>
              {displayOutlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Live data status */}
        {loading && (
          <p className="text-sm text-[#4D79A8]">Loading live data...</p>
        )}
        {error && !loading && (
          <p className="rounded-md bg-[#FEE2E2] px-4 py-2 text-sm text-[#991B1B]">
            {error} Showing mock data instead.
          </p>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Today's sales"
            value={money.format(salesValue)}
            hint={isLive ? 'Live, cancelled orders not counted' : 'Cancelled orders not counted'}
          />
          <SummaryCard label="Orders today" value={ordersValue} hint={ordersHint} />
          <SummaryCard
            label="Low-stock items"
            value={lowStock.length}
            hint="Company-wide"
          />
          <SummaryCard
            label="On-time deliveries"
            value={`${onTimeValue}%`}
            hint={`Target ${deliverySLA.targetMinutes} min`}
          />
        </div>

        {/* Restaurant modules */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card
            title="Sales, last 7 days"
            subtitle="Company-wide, in thousands of rupees"
            className="lg:col-span-2"
          >
            <SalesChart data={salesLast7Days} />
          </Card>
          <Card title="Orders by status">
            <StatusBreakdown byStatus={summary.byStatus} />
          </Card>
        </div>

        {/* Delivery SLA module */}
        <Card
          title="Delivery SLA"
          subtitle="How well deliveries meet the promised time"
        >
          <DeliverySLA sla={deliverySLA} />
        </Card>

        {/* Live order / SLA feed (Day 12: admin status toggle) */}
        {isLive && (
          <Card
            title="Live order / SLA feed"
            subtitle="Newest orders from your workspace. Admins can change status."
          >
            <LiveSlaFeed feed={slaFeed} onChanged={reload} />
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Low-stock alerts" className="lg:col-span-2">
            <LowStock items={lowStock} />
          </Card>
          <Card title="Top items">
            <TopItems items={summary.topItems} />
          </Card>
        </div>

        {/* Day 11: create a restaurant / delivery item */}
        <Card title="Add food order">
          {canManage ? (
            <AddFoodItemForm onCreated={reload} />
          ) : (
            <p className="text-sm text-[#4D79A8]">Order creation is available to workspace admins.</p>
          )}
        </Card>

        <Card title="Recent orders" subtitle={outletName(outletId)}>
          <RecentOrders list={visibleOrders} />
        </Card>

        <p className="text-sm text-[#4D79A8]">
          {isLive
            ? 'Summary cards and the SLA feed show live data. Charts, inventory and recent orders still use mock data.'
            : 'Showing mock data. Sales chart, inventory and delivery SLA are company-wide. Orders and the cards above follow the outlet filter.'}
        </p>
      </div>
    </main>
  );
}
