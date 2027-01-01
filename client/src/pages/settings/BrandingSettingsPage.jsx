import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Image as ImageIcon,
  LoaderCircle,
  Palette,
  Save,
  UploadCloud,
  X,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api, {
  getStoredTenantSubdomain,
  getTenantSubdomain,
} from "../../api.js";
import { useTheme } from "../../context/ThemeContext.jsx";

const DEFAULT_PRIMARY = "#223A5E";
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function normalizeHex(value) {
  const input = String(value || "").trim();

  if (!HEX_COLOR.test(input)) return null;

  if (input.length === 4) {
    return `#${input
      .slice(1)
      .split("")
      .map((part) => part + part)
      .join("")}`.toUpperCase();
  }

  return input.toUpperCase();
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file."));
      return;
    }

    if (file.size > 1024 * 1024) {
      reject(new Error("Please choose a logo smaller than 1 MB."));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error("Could not read the selected logo."));

    reader.readAsDataURL(file);
  });
}

export default function BrandingSettingsPage() {
  const { domain = "" } = useParams();

  const {
    branding,
    applySessionBranding,
    clearSessionBranding,
  } = useTheme();

  const tenantSubdomain =
    getTenantSubdomain() ||
    getStoredTenantSubdomain() ||
    import.meta.env.VITE_TENANT_SUBDOMAIN?.trim() ||
    "";

  const [logoUrl, setLogoUrl] = useState(branding.logoUrl || "");

  const [primaryColor, setPrimaryColor] = useState(
    normalizeHex(branding.primaryColor) || DEFAULT_PRIMARY
  );

  const [brandName, setBrandName] = useState(
    branding.brandName || "Your workspace"
  );

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const normalizedColor = useMemo(
    () => normalizeHex(primaryColor),
    [primaryColor]
  );

  const validLogoUrl = useMemo(() => {
    const value = logoUrl.trim();

    if (!value) return true;

    if (value.startsWith("/") && !value.startsWith("//")) {
      return true;
    }

    if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(value)) {
      return value.length <= 1500000;
    }

    try {
      const parsed = new URL(value);

      return (
        parsed.protocol === "https:" ||
        parsed.protocol === "http:"
      );
    } catch {
      return false;
    }
  }, [logoUrl]);

  // Load the saved branding for the active tenant.
  useEffect(() => {
    let active = true;

    async function loadBranding() {
      if (!tenantSubdomain) {
        setMessage({
          type: "error",
          text: "Tenant workspace was not found. Please log in again.",
        });

        setIsLoading(false);
        return;
      }

      try {
        const response = await api.get("/tenant/public-config", {
          headers: {
            "X-Tenant-Subdomain": tenantSubdomain,
          },
        });

        if (!active) return;

        const tenant = response.data?.tenant || {};
        const theme = tenant.theme || {};

        const savedBranding = {
          primaryColor:
            normalizeHex(theme.primaryColor) || DEFAULT_PRIMARY,
          logoUrl: theme.logoUrl || "",
          brandName: theme.brandName || tenant.name || "",
        };

        setBrandName(savedBranding.brandName || "Your workspace");
        setLogoUrl(savedBranding.logoUrl);
        setPrimaryColor(savedBranding.primaryColor);
        setLogoFailed(false);

        // Synchronize the saved branding cache.
        const key = `tenantos-branding:${tenantSubdomain.toLowerCase()}`;

        window.localStorage.setItem(
          key,
          JSON.stringify(savedBranding)
        );

        window.sessionStorage.setItem(
          "tenantos-session-branding",
          JSON.stringify(savedBranding)
        );

        window.dispatchEvent(new Event("tenantos:auth-updated"));
      } catch (error) {
        if (!active) return;

        setMessage({
          type: "error",
          text:
            error.response?.data?.message ||
            "Could not load the current workspace branding.",
        });
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadBranding();

    return () => {
      active = false;
    };
  }, [tenantSubdomain]);

  async function handleFile(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const dataUrl = await readFile(file);

      setLogoUrl(dataUrl);
      setLogoFailed(false);

      setMessage({
        type: "success",
        text: "Logo ready to save.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message,
      });
    }

    event.target.value = "";
  }

  async function handleSave(event) {
    event.preventDefault();

    setMessage({
      type: "",
      text: "",
    });

    if (!normalizedColor) {
      setMessage({
        type: "error",
        text: "Enter a valid HEX color, for example #223A5E.",
      });

      return;
    }

    if (!validLogoUrl) {
      setMessage({
        type: "error",
        text: "Enter a valid logo URL or upload a supported image.",
      });

      return;
    }

    if (brandName.trim().length > 120) {
      setMessage({
        type: "error",
        text: "Workspace name must not exceed 120 characters.",
      });

      return;
    }

    setIsSaving(true);

    try {
      await applySessionBranding({
        primaryColor: normalizedColor,
        logoUrl: logoUrl.trim(),
        brandName: brandName.trim(),
      });

      setMessage({
        type: "success",
        text: "Branding settings saved successfully.",
      });
    } catch (error) {
      const status = error.response?.status;
      const serverMessage = error.response?.data?.message;

      setMessage({
        type: "error",
        text:
          status === 401
            ? "Your login session is missing or expired. Please log in again."
            : status === 403
              ? serverMessage ||
                "Only a tenant administrator can update branding."
              : serverMessage ||
                error.message ||
                "Unable to save branding.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleReset() {
    setIsSaving(true);

    try {
      await clearSessionBranding();

      setPrimaryColor(DEFAULT_PRIMARY);
      setLogoUrl("");
      setBrandName("Your workspace");
      setLogoFailed(false);

      setMessage({
        type: "success",
        text: "Original TenantOS branding restored.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          error.message ||
          "Could not reset branding.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  const previewColor = normalizedColor || DEFAULT_PRIMARY;

  return (
    <main className="branding-settings-page min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to={domain ? `/dashboard/${domain}` : "/select-domain"}
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold"
            >
              <ArrowLeft size={16} />
              Back to workspace
            </Link>

            <p className="text-xs font-bold uppercase tracking-widest opacity-70">
              Workspace administration
            </p>

            <h1 className="mt-1 text-3xl font-extrabold">
              Branding settings
            </h1>

            <p className="mt-2 text-sm opacity-75">
              Customize your workspace logo and primary brand color.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold">
            <Palette size={17} />
            Workspace branding
          </div>
        </div>

        {message.text && (
          <div
            role="status"
            className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-red-300 bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" && (
              <CheckCircle2 size={18} />
            )}

            {message.text}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,.85fr)]">
          <form
            onSubmit={handleSave}
            className="branding-panel min-w-0 space-y-6 rounded-2xl border p-5 shadow-lg sm:p-7"
          >
            <section>
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl p-3">
                  <ImageIcon size={22} />
                </div>

                <div>
                  <h2 className="font-bold">Company logo</h2>

                  <p className="text-sm opacity-70">
                    Upload a logo or use a public image URL.
                  </p>
                </div>
              </div>

              <label
                htmlFor="branding-logo-file"
                className="mb-2 block text-sm font-semibold"
              >
                Upload logo (PNG, JPG, SVG or WebP)
              </label>

              <input
                id="branding-logo-file"
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={handleFile}
                className="block w-full rounded-xl border p-3 text-sm"
              />

              <label
                htmlFor="branding-logo-url"
                className="mb-2 mt-4 block text-sm font-semibold"
              >
                Or use a public logo URL
              </label>

              <input
                id="branding-logo-url"
                type="url"
                value={logoUrl.startsWith("data:") ? "" : logoUrl}
                onChange={(event) => {
                  setLogoUrl(event.target.value);
                  setLogoFailed(false);
                }}
                placeholder="https://your-domain.com/logo.png"
                className="w-full rounded-xl border px-4 py-3 text-sm"
              />

              <div className="mt-4 flex min-h-32 items-center justify-center rounded-xl border border-dashed p-4">
                {logoUrl && validLogoUrl && !logoFailed ? (
                  <div className="flex flex-col items-center gap-2">
                    <img
                      src={logoUrl}
                      alt="Company logo preview"
                      onError={() => setLogoFailed(true)}
                      className="max-h-24 max-w-full object-contain"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl("");
                        setLogoFailed(false);
                      }}
                      className="inline-flex items-center gap-1 text-sm font-semibold"
                    >
                      <X size={14} />
                      Remove logo
                    </button>
                  </div>
                ) : (
                  <div className="text-center opacity-70">
                    <UploadCloud className="mx-auto mb-2" size={26} />

                    <p className="text-sm font-semibold">
                      {logoFailed
                        ? "Logo could not be loaded"
                        : "Your logo preview will appear here"}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <div className="border-t opacity-30" />

            <section>
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl p-3">
                  <Palette size={22} />
                </div>

                <div>
                  <h2 className="font-bold">Brand identity</h2>

                  <p className="text-sm opacity-70">
                    Customize your workspace name and primary color.
                  </p>
                </div>
              </div>

              <label
                htmlFor="brand-name"
                className="mb-2 block text-sm font-semibold"
              >
                Workspace name
              </label>

              <input
                id="brand-name"
                value={brandName}
                maxLength={120}
                onChange={(event) => setBrandName(event.target.value)}
                className="mb-4 w-full rounded-xl border px-4 py-3 text-sm"
              />

              <div className="grid grid-cols-[90px_minmax(0,1fr)] items-end gap-4">
                <label className="text-sm font-semibold">
                  Color picker

                  <input
                    type="color"
                    value={previewColor}
                    onChange={(event) =>
                      setPrimaryColor(event.target.value)
                    }
                    className="mt-2 h-12 w-full cursor-pointer rounded-lg border p-1"
                  />
                </label>

                <label
                  htmlFor="primary-color"
                  className="text-sm font-semibold"
                >
                  HEX color

                  <input
                    id="primary-color"
                    value={primaryColor}
                    onChange={(event) =>
                      setPrimaryColor(event.target.value)
                    }
                    placeholder="#223A5E"
                    maxLength={7}
                    className="mt-2 w-full rounded-xl border px-4 py-3 text-sm"
                  />
                </label>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border p-4">
                <span
                  className="h-12 w-12 rounded-xl"
                  style={{ background: previewColor }}
                />

                <div>
                  <p className="text-sm font-bold">Selected color</p>

                  <p className="text-sm opacity-70">
                    {normalizedColor || "Invalid HEX color"}
                  </p>
                </div>
              </div>
            </section>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                disabled={
                  isLoading ||
                  isSaving ||
                  !normalizedColor ||
                  !validLogoUrl
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 font-bold text-white shadow disabled:opacity-50"
                style={{ background: previewColor }}
              >
                {isSaving ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={18} />
                )}

                Save workspace branding
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={isLoading || isSaving}
                className="rounded-xl border px-5 py-3 text-sm font-semibold disabled:opacity-50"
              >
                Restore original
              </button>
            </div>

            <p className="text-xs opacity-70">
              Branding is saved in the TenantOS MasterDB and restored
              automatically when users log in again.
            </p>
          </form>

          <aside className="branding-panel h-fit rounded-2xl border p-5 shadow-lg sm:p-7">
            <p className="text-xs font-bold uppercase tracking-widest opacity-70">
              Live preview
            </p>

            <h2 className="mt-2 text-2xl font-extrabold">
              Your workspace identity
            </h2>

            <p className="mt-2 text-sm opacity-70">
              Preview of your selected logo and color.
            </p>

            <div className="mt-6 overflow-hidden rounded-2xl border">
              <div
                className="flex items-center gap-3 p-5"
                style={{
                  background: "var(--surface-soft, #EAF3FB)",
                }}
              >
                <img
                  src={logoUrl || "/tenantos-logo.png"}
                  alt="Brand preview"
                  className="h-12 w-12 object-contain"
                />

                <div>
                  <p className="font-bold">
                    {brandName || "Your workspace"}
                  </p>

                  <p className="text-xs opacity-70">
                    {tenantSubdomain || "Tenant workspace"}
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <p className="mb-2 text-xs font-semibold opacity-70">
                    Primary action
                  </p>

                  <button
                    type="button"
                    className="rounded-xl px-5 py-3 font-semibold text-white"
                    style={{ background: previewColor }}
                  >
                    Save changes
                  </button>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold opacity-70">
                    Color swatch
                  </p>

                  <div className="flex items-center gap-3">
                    <span
                      className="h-12 w-12 rounded-xl"
                      style={{ background: previewColor }}
                    />

                    <strong>{previewColor}</strong>
                  </div>
                </div>

                <div
                  className="rounded-xl p-5 text-white"
                  style={{ background: previewColor }}
                >
                  <p className="text-xs font-bold uppercase">
                    Branded workspace
                  </p>

                  <h3 className="mt-2 text-xl font-extrabold">
                    {brandName || "Your workspace"}
                  </h3>

                  <p className="mt-1 text-sm opacity-90">
                    Your selected brand color is previewed here.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}