import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar.jsx";
import Sidebar from "../../components/Sidebar.jsx";
import api, { getActiveTenant, getStoredUser } from "../../api.js";
import usePermissions, { ITEM_SUBJECT } from './usePermissions';
import ReadOnlyBanner from './ReadOnlyBanner';
export default function FoodDashboard() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const tenant = getActiveTenant() || {};
  const user = getStoredUser() || {};
  const cards = [
    { label: "Workspace items", value: items.length, detail: "Tenant-isolated records" },
    { label: "Live outlets", value: items.filter((item) => String(item.status || "").toLowerCase() === "live").length, detail: "Currently operating" },
    { label: "Orders", value: items.reduce((total, item) => total + Number(item.orderVolume || 0), 0), detail: "Seeded order volume" },
    { label: "Avg. SLA", value: items.length ? `${Math.round(items.reduce((total, item) => total + Number(item.slaMinutes || 0), 0) / items.length)}m` : "0m", detail: "Across workspace records" },
  ];
  const { role: permissionRole, can, loading: permsLoading } = usePermissions();
  const role = permissionRole || user.role || "Viewer";
  const canCreate = can(ITEM_SUBJECT, 'create');
  const canUpdate = can(ITEM_SUBJECT, 'update');
  const isReadOnly = !permsLoading && !canCreate && !canUpdate;
  useEffect(() => {
    api.get("/workspace/items")
      .then((response) => setItems(response.data?.items || response.data?.data || []))
      .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load food workspace items."));
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <Navbar companyName={tenant.name || "Food Workspace"} userName={user.name || user.email || "User"} role={role} subdomain={tenant.subdomain || ""} logoUrl={tenant.theme?.logoUrl || ""} />
      <div className="flex">
        <Sidebar domain="food" role={role} companyName={tenant.name || "Food Workspace"} subdomain={tenant.subdomain || ""} logoUrl={tenant.theme?.logoUrl || ""} />
        <main className="min-w-0 flex-1 p-6 md:p-8">
          <h1 className="text-3xl font-bold text-[var(--color-navy)]">Food Dashboard</h1>
          <p className="mt-2 text-[var(--color-deep-blue)]">Manage food workspace operations.</p>
          {error && <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => <article key={card.label} className="rounded-xl border border-[var(--color-pale-blue)] bg-white p-5 shadow-sm dark:bg-[#172A43]"><p className="text-sm font-semibold text-[var(--color-deep-blue)]">{card.label}</p><p className="mt-3 text-3xl font-extrabold text-[var(--color-navy)] dark:text-white">{Number.isNaN(Number(card.value)) ? 0 : card.value}</p><p className="mt-2 text-xs text-[var(--color-mid-blue)]">{card.detail}</p></article>)}
          </section>
          <section className="mt-8 rounded-xl border border-[var(--color-pale-blue)] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[var(--color-navy)]">Workspace items</h2>
            {items.length === 0 && !error ? <p className="mt-4 text-gray-500">No food workspace items yet.</p> : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => <article key={item.id || item._id} className="rounded-lg border p-4"><h3 className="font-bold">{item.name}</h3><p className="mt-1 text-sm text-gray-600">{item.description || item.category || "Food operations"}</p><span className="mt-3 inline-block rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">{item.status || "Active"}</span></article>)}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
