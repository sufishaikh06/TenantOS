import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  GraduationCap,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { EDUCATION_TENANTS } from "./educationMockData";
import { createEducationBatch, deleteEducationBatch, fetchEducationWorkspace, fetchMyPermissions, hasEduPermission, updateEducationBatch } from "./educationApi";
import { getActiveTenant, getStoredTenantSubdomain, getTenantSubdomain, getStoredUser } from "../../api.js";

const statusStyles = {
  Live: "bg-[#E4F3EC] text-[#26734D]",
  Upcoming: "bg-[#FFF4D8] text-[#8B6417]",
  Full: "bg-[#FCE7E7] text-[#A33B3B]",
  Active: "bg-[#E4F3EC] text-[#26734D]",
  "In Class": "bg-[#E4EDFA] text-[#355982]",
  "On Leave": "bg-[#FCE7E7] text-[#A33B3B]",
};

const initialBatch = {
  name: "",
  examCategory: "JEE",
  leadFaculty: "",
  schedule: "",
  enrolled: "0",
  capacity: "500",
  status: "Upcoming",
};

function formatNumber(value) {
  return new Intl.NumberFormat("en-IN").format(value);
}

function ProgressBar({ value, max, tone = "bg-[#4D79A8]" }) {
  const percentage = Math.min(100, Math.round((Number(value) / Math.max(1, Number(max))) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6EFF8]">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${percentage}%` }} />
    </div>
  );
}

function StatusPill({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${statusStyles[status] || "bg-[#F3F8FD] text-[#526B87]"}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function KpiCard({ icon: Icon, label, value, detail }) {
  const safeValue = value == null || Number.isNaN(Number(value)) ? 0 : value;
  return (
    <article className="rounded-2xl border border-[#D0E1F2] bg-[var(--kpi-card-bg,#fff)] p-5 shadow-[0_8px_24px_rgba(34,58,94,0.05)] dark:bg-[#172A43]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#526B87]">{label}</p>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#223A5E] dark:text-white">{safeValue}</p>
          <p className="mt-1 text-xs font-medium text-[#6E9ECC]">{detail}</p>
        </div>
        <div className="rounded-xl bg-[#F3F8FD] p-3 text-[#4D79A8]"><Icon size={21} strokeWidth={2.2} /></div>
      </div>
    </article>
  );
}

function EducationDashboard() {
  const storedTenant = getActiveTenant() || {};
  const storedUser = getStoredUser() || {};
  const initialTenantKey = storedTenant.subdomain || getTenantSubdomain() || getStoredTenantSubdomain() || "";
  const [activeTenantKey, setActiveTenantKey] = useState(initialTenantKey);
  const [role] = useState(storedUser.role || "Viewer");
  const [batchSearch, setBatchSearch] = useState("");
  const [batchCategory, setBatchCategory] = useState("All");
  const [facultySearch, setFacultySearch] = useState("");
  const [showNewBatch, setShowNewBatch] = useState(false);
  const [newBatch, setNewBatch] = useState(initialBatch);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sourceStatus, setSourceStatus] = useState({ source: "fallback", reason: "Loading workspace data" });
  const [feedback, setFeedback] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);
  const [permissionError, setPermissionError] = useState("");
  const [tenantBatches, setTenantBatches] = useState(() => ({
    pw: [...EDUCATION_TENANTS.pw.batches],
    unacademy: [...EDUCATION_TENANTS.unacademy.batches],
  }));
  const [tenantFaculty, setTenantFaculty] = useState(() => ({
    pw: [...EDUCATION_TENANTS.pw.faculty],
    unacademy: [...EDUCATION_TENANTS.unacademy.faculty],
  }));
  const [tenantAttendance, setTenantAttendance] = useState(() => ({
    pw: EDUCATION_TENANTS.pw.kpis.avgAttendance,
    unacademy: EDUCATION_TENANTS.unacademy.kpis.avgAttendance,
  }));

  const tenant = { ...(EDUCATION_TENANTS[activeTenantKey] || {}), ...storedTenant, subdomain: storedTenant.subdomain || activeTenantKey, name: storedTenant.name || EDUCATION_TENANTS[activeTenantKey]?.name || "Education Workspace" };
  const batches = tenantBatches[activeTenantKey] || [];
  const faculty = tenantFaculty[activeTenantKey] || [];

  const loadWorkspace = async (subdomain, { refresh = false } = {}) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setFeedback(null);
    try {
      const result = await fetchEducationWorkspace(subdomain);
      setTenantBatches((current) => ({ ...current, [subdomain]: result.batches }));
      setTenantFaculty((current) => ({ ...current, [subdomain]: result.faculty }));
      setTenantAttendance((current) => ({ ...current, [subdomain]: result.kpis.avgAttendance }));
      setSourceStatus({ source: result.source, reason: result.reason });
    } catch (error) {
      if (error?.name !== "AbortError") setFeedback({ type: "error", message: error.message || "Unable to load workspace" });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!activeTenantKey) {
      setIsLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setIsLoading(true);
    setSourceStatus({ source: "fallback", reason: "Loading workspace data" });
    fetchEducationWorkspace(activeTenantKey, { signal: controller.signal })
      .then((result) => {
        setTenantBatches((current) => ({ ...current, [activeTenantKey]: result.batches }));
        setTenantFaculty((current) => ({ ...current, [activeTenantKey]: result.faculty }));
        setTenantAttendance((current) => ({ ...current, [activeTenantKey]: result.kpis.avgAttendance }));
        setSourceStatus({ source: result.source, reason: result.reason });
      })
      .catch((error) => {
        if (error?.name !== "AbortError") setFeedback({ type: "error", message: error.message || "Unable to load workspace" });
      })
      .finally(() => setIsLoading(false));
    return () => controller.abort();
  }, [activeTenantKey]);

  useEffect(() => {
    let cancelled = false;
    fetchMyPermissions().then((payload) => {
      if (cancelled) return;
      setPermissions(Array.isArray(payload.permissions) ? payload.permissions : []);
      setPermissionError("");
      setPermissionsLoaded(true);
    }).catch((error) => {
      if (cancelled) return;
      setPermissions([]);
      setPermissionError(error.status === 403 ? "Access denied: your workspace role is disabled." : "Workspace permissions could not be loaded. Write actions are disabled.");
      setPermissionsLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

  const kpis = useMemo(() => ({
    activeBatches: batches.filter((batch) => ["Live", "Active"].includes(batch.status)).length,
    totalStudents: batches.reduce((total, batch) => total + Number(batch.enrolled || 0), 0),
    activeFaculty: faculty.filter((member) => !["On Leave", "Inactive"].includes(member.status)).length,
    avgAttendance: tenantAttendance[activeTenantKey],
  }), [activeTenantKey, batches, faculty, tenantAttendance]);
  const canRead = hasEduPermission(permissions, "education", "read", "*");
  const canCreateBatch = permissionsLoaded && !permissionError && hasEduPermission(permissions, "education", "create", "batch");
  const canUpdateBatch = permissionsLoaded && !permissionError && hasEduPermission(permissions, "education", "update", "batch");
  const canDeleteBatch = permissionsLoaded && !permissionError && hasEduPermission(permissions, "education", "delete", "batch");
  const canUpdateFaculty = permissionsLoaded && !permissionError && hasEduPermission(permissions, "education", "update", "faculty");
  const readOnly = permissionsLoaded && canRead && !canCreateBatch && !canUpdateBatch && !canDeleteBatch && !canUpdateFaculty;

  const categories = useMemo(() => ["All", ...new Set(batches.map((batch) => batch.examCategory))], [batches]);
  const filteredBatches = useMemo(() => {
    const query = batchSearch.trim().toLowerCase();
    return batches.filter((batch) => {
      const matchesSearch = !query || `${batch.name} ${batch.leadFaculty}`.toLowerCase().includes(query);
      return matchesSearch && (batchCategory === "All" || batch.examCategory === batchCategory);
    });
  }, [batchCategory, batchSearch, batches]);
  const filteredFaculty = useMemo(() => {
    const query = facultySearch.trim().toLowerCase();
    return faculty.filter((member) => !query || `${member.name} ${member.subject}`.toLowerCase().includes(query));
  }, [faculty, facultySearch]);

  const updateNewBatch = (field, value) => setNewBatch((current) => ({ ...current, [field]: value }));

  const addBatch = async (event) => {
    event.preventDefault();
    if (!canCreateBatch || !activeTenantKey || isSubmitting || !newBatch.name.trim() || !newBatch.leadFaculty.trim() || !newBatch.schedule.trim()) return;
    const batch = {
      ...newBatch,
      id: `${activeTenantKey}-${Date.now()}`,
      name: newBatch.name.trim(),
      leadFaculty: newBatch.leadFaculty.trim(),
      schedule: newBatch.schedule.trim(),
      enrolled: Number(newBatch.enrolled) || 0,
      capacity: Number(newBatch.capacity) || 1,
    };
    setIsSubmitting(true);
    setFeedback(null);
    const result = await createEducationBatch(activeTenantKey, batch);
    setIsSubmitting(false);
    if (result.ok) {
      setTenantBatches((current) => ({ ...current, [activeTenantKey]: [result.batch, ...current[activeTenantKey]] }));
      setFeedback({ type: "success", message: "Saved to tenant workspace API" });
      setNewBatch(initialBatch);
      setShowNewBatch(false);
    } else {
      setFeedback({ type: "error", message: result.error });
    }
  };

  const toggleFacultyStatus = (id) => {
    if (!canUpdateFaculty) return;
    setTenantFaculty((current) => ({
      ...current,
      [activeTenantKey]: current[activeTenantKey].map((member) => (
        member.id === id ? { ...member, status: member.status === "Active" ? "In Class" : "Active" } : member
      )),
    }));
    setFeedback({ type: "info", message: "Faculty status changed locally; it will be saved when workspace status updates are supported." });
  };

  const updateBatchStatus = async (batch) => {
    if (!canUpdateBatch) return;
    const nextStatus = batch.status === "Live" ? "Upcoming" : "Live";
    const result = await updateEducationBatch(activeTenantKey, batch.id, { status: nextStatus });
    if (!result.ok) return setFeedback({ type: "error", message: result.error });
    setTenantBatches((current) => ({ ...current, [activeTenantKey]: current[activeTenantKey].map((item) => item.id === batch.id ? { ...item, status: nextStatus } : item) }));
    setFeedback({ type: "success", message: "Batch status updated." });
  };

  const removeBatch = async (batch) => {
    if (!canDeleteBatch) return;
    const result = await deleteEducationBatch(activeTenantKey, batch.id);
    if (!result.ok) return setFeedback({ type: "error", message: result.error });
    setTenantBatches((current) => ({ ...current, [activeTenantKey]: current[activeTenantKey].filter((item) => item.id !== batch.id) }));
    setFeedback({ type: "success", message: "Batch deleted." });
  };

  const switchTenant = (key) => {
    if (key === activeTenantKey) return;
    setActiveTenantKey(key);
    setBatchSearch("");
    setBatchCategory("All");
    setFacultySearch("");
  };

  return (
    <main className="education-dashboard min-h-[calc(100vh-73px)] bg-[#F3F8FD] px-4 py-6 text-[#223A5E] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="relative overflow-hidden rounded-3xl bg-[#223A5E] px-5 py-6 text-white shadow-[0_18px_40px_rgba(34,58,94,0.18)] sm:px-8 sm:py-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[28px] border-[#355982] opacity-70" />
          <div className="pointer-events-none absolute -bottom-28 right-40 h-52 w-52 rounded-full bg-[#4D79A8] opacity-20 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-7 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[#D0E1F2]">Education workspace</span>
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold">{tenant.subdomain ? `${tenant.subdomain}.localhost:5173` : "Tenant workspace"}</span>
                 <span title={sourceStatus.reason || "Connected to the workspace API"} className={`rounded-full px-3 py-1 text-xs font-bold ${sourceStatus.source === "live" ? "bg-[#E4F3EC] text-[#26734D]" : "bg-[#FFF4D8] text-[#8B6417]"}`}>
                   {sourceStatus.source === "live" ? "Live API" : "Demo Fallback"}
                 </span>
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{tenant.name}</h1>
              <p className="mt-2 max-w-2xl text-sm text-[#D0E1F2] sm:text-base">{tenant.tagline}</p>
            </div>
            <div className="flex flex-col items-start gap-4 xl:items-end">
               <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold">{role}</span>
              <button type="button" onClick={() => loadWorkspace(activeTenantKey, { refresh: true })} disabled={isRefreshing} title={sourceStatus.reason || "Refresh workspace data"} className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"><RefreshCw size={15} className={isRefreshing ? "animate-spin" : ""} /> Refresh</button>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
           <KpiCard icon={BookOpen} label="Active Batches" value={kpis.activeBatches} detail="Across all live cohorts" />
           <KpiCard icon={Users} label="Total Enrolled Students" value={formatNumber(kpis.totalStudents)} detail="Learners in this workspace" />
           <KpiCard icon={GraduationCap} label="Active Faculty" value={kpis.activeFaculty} detail="Teaching this semester" />
           <KpiCard icon={Activity} label="Avg. Live Attendance" value={kpis.avgAttendance} detail="Across active sessions" />
         </div>

          {(permissionError || readOnly || isLoading || feedback) && (
           <div className={`mt-4 rounded-xl border px-4 py-3 text-sm font-semibold ${feedback?.type === "error" ? "border-[#F2C9C9] bg-[#FFF4F4] text-[#A33B3B]" : feedback?.type === "success" ? "border-[#BEE4CF] bg-[#F1FBF5] text-[#26734D]" : "border-[#D0E1F2] bg-[#EAF3FB] text-[#355982]"}`} role="status">
              {permissionError || (readOnly ? "Read-only access: education records can be viewed but not changed." : isLoading ? "Loading workspace data..." : feedback.message)}
           </div>
         )}

         {role === "Manager" && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#D0E1F2] bg-[#EAF3FB] px-4 py-3 text-sm font-semibold text-[#355982]">
            <SlidersHorizontal size={17} /> Manager View: Schedule &amp; Roster Monitoring
          </div>
        )}

        <section className="mt-6 rounded-2xl border border-[#D0E1F2] bg-white shadow-[0_8px_24px_rgba(34,58,94,0.05)]">
          <div className="flex flex-col gap-4 border-b border-[#D0E1F2] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2"><BookOpen size={19} className="text-[#4D79A8]" /><h2 className="text-lg font-extrabold">Batch management</h2></div>
              <p className="mt-1 text-sm text-[#526B87]">Track enrollment and live learning operations.</p>
            </div>
             {canCreateBatch && <button type="button" onClick={() => setShowNewBatch(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#223A5E] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#355982]"><Plus size={17} /> New Batch</button>}
          </div>
          <div className="flex flex-col gap-3 border-b border-[#D0E1F2] bg-[#FAFCFE] p-4 sm:flex-row sm:items-center">
            <label className="relative min-w-0 flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E9ECC]" /><input value={batchSearch} onChange={(event) => setBatchSearch(event.target.value)} placeholder="Search batch or lead faculty" className="w-full rounded-xl border border-[#D0E1F2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#223A5E] outline-none transition placeholder:text-[#8AA4BF] focus:border-[#4D79A8] focus:ring-2 focus:ring-[#D0E1F2]" /></label>
            <div className="relative sm:w-44"><select value={batchCategory} onChange={(event) => setBatchCategory(event.target.value)} className="w-full appearance-none rounded-xl border border-[#D0E1F2] bg-white px-3 py-2.5 text-sm font-semibold text-[#355982] outline-none focus:border-[#4D79A8]"><option value="All">All categories</option>{categories.slice(1).map((category) => <option key={category} value={category}>{category}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6E9ECC]" /></div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left"><thead className="bg-[#F3F8FD] text-xs uppercase tracking-[0.08em] text-[#526B87]"><tr><th className="px-6 py-3 font-bold">Batch name</th><th className="px-4 py-3 font-bold">Lead faculty</th><th className="px-4 py-3 font-bold">Schedule</th><th className="w-48 px-4 py-3 font-bold">Enrollment</th><th className="px-4 py-3 font-bold">Status</th></tr></thead><tbody className="divide-y divide-[#EAF1F8]">{filteredBatches.map((batch) => { const percentage = Math.round((batch.enrolled / batch.capacity) * 100); return <tr key={batch.id} className="transition hover:bg-[#FAFCFE]"><td className="px-6 py-4"><div className="font-bold text-[#223A5E]">{batch.name}</div><span className="mt-1 inline-block text-xs font-semibold text-[#6E9ECC]">{batch.examCategory}</span></td><td className="px-4 py-4 text-sm font-semibold text-[#526B87]">{batch.leadFaculty}</td><td className="px-4 py-4"><div className="flex items-center gap-2 text-sm text-[#526B87]"><CalendarDays size={15} className="text-[#6E9ECC]" />{batch.schedule}</div></td><td className="px-4 py-4"><div className="flex items-center justify-between text-xs font-bold text-[#526B87]"><span>{formatNumber(batch.enrolled)} / {formatNumber(batch.capacity)}</span><span>{percentage}%</span></div><div className="mt-2"><ProgressBar value={batch.enrolled} max={batch.capacity} tone={percentage >= 95 ? "bg-[#C47770]" : "bg-[#4D79A8]"} /></div></td><td className="px-4 py-4"><StatusPill status={batch.status} /></td></tr>; })}</tbody></table>
            {filteredBatches.length === 0 && <div className="p-10 text-center text-sm text-[#526B87]">No batches match the selected filters.</div>}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#D0E1F2] bg-white shadow-[0_8px_24px_rgba(34,58,94,0.05)]">
          <div className="flex flex-col gap-4 border-b border-[#D0E1F2] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between"><div><div className="flex items-center gap-2"><GraduationCap size={20} className="text-[#4D79A8]" /><h2 className="text-lg font-extrabold">Faculty roster &amp; workload</h2></div><p className="mt-1 text-sm text-[#526B87]">Monitor teaching capacity and availability.</p></div><label className="relative w-full lg:w-64"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E9ECC]" /><input value={facultySearch} onChange={(event) => setFacultySearch(event.target.value)} placeholder="Search faculty or subject" className="w-full rounded-xl border border-[#D0E1F2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#223A5E] outline-none transition placeholder:text-[#8AA4BF] focus:border-[#4D79A8] focus:ring-2 focus:ring-[#D0E1F2]" /></label></div>
          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">{filteredFaculty.map((member) => { const workload = Math.round((member.weeklyHours / member.maxHours) * 100); return <article key={member.id} className="rounded-xl border border-[#D0E1F2] bg-[#FCFEFF] p-4"><div className="flex items-start justify-between gap-2"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D0E1F2] text-sm font-extrabold text-[#355982]">{member.name.split(" ").slice(-2).map((part) => part[0]).join("")}</div>{canUpdateFaculty ? <button type="button" onClick={() => toggleFacultyStatus(member.id)} title="Toggle faculty availability" className="rounded-lg p-1.5 text-[#6E9ECC] transition hover:bg-[#F3F8FD] hover:text-[#223A5E]"><ArrowUpRight size={16} /></button> : null}</div><h3 className="mt-3 text-sm font-extrabold text-[#223A5E]">{member.name}</h3><p className="mt-1 text-xs font-semibold text-[#6E9ECC]">{member.subject}</p><div className="mt-4 flex items-center justify-between"><span className="text-xs font-semibold text-[#526B87]">{member.assignedBatches} batches</span><span className="text-xs font-bold text-[#8B6417]">★ {member.rating}</span></div><div className="mt-4 flex items-center justify-between text-xs font-bold text-[#526B87]"><span>Weekly load</span><span>{member.weeklyHours}h / {member.maxHours}h</span></div><div className="mt-2"><ProgressBar value={member.weeklyHours} max={member.maxHours} tone={workload >= 90 ? "bg-[#C47770]" : "bg-[#6E9ECC]"} /></div><div className="mt-4"><StatusPill status={member.status} /></div></article>; })}</div>
          {filteredFaculty.length === 0 && <div className="p-10 text-center text-sm text-[#526B87]">No faculty match your search.</div>}
        </section>

        <footer className="flex items-center justify-between gap-4 px-1 py-6 text-xs font-semibold text-[#6E9ECC]"><span className="inline-flex items-center gap-1.5"><Sparkles size={14} /> Tenant-isolated operations dashboard</span><span>Last synced just now</span></footer>
      </div>

      {showNewBatch && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172A43]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="new-batch-title"><div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-[#D0E1F2] p-5"><div><h2 id="new-batch-title" className="text-xl font-extrabold text-[#223A5E]">Create new batch</h2><p className="mt-1 text-xs font-semibold text-[#6E9ECC]">Adding to {tenant.name}</p></div><button type="button" onClick={() => setShowNewBatch(false)} className="rounded-lg p-2 text-[#526B87] hover:bg-[#F3F8FD]" aria-label="Close dialog"><X size={19} /></button></div><form onSubmit={addBatch} className="grid gap-4 p-5"><label className="grid gap-1.5 text-sm font-bold text-[#355982]">Batch name<input required value={newBatch.name} onChange={(event) => updateNewBatch("name", event.target.value)} placeholder="e.g. Momentum JEE 2028" className="rounded-xl border border-[#D0E1F2] px-3 py-2.5 font-normal text-[#223A5E] outline-none focus:border-[#4D79A8]" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-bold text-[#355982]">Category<select value={newBatch.examCategory} onChange={(event) => updateNewBatch("examCategory", event.target.value)} className="rounded-xl border border-[#D0E1F2] bg-white px-3 py-2.5 font-normal text-[#223A5E] outline-none focus:border-[#4D79A8]"><option>JEE</option><option>NEET</option><option>Foundation</option><option>UPSC</option><option>GATE</option><option>CAT</option><option>SSC</option><option>Judiciary</option></select></label><label className="grid gap-1.5 text-sm font-bold text-[#355982]">Status<select value={newBatch.status} onChange={(event) => updateNewBatch("status", event.target.value)} className="rounded-xl border border-[#D0E1F2] bg-white px-3 py-2.5 font-normal text-[#223A5E] outline-none focus:border-[#4D79A8]"><option>Upcoming</option><option>Live</option><option>Full</option></select></label></div><label className="grid gap-1.5 text-sm font-bold text-[#355982]">Lead faculty<input required value={newBatch.leadFaculty} onChange={(event) => updateNewBatch("leadFaculty", event.target.value)} placeholder="Faculty name" className="rounded-xl border border-[#D0E1F2] px-3 py-2.5 font-normal text-[#223A5E] outline-none focus:border-[#4D79A8]" /></label><label className="grid gap-1.5 text-sm font-bold text-[#355982]">Schedule<input required value={newBatch.schedule} onChange={(event) => updateNewBatch("schedule", event.target.value)} placeholder="e.g. Mon–Fri · 6:00 PM" className="rounded-xl border border-[#D0E1F2] px-3 py-2.5 font-normal text-[#223A5E] outline-none focus:border-[#4D79A8]" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-bold text-[#355982]">Enrolled<input type="number" min="0" value={newBatch.enrolled} onChange={(event) => updateNewBatch("enrolled", event.target.value)} className="rounded-xl border border-[#D0E1F2] px-3 py-2.5 font-normal text-[#223A5E] outline-none focus:border-[#4D79A8]" /></label><label className="grid gap-1.5 text-sm font-bold text-[#355982]">Capacity<input required type="number" min="1" value={newBatch.capacity} onChange={(event) => updateNewBatch("capacity", event.target.value)} className="rounded-xl border border-[#D0E1F2] px-3 py-2.5 font-normal text-[#223A5E] outline-none focus:border-[#4D79A8]" /></label></div><div className="mt-2 flex justify-end gap-3"><button type="button" onClick={() => setShowNewBatch(false)} className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#526B87] hover:bg-[#F3F8FD]">Cancel</button><button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-xl bg-[#223A5E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#355982] disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? <RefreshCw size={16} className="animate-spin" /> : <Check size={16} />} {isSubmitting ? "Saving..." : "Create batch"}</button></div></form></div></div>}
    </main>
  );
}

export default EducationDashboard;
