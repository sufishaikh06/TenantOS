import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Palette, Save, UploadCloud, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext.jsx";

const DEFAULT_PRIMARY = "#223A5E";
const HEX = /^#[0-9a-f]{6}$/i;

export default function BrandingSettingsPage() {
  const navigate = useNavigate();
  const { branding, tenant, applySessionBranding, clearSessionBranding } = useTheme();
  const [name, setName] = useState(tenant?.name || "");
  const [primaryColor, setPrimaryColor] = useState(branding.primaryColor || DEFAULT_PRIMARY);
  const [logoUrl, setLogoUrl] = useState(branding.logoUrl || "");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => { setName(tenant?.name || ""); setPrimaryColor(branding.primaryColor || DEFAULT_PRIMARY); setLogoUrl(branding.logoUrl || ""); }, [branding, tenant]);
  const validColor = useMemo(() => HEX.test(primaryColor), [primaryColor]);
  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type === "image/svg+xml" || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) return setMessage({ type: "error", text: "Choose a PNG, JPG, or WebP logo. SVG is not supported." });
    if (file.size > 256 * 1024) return setMessage({ type: "error", text: "Logo must be 256 KB or smaller." });
    const reader = new FileReader(); reader.onload = () => setLogoUrl(String(reader.result)); reader.readAsDataURL(file);
  }
  async function save(event) { event.preventDefault(); if (!validColor) return setMessage({ type: "error", text: "Enter a valid HEX color." }); setBusy(true); try { await applySessionBranding({ name: name.trim(), brandName: name.trim(), primaryColor, logoUrl }); setMessage({ type: "success", text: "Branding saved persistently for this workspace." }); } catch (error) { setMessage({ type: "error", text: error.response?.data?.message || error.message }); } finally { setBusy(false); } }
  async function restore() { setBusy(true); try { await clearSessionBranding(); setMessage({ type: "success", text: "Original branding restored." }); } catch (error) { setMessage({ type: "error", text: error.response?.data?.message || error.message }); } finally { setBusy(false); } }
  return <main className="branding-settings-page min-h-screen p-5 sm:p-8"><div className="mx-auto max-w-4xl"><button type="button" onClick={() => navigate(`/dashboard/${String(tenant?.domain || "education").toLowerCase()}`)} className="mb-6 inline-flex items-center gap-2 font-semibold"><ArrowLeft size={16} /> Back to workspace</button><h1 className="text-3xl font-extrabold">Branding settings</h1><p className="mt-2 opacity-75">Branding is saved persistently for this workspace.</p>{message.text && <div className={`mt-5 flex items-center gap-2 rounded-xl border p-3 ${message.type === "success" ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-red-300 bg-red-50 text-red-700"}`}><CheckCircle2 size={17} />{message.text}</div>}<form onSubmit={save} className="mt-6 grid gap-6 rounded-2xl border bg-white p-6 shadow-lg"><label className="grid gap-2 font-semibold">Workspace name<input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} className="rounded-xl border px-4 py-3 font-normal" /></label><label className="grid gap-2 font-semibold">Logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} className="rounded-xl border p-3 font-normal" />{logoUrl && <div className="flex items-center gap-3"><img src={logoUrl} alt="Workspace logo preview" className="h-16 w-16 object-contain" /><button type="button" onClick={() => setLogoUrl("")}><X size={17} /></button></div>} {!logoUrl && <span className="text-sm opacity-70"><UploadCloud size={17} className="mr-1 inline" />No custom logo selected</span>}</label><label className="grid gap-2 font-semibold">Primary brand color<div className="flex gap-3"><input type="color" value={validColor ? primaryColor : DEFAULT_PRIMARY} onChange={(e) => setPrimaryColor(e.target.value)} className="h-12 w-16" /><input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="flex-1 rounded-xl border px-4 py-3 font-normal" /></div></label><div className="flex flex-wrap gap-3"><button type="submit" disabled={busy || !validColor} className="inline-flex items-center gap-2 rounded-xl px-5 py-3 font-bold text-white" style={{ background: validColor ? primaryColor : DEFAULT_PRIMARY }}><Save size={17} /> Save workspace branding</button><button type="button" disabled={busy} onClick={restore} className="rounded-xl border px-5 py-3 font-semibold">Restore original</button></div><aside className="rounded-xl border p-5"><p className="text-xs font-bold uppercase opacity-60">Live preview</p><div className="mt-4 flex items-center gap-3"><span className="h-12 w-12 rounded-xl" style={{ background: validColor ? primaryColor : DEFAULT_PRIMARY }} /><strong>{name || "Your workspace"}</strong></div><button type="button" disabled className="mt-5 rounded-xl border px-4 py-2 opacity-60">Sample button</button></aside></form></div></main>;
}
