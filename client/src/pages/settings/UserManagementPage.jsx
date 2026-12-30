import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, Shield, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../../api.js";
import { usePermissions } from "../../context/PermissionContext.jsx";

export default function UserManagementPage() {
  const { domain = "education" } = useParams();
  const { hasPermission } = usePermissions();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const canManage = hasPermission("users", "manage", "*");

  const load = useCallback(async () => {
    setLoading(true); setMessage("");
    try {
      const [userResponse, roleResponse] = await Promise.all([api.get("/auth/users"), api.get("/rbac/roles")]);
      setUsers(userResponse.data.users || []);
      setRoles(roleResponse.data.roles || []);
    } catch (error) {
      setMessageType(error.response?.status === 403 ? "error" : "info");
      setMessage(error.response?.data?.message || "Unable to load workspace members.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const changeRole = async (user, role) => {
    if (!canManage || !role || role === user.role) return;
    setBusyId(user.id); setMessage("");
    try {
      const response = await api.patch(`/auth/users/${user.id}/role`, { role });
      setUsers(current => current.map(item => item.id === user.id ? { ...item, role: response.data.user.role } : item));
      setMessageType("success");
      setMessage("Role updated. New permissions take effect when this member signs in again.");
    } catch (error) {
      setMessageType("error");
      setMessage(error.response?.status === 403
        ? (error.response?.data?.message || "This role is disabled or you are not allowed to assign it.")
        : (error.response?.data?.message || "Could not update this member's role."));
      await load();
    } finally { setBusyId(""); }
  };

  return (
    <main className="min-h-screen px-4 py-7 sm:px-6 lg:px-8" style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}>
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to={`/dashboard/${domain}`} className="mb-3 inline-flex items-center gap-2 text-sm font-semibold"><ArrowLeft size={16}/> Back to workspace</Link>
            <p className="text-xs font-bold uppercase tracking-[.18em] opacity-65">Workspace administration</p>
            <h1 className="mt-1 text-3xl font-extrabold">User management</h1>
            <p className="mt-2 text-sm opacity-75">View workspace members and assign their roles.</p>
          </div>
          <button onClick={load} className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold"><RefreshCw size={16}/> Refresh</button>
        </header>

        {message && <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${messageType === "success" ? "border-emerald-300 bg-emerald-50 text-emerald-800" : messageType === "error" ? "border-red-300 bg-red-50 text-red-800" : "border-sky-300 bg-sky-50 text-sky-900"}`}>{message}</div>}

        <section className="overflow-hidden rounded-2xl border" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
          <div className="flex items-center gap-3 border-b p-5" style={{ borderColor: "var(--border-soft)" }}><Users/><div><h2 className="font-bold">Tenant members</h2><p className="text-sm opacity-70">{users.length} member{users.length === 1 ? "" : "s"} in this workspace</p></div></div>
          {loading ? <p className="p-6 text-sm opacity-70">Loading members…</p> : users.length === 0 ? <p className="p-6 text-sm opacity-70">No workspace members found.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead style={{ background: "var(--surface-soft)" }}><tr><th className="p-4">Member</th><th className="p-4">Email</th><th className="p-4">Current role</th><th className="p-4">Status</th></tr></thead>
                <tbody>{users.map(user => <tr key={user.id} className="border-t" style={{ borderColor: "var(--border-soft)" }}>
                  <td className="p-4"><div className="font-bold">{user.name || "Workspace member"}</div><div className="mt-1 text-xs opacity-60">ID: {user.id.slice(-7)}</div></td>
                  <td className="p-4">{user.email}</td>
                  <td className="p-4">{canManage ? <select value={user.role} disabled={busyId === user.id} onChange={e => changeRole(user, e.target.value)} className="max-w-[190px] rounded-lg border bg-transparent px-3 py-2"><option value={user.role}>{user.role}</option>{roles.filter(role => role.isActive !== false && role.slug !== user.role).map(role => <option key={role.slug} value={role.slug}>{role.name}</option>)}</select> : <span className="inline-flex items-center gap-2"><Shield size={14}/>{user.role}</span>}</td>
                  <td className="p-4"><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">{user.status || "active"}</span></td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
        <p className="text-xs opacity-65">Role changes are stored for this tenant member and take effect on their next login. Disabled roles are not offered for assignment; the API also rejects them with HTTP 403.</p>
      </div>
    </main>
  );
}
