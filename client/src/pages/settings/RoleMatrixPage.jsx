import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, RefreshCw, Save, ShieldCheck, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../../api.js";
import { usePermissions } from "../../context/PermissionContext.jsx";

const emptyDraft = { name: "", description: "", permissions: [] };
const keyOf = (subject, action) => `${subject}:${action}`;
const hasRule = (rules, subject, action) => rules.some((rule) =>
  (rule.subject === "*" || rule.subject === subject) &&
  (rule.action === "*" || rule.action === "manage" || rule.action === action)
);

export default function RoleMatrixPage() {
  const { domain = "education" } = useParams();
  const { hasPermission } = usePermissions();
  const [catalog, setCatalog] = useState({ subjects: [], actions: [], defaultRoles: [] });
  const [roles, setRoles] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const canManage = hasPermission("roles", "manage", "*");
  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const [catalogRes, rolesRes] = await Promise.all([
        api.get("/rbac/catalog"),
        api.get("/rbac/roles"),
      ]);
      setCatalog(catalogRes.data.catalog || { subjects: [], actions: [], defaultRoles: [] });
      setRoles(rolesRes.data.roles || []);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to load the role matrix.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const beginCreate = () => { setEditing(null); setDraft({ ...emptyDraft, permissions: [] }); setEditorOpen(true); setMessage(""); };
  const beginEdit = (role) => {
    setEditing(role);
    setDraft({ name: role.name, description: role.description || "", permissions: (role.permissions || []).map((p) => ({ subject: p.subject, action: p.action, resource: p.resource || "*" })) });
    setMessage("");
  };
  const toggleRule = (subject, action, checked) => {
    setDraft((current) => {
      const next = current.permissions.filter((p) => !(p.subject === subject && p.action === action && (p.resource || "*") === "*"));
      if (checked) next.push({ subject, action, resource: "*" });
      return { ...current, permissions: next };
    });
  };

  const save = async (event) => {
    event.preventDefault();
    if (!canManage) return setMessage("You do not have permission to manage roles.");
    if (!draft.name.trim()) return setMessage("Enter a role name.");
    setSaving(true);
    try {
      if (editing?._id) {
        await api.patch(`/rbac/roles/${editing._id}`, draft);
        setMessage("Role updated successfully.");
      } else {
        await api.post("/rbac/roles", draft);
        setMessage("Role created successfully.");
      }
      setDraft(emptyDraft); setEditing(null); setEditorOpen(false); await load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not save this role.");
    } finally { setSaving(false); }
  };

  const toggleRole = async (role) => {
    if (!role._id) return setMessage("Default roles are managed by the system and cannot be toggled here.");
    try {
      await api.patch(`/rbac/roles/${role._id}`, { isActive: role.isActive === false });
      await load();
    } catch (error) { setMessage(error.response?.data?.message || "Could not change role status."); }
  };

  const deleteRole = async (role) => {
    if (!role._id || !window.confirm(`Delete the ${role.name} role?`)) return;
    try { await api.delete(`/rbac/roles/${role._id}`); setMessage("Role deleted."); await load(); }
    catch (error) { setMessage(error.response?.data?.message || "Could not delete this role."); }
  };

  const allRoles = useMemo(() => roles.length ? roles : catalog.defaultRoles, [roles, catalog.defaultRoles]);

  return (
    <main className="min-h-screen px-4 py-7 sm:px-6 lg:px-8" style={{ background: "var(--bg-canvas)", color: "var(--text-primary)" }}>
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to={`/dashboard/${domain}`} className="mb-3 inline-flex items-center gap-2 text-sm font-semibold"><ArrowLeft size={16}/> Back to workspace</Link>
            <p className="text-xs font-bold uppercase tracking-[.18em] opacity-65">Workspace administration</p>
            <h1 className="mt-1 text-3xl font-extrabold">Role matrix</h1>
            <p className="mt-2 text-sm opacity-75">Define what each workspace role can view and manage.</p>
          </div>
          <button onClick={load} className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold"><RefreshCw size={16}/> Refresh</button>
        </header>

        {message && <div role="status" className="rounded-xl border border-sky-300 bg-sky-50 px-4 py-3 text-sm text-sky-900">{message}</div>}

        <section className="overflow-hidden rounded-2xl border" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
          <div className="border-b p-5" style={{ borderColor: "var(--border-soft)" }}>
            <h2 className="font-bold">Default role permission matrix</h2>
            <p className="mt-1 text-sm opacity-70">Read-only permissions supplied by the RBAC catalog.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead style={{ background: "var(--surface-soft)" }}>
                <tr><th className="p-3 text-left">Subject</th><th className="p-3 text-left">Action</th>{catalog.defaultRoles.map(role => <th key={role.slug} className="p-3 text-center">{role.name}</th>)}</tr>
              </thead>
              <tbody>
                {catalog.subjects.flatMap(subject => catalog.actions.map(action => (
                  <tr key={keyOf(subject, action)} className="border-t" style={{ borderColor: "var(--border-soft)" }}>
                    <td className="p-3 font-semibold capitalize">{subject}</td>
                    <td className="p-3 capitalize">{action}</td>
                    {catalog.defaultRoles.map(role => {
                      const granted = hasRule(role.permissions || [], subject, action);
                      return <td key={role.slug} className="p-3 text-center"><span aria-label={granted ? "Allowed" : "Not allowed"} className={granted ? "font-extrabold text-emerald-600" : "opacity-30"}>{granted ? "✓" : "—"}</span></td>;
                    })}
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5" style={{ borderColor: "var(--border-soft)" }}>
            <div className="flex items-center gap-3"><ShieldCheck/><div><h2 className="font-bold">Workspace roles</h2><p className="text-sm opacity-70">System defaults and custom tenant roles.</p></div></div>
            {canManage && <button onClick={beginCreate} className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white" style={{ background: "var(--brand-primary, #223A5E)" }}><Plus size={16}/> Create role</button>}
          </div>
          {loading ? <p className="p-6 text-sm opacity-70">Loading roles…</p> : (
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {allRoles.map((role) => (
                <article key={role._id || role.slug} className="rounded-xl border p-4" style={{ borderColor: "var(--border-soft)", background: "var(--surface-page)" }}>
                  <div className="flex items-start justify-between gap-3">
                    <div><h3 className="font-bold">{role.name}</h3><p className="mt-1 text-xs opacity-65">{role.description || "No description"}</p></div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${role.isActive === false ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>{role.isActive === false ? "Disabled" : "Active"}</span>
                  </div>
                  <p className="mt-3 text-xs opacity-70">{(role.permissions || []).length} permission rules · {role.isSystem ? "System role" : "Custom role"}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {canManage && !role.isSystem && <button onClick={() => beginEdit(role)} className="rounded-lg border px-3 py-2 text-xs font-semibold">Edit</button>}
                    {canManage && role._id && <button onClick={() => toggleRole(role)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold">{role.isActive === false ? <ToggleLeft size={14}/> : <ToggleRight size={14}/>} {role.isActive === false ? "Enable" : "Disable"}</button>}
                    {canManage && role._id && !role.isSystem && <button onClick={() => deleteRole(role)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"><Trash2 size={14}/> Delete</button>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {(canManage && editorOpen) && (
          <form onSubmit={save} className="rounded-2xl border p-5 sm:p-6" style={{ background: "var(--surface-card)", borderColor: "var(--border-soft)" }}>
            <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-xl font-extrabold">{editing ? `Edit ${editing.name}` : "Create custom role"}</h2><button type="button" onClick={() => { setDraft(emptyDraft); setEditing(null); setEditorOpen(false); }} className="text-sm font-semibold opacity-70">Cancel</button></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">Role name<input value={draft.name} onChange={e => setDraft(v => ({ ...v, name: e.target.value }))} className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2.5" required/></label>
              <label className="text-sm font-semibold">Description<input value={draft.description} onChange={e => setDraft(v => ({ ...v, description: e.target.value }))} className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2.5"/></label>
            </div>
            <h3 className="mt-6 font-bold">Permissions</h3>
            <div className="mt-3 overflow-x-auto rounded-xl border" style={{ borderColor: "var(--border-soft)" }}>
              <table className="w-full min-w-[680px] text-sm">
                <thead style={{ background: "var(--surface-soft)" }}><tr><th className="p-3 text-left">Subject</th>{catalog.actions.map(a => <th key={a} className="p-3 text-center capitalize">{a}</th>)}</tr></thead>
                <tbody>{catalog.subjects.map(subject => <tr key={subject} className="border-t" style={{ borderColor: "var(--border-soft)" }}><th className="p-3 text-left capitalize">{subject}</th>{catalog.actions.map(action => <td key={action} className="p-3 text-center"><input aria-label={`${subject} ${action}`} type="checkbox" checked={hasRule(draft.permissions, subject, action)} onChange={e => toggleRule(subject, action, e.target.checked)}/></td>)}</tr>)}</tbody>
              </table>
            </div>
            <button disabled={saving} className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-3 font-bold text-white disabled:opacity-60" style={{ background: "var(--brand-primary, #223A5E)" }}><Save size={17}/>{saving ? "Saving…" : editing ? "Save changes" : "Create role"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
