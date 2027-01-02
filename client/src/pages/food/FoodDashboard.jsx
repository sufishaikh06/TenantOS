import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar.jsx";
import Sidebar from "../../components/Sidebar.jsx";
import api, { getActiveTenant, getStoredUser } from "../../api.js";
import usePermissions, { ITEM_SUBJECT } from "./usePermissions";
import ReadOnlyBanner from "./ReadOnlyBanner";

const EMPTY_FORM = { name: "", category: "", orderVolume: "", slaMinutes: "" };
const INPUT = "rounded-lg border px-3 py-2 text-sm text-gray-900 disabled:bg-gray-100";
const isLive = (status) => ["live", "active"].includes(String(status || "Active").toLowerCase());

export default function FoodDashboard() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const tenant = getActiveTenant() || {};
  const user = getStoredUser() || {};
  const { role: permRole, can, loading: permsLoading } = usePermissions();
  const role = permRole || user.role || "viewer";
  const canCreate = !permsLoading && can(ITEM_SUBJECT, "create");
  const canUpdate = !permsLoading && can(ITEM_SUBJECT, "update");
  const isReadOnly = !permsLoading && !canCreate && !canUpdate;

  const cards = [
    { label: "Workspace items", value: items.length, detail: "Tenant-isolated records" },
    { label: "Live outlets", value: items.filter((item) => isLive(item.status)).length, detail: "Currently operating" },
    { label: "Orders", value: items.reduce((total, item) => total + Number(item.orderVolume || 0), 0), detail: "Total order volume" },
    { label: "Avg. SLA", value: items.length ? `${Math.round(items.reduce((total, item) => total + Number(item.slaMinutes || 0), 0) / items.length)}m` : "0m", detail: "Across workspace records" },
  ];

  useEffect(() => {
    api.get("/workspace/items")
      .then((response) => setItems(response.data?.items || response.data?.data || []))
      .catch((err) => setError(err.response?.data?.message || "Unable to load food workspace items."));
  }, []);

  const handleChange = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!canCreate || !form.name.trim()) return;
    setSaving(true);
    setError("");
    try {
      const response = await api.post("/workspace/items", {
        name: form.name.trim(),
        category: form.category.trim(),
        orderVolume: Number(form.orderVolume || 0),
        slaMinutes: Number(form.slaMinutes || 0),
        status: "Live",
      });
      const created = response.data?.item || response.data?.data;
      setItems((current) => [created, ...current]);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create the item.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item) => {
    const id = item.id || item._id;
    setUpdatingId(id);
    setError("");
    try {
      const response = await api.patch(`/workspace/items/${id}`, {
        status: isLive(item.status) ? "Paused" : "Live",
      });
      const updated = response.data?.item || response.data?.data;
      setItems((current) => current.map((entry) => ((entry.id || entry._id) === id ? updated : entry)));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update the status.");
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <Navbar companyName={tenant.name || "Food Workspace"} userName={user.name || user.email || "User"} role={role} subdomain={tenant.subdomain || ""} logoUrl={tenant.theme?.logoUrl || ""} />
      <div className="flex">
        <Sidebar domain="food" role={role} companyName={tenant.name || "Food Workspace"} subdomain={tenant.subdomain || ""} logoUrl={tenant.theme?.logoUrl || ""} />
        <main className="min-w-0 flex-1 p-6 md:p-8">
          <h1 className="text-3xl font-bold text-[var(--color-navy)]">Food Dashboard</h1>
          <p className="mt-2 text-[var(--color-deep-blue)]">Manage food workspace operations.</p>
          {isReadOnly && <div className="mt-6"><ReadOnlyBanner role={role} /></div>}
          {error && <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => (
              <article key={card.label} className="rounded-xl border border-[var(--color-pale-blue)] bg-white p-5 shadow-sm dark:bg-[#172A43]">
                <p className="text-sm font-semibold text-[var(--color-deep-blue)]">{card.label}</p>
                <p className="mt-3 text-3xl font-extrabold text-[var(--color-navy)] dark:text-white">{card.value}</p>
                <p className="mt-2 text-xs text-[var(--color-mid-blue)]">{card.detail}</p>
              </article>
            ))}
          </section>

          <form onSubmit={handleCreate} className="mt-8 grid gap-3 rounded-xl border border-[var(--color-pale-blue)] bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
            <input className={INPUT} name="name" placeholder="Restaurant / delivery item" value={form.name} onChange={handleChange} disabled={!canCreate} required />
            <input className={INPUT} name="category" placeholder="Category" value={form.category} onChange={handleChange} disabled={!canCreate} />
            <input className={INPUT} name="orderVolume" type="number" min="0" placeholder="Orders" value={form.orderVolume} onChange={handleChange} disabled={!canCreate} />
            <input className={INPUT} name="slaMinutes" type="number" min="0" placeholder="SLA (minutes)" value={form.slaMinutes} onChange={handleChange} disabled={!canCreate} />
            <button type="submit" disabled={!canCreate || saving} className="rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? "Saving..." : "Add item"}
            </button>
          </form>

          <section className="mt-8 rounded-xl border border-[var(--color-pale-blue)] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[var(--color-navy)]">Workspace items</h2>
            {items.length === 0 && !error ? (
              <p className="mt-4 text-gray-500">No food workspace items yet.</p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const id = item.id || item._id;
                  return (
                    <article key={id} className="rounded-lg border p-4">
                      <h3 className="font-bold">{item.name}</h3>
                      <p className="mt-1 text-sm text-gray-600">{item.description || item.category || "Food operations"}</p>
                      <span className="mt-3 inline-block rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">{item.status || "Active"}</span>
                      <button type="button" onClick={() => toggleStatus(item)} disabled={!canUpdate || updatingId === id} className="ml-3 rounded-lg border px-3 py-1 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50">
                        {isLive(item.status) ? "Pause" : "Set live"}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}