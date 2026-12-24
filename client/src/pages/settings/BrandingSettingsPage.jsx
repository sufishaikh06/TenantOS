import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Image as ImageIcon, LoaderCircle, Palette, Save, UploadCloud } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getStoredTenantSubdomain, getTenantSubdomain } from "../../api.js";
import { useTheme } from "../../context/ThemeContext.jsx";

const DEFAULT_PRIMARY = "#223A5E";
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function normalizeHex(value) {
  const input = String(value || "").trim();
  if (!HEX_COLOR.test(input)) return null;
  if (input.length === 4) {
    return `#${input.slice(1).split("").map((part) => part + part).join("")}`.toUpperCase();
  }
  return input.toUpperCase();
}

export default function BrandingSettingsPage() {
  const { domain = "" } = useParams();
  const navigate = useNavigate();
  const { refreshTenantTheme } = useTheme();
  const tenantSubdomain = getTenantSubdomain() || getStoredTenantSubdomain();

  const [logoUrl, setLogoUrl] = useState("");
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_PRIMARY);
  const [brandName, setBrandName] = useState("Your workspace");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const normalizedColor = useMemo(() => normalizeHex(primaryColor), [primaryColor]);
  const validLogoUrl = useMemo(() => {
    const value = logoUrl.trim();
    if (!value) return true;
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, [logoUrl]);

  useEffect(() => {
    let active = true;

    async function loadBranding() {
      if (!tenantSubdomain) {
        setMessage({
          type: "error",
          text: "Tenant workspace was not found in this browser session. Log out and sign in again so the tenant workspace can be loaded.",
        });
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.get("/tenant/public-config", {
          headers: { "X-Tenant-Subdomain": tenantSubdomain },
        });
        if (!active) return;

        const tenant = response.data?.tenant || {};
        setBrandName(tenant.theme?.brandName || tenant.name || "Your workspace");
        setLogoUrl(tenant.theme?.logoUrl || "");
        setPrimaryColor(normalizeHex(tenant.theme?.primaryColor) || DEFAULT_PRIMARY);
      } catch (error) {
        if (!active) return;
        setMessage({
          type: "error",
          text: error.response?.data?.message || "Could not load the current workspace branding.",
        });
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadBranding();
    return () => { active = false; };
  }, [tenantSubdomain]);

  async function handleSave(event) {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    if (!tenantSubdomain) {
      setMessage({ type: "error", text: "Tenant subdomain is missing. Please log in again." });
      return;
    }
    if (!normalizedColor) {
      setMessage({ type: "error", text: "Enter a valid HEX color, for example #223A5E." });
      return;
    }
    if (!validLogoUrl) {
      setMessage({ type: "error", text: "Enter a valid HTTP/HTTPS logo URL or a local path beginning with /." });
      return;
    }

    setIsSaving(true);
    try {
      const response = await api.patch(
        "/tenant/branding",
        {
          logoUrl: logoUrl.trim(),
          theme: { primaryColor: normalizedColor },
        },
        { headers: { "X-Tenant-Subdomain": tenantSubdomain } },
      );

      const updatedTenant = response.data?.tenant;
      if (updatedTenant?.theme) {
        setBrandName(updatedTenant.theme.brandName || updatedTenant.name || brandName);
        setLogoUrl(updatedTenant.theme.logoUrl || "");
        setPrimaryColor(normalizeHex(updatedTenant.theme.primaryColor) || normalizedColor);
      }

      // Re-fetch the persisted tenant config so ThemeContext and CSS variables
      // immediately reflect the saved logo and primary color throughout the app.
      const themeRefreshed = await refreshTenantTheme();
      setMessage({
        type: themeRefreshed ? "success" : "error",
        text: themeRefreshed
          ? "Branding saved successfully. Your workspace theme has been refreshed."
          : "Branding was saved, but the theme could not be refreshed. Please reload the page.",
      });
    } catch (error) {
      const status = error.response?.status;
      const serverMessage = error.response?.data?.message;
      setMessage({
        type: "error",
        text: status === 401
          ? "Your login session is missing or expired. Please log in again."
          : status === 403
            ? (serverMessage || "Only a tenant administrator can update branding.")
            : (serverMessage || "Unable to save branding settings. Please try again."),
      });
    } finally {
      setIsSaving(false);
    }
  }

  const previewColor = normalizedColor || DEFAULT_PRIMARY;

  return (
    <main className="branding-settings-page min-h-screen bg-[#F3F8FD] px-3 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-9">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:mb-7 sm:flex-row sm:items-center">
          <div>
            <Link
              to={domain ? `/dashboard/${domain}` : "/select-domain"}
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#4D79A8] transition hover:text-[#223A5E]"
            >
              <ArrowLeft size={16} /> Back to workspace
            </Link>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6E9ECC]">Workspace administration</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#223A5E] sm:text-3xl">Branding settings</h1>
            <p className="mt-2 text-sm text-[#526B87]">Customize your workspace logo and primary brand color.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#D0E1F2] bg-white px-4 py-2 text-sm font-semibold text-[#355982]">
            <Palette size={17} /> Tenant branding
          </div>
        </div>

        {message.text && (
          <div
            role="status"
            className={`mb-5 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" && <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)]">
          <form onSubmit={handleSave} className="min-w-0 space-y-5 rounded-2xl border border-[#D0E1F2] bg-white p-4 shadow-[0_12px_36px_rgba(34,58,94,0.06)] sm:space-y-6 sm:p-6 lg:p-7">
            <section>
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-[#EAF3FC] p-3 text-[#355982]"><ImageIcon size={21} /></div>
                <div>
                  <h2 className="font-bold text-[#223A5E]">Company logo</h2>
                  <p className="text-xs text-[#6B7F95]">Paste a publicly accessible image URL.</p>
                </div>
              </div>

              <label htmlFor="branding-logo-url" className="mb-2 block text-sm font-semibold text-[#355982]">Logo URL</label>
              <input
                id="branding-logo-url"
                type="url"
                value={logoUrl}
                onChange={(event) => { setLogoUrl(event.target.value); setLogoFailed(false); }}
                placeholder="https://your-domain.com/logo.png"
                className="w-full rounded-xl border border-[#C8D8E8] bg-white px-4 py-3 text-sm text-[#223A5E] outline-none transition placeholder:text-[#9AABBD] focus:border-[#6E9ECC] focus:ring-4 focus:ring-[#DCEBFA]"
              />
              <p className="mt-2 text-xs text-[#71859B]">Use an HTTPS image URL or a local public asset path such as /tenantos-logo.png.</p>

              <div className="mt-4 flex min-h-32 items-center justify-center rounded-xl border border-dashed border-[#B9CEE3] bg-[#F8FBFE] p-4">
                {logoUrl.trim() && validLogoUrl && !logoFailed ? (
                  <img
                    src={logoUrl.trim()}
                    alt="Company logo preview"
                    onError={() => setLogoFailed(true)}
                    onLoad={() => setLogoFailed(false)}
                    className="max-h-24 max-w-full object-contain"
                  />
                ) : (
                  <div className="text-center">
                    <UploadCloud className="mx-auto mb-2 text-[#7EA6CC]" size={26} />
                    <p className="text-sm font-semibold text-[#526B87]">
                      {logoFailed ? "Logo could not be loaded" : logoUrl.trim() ? "Enter a valid logo URL" : "Your logo preview will appear here"}
                    </p>
                    <p className="mt-1 text-xs text-[#8A9CAF]">PNG, JPG, SVG or WebP</p>
                  </div>
                )}
              </div>
            </section>

            <div className="border-t border-[#E4EDF6]" />

            <section>
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-[#EAF3FC] p-3 text-[#355982]"><Palette size={21} /></div>
                <div>
                  <h2 className="font-bold text-[#223A5E]">Primary brand color</h2>
                  <p className="text-xs text-[#6B7F95]">Choose a color or enter its HEX value.</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-[88px_minmax(0,1fr)]">
                <label className="flex cursor-pointer flex-col items-center gap-2 text-xs font-semibold text-[#526B87]">
                  Color picker
                  <input
                    aria-label="Choose primary brand color"
                    type="color"
                    value={previewColor.length === 7 ? previewColor : DEFAULT_PRIMARY}
                    onChange={(event) => setPrimaryColor(event.target.value.toUpperCase())}
                    className="h-12 w-16 cursor-pointer rounded-lg border border-[#C8D8E8] bg-white p-1"
                  />
                </label>
                <div>
                  <label htmlFor="branding-primary-color" className="mb-2 block text-sm font-semibold text-[#355982]">HEX color</label>
                  <input
                    id="branding-primary-color"
                    type="text"
                    value={primaryColor}
                    onChange={(event) => setPrimaryColor(event.target.value.toUpperCase())}
                    placeholder="#223A5E"
                    maxLength={7}
                    aria-invalid={!normalizedColor}
                    className={`w-full rounded-xl border px-4 py-3 text-sm uppercase text-[#223A5E] outline-none transition focus:ring-4 focus:ring-[#DCEBFA] ${
                      normalizedColor ? "border-[#C8D8E8] focus:border-[#6E9ECC]" : "border-red-300 focus:border-red-400"
                    }`}
                  />
                  <p className={`mt-2 text-xs ${normalizedColor ? "text-[#71859B]" : "text-red-600"}`}>
                    {normalizedColor ? "Valid HEX color." : "Use a 3- or 6-digit HEX value, e.g. #223A5E."}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#DCE7F1] bg-[#F8FBFE] p-3">
                <span className="h-12 w-12 shrink-0 rounded-lg border border-black/5 shadow-inner" style={{ backgroundColor: previewColor }} />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#223A5E]">Selected color</p>
                  <p className="font-mono text-xs text-[#71859B]">{normalizedColor || "Invalid color"}</p>
                </div>
              </div>
            </section>

            <button
              type="submit"
              disabled={isLoading || isSaving || !normalizedColor || !validLogoUrl}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#223A5E] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#355982] focus:outline-none focus:ring-4 focus:ring-[#DCEBFA] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {isSaving ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />}
              {isSaving ? "Saving branding..." : "Save branding"}
            </button>
          </form>

          <aside className="h-fit min-w-0 rounded-2xl border border-[#D0E1F2] bg-white p-4 shadow-[0_12px_36px_rgba(34,58,94,0.06)] sm:p-6 lg:p-7">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6E9ECC]">Live preview</p>
              <h2 className="mt-1 text-xl font-extrabold text-[#223A5E]">Your workspace identity</h2>
              <p className="mt-1 text-sm text-[#71859B]">Preview updates as you edit the fields.</p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#DCE7F1]">
              <div className="flex items-center gap-3 border-b border-[#E5EDF5] bg-[#F8FBFE] p-4">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-[#D7E4F0] bg-white">
                  {logoUrl.trim() && validLogoUrl && !logoFailed
                    ? <img src={logoUrl.trim()} alt="Live workspace logo" onError={() => setLogoFailed(true)} className="h-full w-full object-contain p-1" />
                    : <ImageIcon size={22} className="text-[#7EA6CC]" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#223A5E]">{brandName}</p>
                  <p className="text-xs text-[#7B8EA3]">{tenantSubdomain || "Tenant workspace"}</p>
                </div>
              </div>
              <div className="space-y-4 p-4">
                <div>
                  <p className="text-xs font-semibold text-[#71859B]">Primary action</p>
                  <button type="button" style={{ backgroundColor: previewColor }} className="mt-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white shadow-sm">
                    Save changes
                  </button>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#71859B]">Color swatch</p>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="h-9 w-9 rounded-lg border border-black/5" style={{ backgroundColor: previewColor }} />
                    <span className="font-mono text-sm font-semibold text-[#355982]">{normalizedColor || "Invalid HEX"}</span>
                  </div>
                </div>
                <div className="rounded-xl p-4" style={{ backgroundColor: previewColor }}>
                  <p className="text-xs font-semibold text-white/75">BRANDED WORKSPACE</p>
                  <p className="mt-1 text-lg font-extrabold text-white">{brandName}</p>
                  <p className="mt-1 text-xs text-white/85">Your brand color is previewed here.</p>
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-[#8294A8]">
              Saving updates this tenant's logo URL and primary color in the TenantOS master database.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
