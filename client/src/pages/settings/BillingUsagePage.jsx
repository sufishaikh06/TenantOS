import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowLeft, CheckCircle2, CircleDashed, CreditCard, RefreshCw, TrendingUp } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { changeBillingPlan, fetchBillingPlans, fetchBillingUsage, syncBillingUsage } from "../../api.js";

const number = (value) => new Intl.NumberFormat().format(Number(value || 0));
const dateLabel = (value) => new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

function UsageChart({ daily }) {
  const max = Math.max(1, ...daily.map((item) => Number(item.requests || 0)));
  const width = 760;
  const height = 210;
  const left = 34;
  const right = 14;
  const top = 14;
  const bottom = 34;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const points = daily.map((item, index) => {
    const x = left + (daily.length <= 1 ? chartWidth / 2 : (index / (daily.length - 1)) * chartWidth);
    const y = top + chartHeight - (Number(item.requests || 0) / max) * chartHeight;
    return `${x},${y}`;
  }).join(" ");
  const area = `${left},${top + chartHeight} ${points} ${left + chartWidth},${top + chartHeight}`;
  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily API requests over the last 14 days" className="w-full">
        {[0, 0.5, 1].map((ratio) => {
          const y = top + chartHeight - chartHeight * ratio;
          return <g key={ratio}><line x1={left} y1={y} x2={left + chartWidth} y2={y} stroke="var(--border-soft)" strokeDasharray="4 5"/><text x="4" y={y + 4} fill="var(--text-muted)" fontSize="10">{Math.round(max * ratio)}</text></g>;
        })}
        <polygon points={area} fill="var(--brand-primary)" opacity=".10"/>
        <polyline points={points} fill="none" stroke="var(--brand-primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        {daily.map((item, index) => {
          const x = left + (daily.length <= 1 ? chartWidth / 2 : (index / (daily.length - 1)) * chartWidth);
          const y = top + chartHeight - (Number(item.requests || 0) / max) * chartHeight;
          return <g key={item.date}><circle cx={x} cy={y} r="3.5" fill="var(--brand-primary)"/>{(index % 2 === 0 || index === daily.length - 1) && <text x={x} y={height - 8} textAnchor="middle" fill="var(--text-muted)" fontSize="10">{dateLabel(item.date)}</text>}</g>;
        })}
      </svg>
    </div>
  );
}

export default function BillingUsagePage() {
  const { domain = "education" } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [plans, setPlans] = useState([]);
  const [savingPlan, setSavingPlan] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const result = await fetchBillingUsage();
      if (!result?.success) throw new Error(result?.message || "Billing usage response was incomplete.");
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to load billing usage.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    fetchBillingPlans().then((result) => setPlans(result?.plans || [])).catch((err) => setError(err.response?.data?.message || err.message || "Unable to load plans."));
  }, [load]);

  const handlePlanChange = async (tier) => {
    setSavingPlan(tier); setNotice(""); setError("");
    try {
      const result = await changeBillingPlan(tier);
      setNotice(result.message || `Mock plan changed to ${tier}.`);
      await load(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to change plan.");
    } finally { setSavingPlan(""); }
  };

  const handleSync = async () => {
    setSyncing(true); setNotice(""); setError("");
    try {
      const result = await syncBillingUsage();
      setNotice(`${result.message || "Usage synced locally."} ${number(result.syncedRecords)} records updated.`);
      await load(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to sync usage.");
    } finally { setSyncing(false); }
  };

  const daily = data?.daily || [];
  const plan = data?.plan || {};
  const usage = data?.usage || {};
  const maxDaily = useMemo(() => Math.max(1, ...daily.map((item) => Number(item.requests || 0))), [daily]);
  const quotaPercent = Math.min(100, Math.max(0, Number(usage.percentUsed || 0)));
  const isExceeded = Boolean(usage.exceeded || usage.overage > 0);
  const isWarning = Boolean(usage.warning || quotaPercent >= 80);

  return (
    <main className="min-h-screen px-4 py-7 sm:px-6 lg:px-8" style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}>
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to={`/dashboard/${domain}`} className="mb-3 inline-flex items-center gap-2 text-sm font-semibold"><ArrowLeft size={16}/> Back to workspace</Link>
            <p className="text-xs font-bold uppercase tracking-[.18em] opacity-60">Workspace administration</p>
            <h1 className="mt-1 text-3xl font-extrabold">Billing &amp; API usage</h1>
            <p className="mt-2 text-sm opacity-70">Monitor your plan quota, daily API activity and usage synchronization.</p>
          </div>
          <button type="button" onClick={() => load(true)} disabled={loading || refreshing} className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:opacity-50" style={{ borderColor: "var(--border-soft)", background: "var(--surface-card)" }}>
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""}/> Refresh
          </button>
        </header>

        {notice && <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}
        {loading ? <section className="rounded-2xl border p-8 text-center text-sm opacity-70" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>Loading billing usage…</section> : data && <>
          {isExceeded && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-900"><AlertTriangle className="mt-0.5 shrink-0"/><div><p className="font-bold">API quota exceeded</p><p className="mt-1 text-sm">Your workspace is {number(usage.overage)} requests over its monthly quota. Review your plan or contact your workspace administrator.</p></div></div>}
          {!isExceeded && isWarning && <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900"><AlertTriangle className="mt-0.5 shrink-0"/><div><p className="font-bold">Approaching monthly quota</p><p className="mt-1 text-sm">You have used {quotaPercent.toFixed(1)}% of your current monthly API allowance.</p></div></div>}

          <section className="grid gap-4 lg:grid-cols-[1.05fr_1.5fr]">
            <article className="rounded-2xl border p-5 sm:p-6" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
              <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-bold"><CreditCard size={18}/> Current plan</div><span className="rounded-full px-3 py-1 text-xs font-bold capitalize" style={{ background: "var(--surface-soft)", color: "var(--brand-primary)" }}>{plan.status || "active"}</span></div>
              <h2 className="mt-4 text-3xl font-extrabold capitalize">{plan.tier || "Free"} <span className="text-base font-semibold opacity-55">plan</span></h2>
              <p className="mt-2 text-sm opacity-65">Billing mode: <span className="font-semibold capitalize">{plan.billingMode || "mock"}</span></p>
              <div className="mt-5 rounded-xl p-4" style={{ background: "var(--surface-soft)" }}>
                <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold opacity-65">Monthly API quota</p><p className="mt-1 text-2xl font-extrabold tabular-nums">{number(plan.monthlyQuota)}</p></div><Activity size={24} style={{ color: "var(--brand-primary)" }}/></div>
              </div>
            </article>

            <article className="rounded-2xl border p-5 sm:p-6" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">Quota usage</h2><span className="text-sm font-bold tabular-nums">{quotaPercent.toFixed(1)}%</span></div>
              <div className="mt-5 h-3 overflow-hidden rounded-full" style={{ background: "var(--surface-soft)" }}><div className="h-full rounded-full transition-all" style={{ width: `${quotaPercent}%`, background: isExceeded ? "#DC5454" : isWarning ? "#D99A27" : "var(--brand-primary)" }}/></div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm"><span className="font-semibold tabular-nums">{number(usage.totalRequests)} used</span><span className="opacity-65 tabular-nums">{number(usage.remaining)} remaining</span></div>
              <p className="mt-5 text-xs opacity-60">Usage period: {data.period || "Current billing period"}</p>
            </article>
          </section>

          <section className="rounded-2xl border p-5 sm:p-6" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Available plans</h2><p className="mt-1 text-sm opacity-65">Mock plans for testing. No payment is collected.</p></div><button type="button" onClick={handleSync} disabled={syncing || loading} className="rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50" style={{ background: "var(--brand-primary)" }}><span className="inline-flex items-center gap-2"><RefreshCw size={15} className={syncing ? "animate-spin" : ""}/>{syncing ? "Syncing…" : "Sync usage now"}</span></button></div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{plans.map((item) => <article key={item.tier} className="rounded-xl border p-4" style={{ borderColor: "var(--border-soft)", background: "var(--surface-soft)" }}><h3 className="font-bold capitalize">{item.tier}</h3><p className="mt-1 text-xl font-extrabold tabular-nums">{number(item.monthlyQuota)}</p><p className="text-xs opacity-60">API requests / month</p><button type="button" disabled={savingPlan !== "" || item.tier === plan.tier} onClick={() => handlePlanChange(item.tier)} className="mt-3 w-full rounded-lg border px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50" style={{ borderColor: "var(--border-soft)", background: "var(--surface-card)" }}>{savingPlan === item.tier ? "Updating…" : item.tier === plan.tier ? "Current plan" : `Select ${item.tier}`}</button></article>)}</div>
            <p className="mt-3 text-xs opacity-60">Manual sync only updates local UsageLog records and mock subscription metadata. It does not contact Stripe or process payments.</p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total API requests", value: usage.totalRequests, note: "Units recorded this period", icon: Activity },
              { label: "Synced usage", value: usage.syncedRequests, note: "Usage synchronized to billing", icon: CheckCircle2 },
              { label: "Unsynced usage", value: usage.unsyncedRequests, note: "Waiting for billing sync", icon: CircleDashed },
              { label: "Over quota", value: usage.overage, note: "Requests above plan allowance", icon: TrendingUp },
            ].map((card) => { const Icon = card.icon; return <article key={card.label} className="rounded-2xl border p-5" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold opacity-70">{card.label}</p><Icon size={19} style={{ color: "var(--brand-primary)" }}/></div><p className="mt-4 text-2xl font-extrabold tabular-nums">{number(card.value)}</p><p className="mt-1 text-xs opacity-55">{card.note}</p></article>; })}
          </section>

          <section className="rounded-2xl border p-5 sm:p-6" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
            <div className="mb-4"><h2 className="text-lg font-bold">Daily API requests</h2><p className="mt-1 text-sm opacity-65">Recorded request units over the last 14 days.</p></div>
            {daily.length ? <UsageChart daily={daily}/> : <p className="py-10 text-center text-sm opacity-60">No daily usage data is available yet.</p>}
          </section>

          <section className="overflow-hidden rounded-2xl border" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
            <div className="border-b p-5" style={{ borderColor: "var(--border-soft)" }}><h2 className="font-bold">Daily usage details</h2><p className="mt-1 text-sm opacity-65">Synced and unsynced request units by day.</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-sm"><thead style={{ background: "var(--surface-soft)" }}><tr><th className="p-3 text-left">Date</th><th className="p-3 text-right">API requests</th><th className="p-3 text-right">Synced</th><th className="p-3 text-right">Unsynced</th><th className="p-3 text-right">Daily share</th></tr></thead><tbody>{daily.slice().reverse().map((row) => <tr key={row.date} className="border-t" style={{ borderColor: "var(--border-soft)" }}><td className="p-3 font-semibold">{dateLabel(row.date)}</td><td className="p-3 text-right tabular-nums">{number(row.requests)}</td><td className="p-3 text-right tabular-nums">{number(row.synced)}</td><td className="p-3 text-right tabular-nums">{number(row.unsynced)}</td><td className="p-3 text-right"><div className="ml-auto h-2 w-24 overflow-hidden rounded-full" style={{ background: "var(--surface-soft)" }}><div className="h-full rounded-full" style={{ width: `${Math.min(100, (Number(row.requests || 0) / maxDaily) * 100)}%`, background: "var(--brand-primary)" }}/></div></td></tr>)}</tbody></table></div>
            <div className="border-t px-5 py-3 text-xs opacity-60" style={{ borderColor: "var(--border-soft)" }}>Last updated: {data.generatedAt ? new Date(data.generatedAt).toLocaleString() : "—"} · Last billing sync: {data.sync?.lastSyncedAt ? new Date(data.sync.lastSyncedAt).toLocaleString() : "Not synced yet"}</div>
          </section>
        </>}
      </div>
    </main>
  );
}
