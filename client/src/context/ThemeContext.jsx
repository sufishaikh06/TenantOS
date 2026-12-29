import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import api, { getAuthToken, getStoredTenantSubdomain, getTenantSubdomain } from "../api.js";

const ThemeContext = createContext(null);
const MODE_KEY = "tenantos-theme";
const DEFAULT_PRIMARY = "#223A5E";
const DEFAULT_BRANDING = { primaryColor: DEFAULT_PRIMARY, secondaryColor: "#335484", accentColor: "#4A7AB5", backgroundColor: "#F3F8FD", textColor: "#16263E", logoUrl: "", brandName: "" };
const DEFAULT_COLORS = { navy:DEFAULT_PRIMARY, deepBlue:"#355982", midBlue:"#4D79A8", skyBlue:"#6E9ECC", softBlue:"#9FC0E3", paleBlue:"#D0E1F2", iceWhite:"#F3F8FD", primary:DEFAULT_PRIMARY, primaryHover:"#355982", accent:"#4D79A8" };
const DEFAULT_THEME = { fontFamily:"Arial, Helvetica, sans-serif", colors:DEFAULT_COLORS };
const validHex = value => /^#[0-9a-f]{6}$/i.test(String(value || ""));

function getTenantBrandKey() {
  const subdomain = getTenantSubdomain() || getStoredTenantSubdomain();
  return subdomain ? `tenantos-branding:${subdomain.toLowerCase()}` : null;
}
function readActiveBranding() {
  try {
    const key = getTenantBrandKey();
    const cached = key ? window.localStorage.getItem(key) : null;
    const session = window.sessionStorage.getItem("tenantos-session-branding");
    const value = JSON.parse(session || cached || "null");
    return value ? { ...DEFAULT_BRANDING, ...value } : { ...DEFAULT_BRANDING };
  } catch { return { ...DEFAULT_BRANDING }; }
}
function applyVariables(mode, branding) {
  const root = document.documentElement;
  const primary = validHex(branding.primaryColor) ? branding.primaryColor : DEFAULT_PRIMARY;
  const palette = {
    primary,
    primaryHover:`color-mix(in srgb, ${primary} 82%, #000)`,
    accent:primary,
    navy:primary,
    deepBlue:`color-mix(in srgb, ${primary} 78%, #fff)`,
    midBlue:`color-mix(in srgb, ${primary} 62%, #fff)`,
    skyBlue:`color-mix(in srgb, ${primary} 45%, #fff)`,
    softBlue:`color-mix(in srgb, ${primary} 28%, #fff)`,
    paleBlue:`color-mix(in srgb, ${primary} 14%, #fff)`,
  };
  Object.entries(palette).forEach(([key,value]) => root.style.setProperty(`--color-${key.replace(/[A-Z]/g,m=>`-${m.toLowerCase()}`)}`, value));
  root.style.setProperty("--brand-primary", primary);
  root.style.setProperty("--brand-primary-hover", palette.primaryHover);
  root.style.setProperty("--font-family-base", DEFAULT_THEME.fontFamily);
  root.style.setProperty("--bg-canvas", mode === "dark" ? "#101D30" : "#F3F8FD");
  root.style.setProperty("--brand-secondary", validHex(branding.secondaryColor) ? branding.secondaryColor : "#335484");
  root.style.setProperty("--brand-accent", validHex(branding.accentColor) ? branding.accentColor : primary);
  root.dataset.theme = mode;
  root.dataset.brandActive = getAuthToken() && (primary.toLowerCase() !== DEFAULT_PRIMARY.toLowerCase() || Boolean(branding.logoUrl) || Boolean(branding.brandName)) ? "true" : "false";
}

export function ThemeProvider({ children }) {
  const { pathname } = useLocation();
  const [mode, setMode] = useState(() => { try { return localStorage.getItem(MODE_KEY) === "dark" ? "dark" : "light"; } catch { return "light"; } });
  const [branding, setBranding] = useState(readActiveBranding);
  const [tenant, setTenant] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [role, setRole] = useState("");

  const syncBranding = useCallback(() => setBranding(readActiveBranding()), []);
  const resetAuthState = useCallback(() => {
    setTenant(null);
    setRole("");
    setPermissions([]);
    setBranding({ ...DEFAULT_BRANDING });
  }, []);
  useEffect(() => {
    applyVariables(mode, branding);
    try { localStorage.setItem(MODE_KEY, mode); } catch {}
  }, [mode, branding]);
  useEffect(() => {
    window.addEventListener("tenantos:branding-reset", syncBranding);
    window.addEventListener("storage", syncBranding);
    return () => {
      window.removeEventListener("tenantos:branding-reset", syncBranding);
      window.removeEventListener("storage", syncBranding);
    };
  }, [syncBranding]);
  const refreshTenantConfig = useCallback(async (subdomainOverride) => {
    const subdomain = subdomainOverride || getTenantSubdomain() || getStoredTenantSubdomain();
    if (!subdomain) return null;
    const response = await api.get("/tenant/public-config", { headers: { "x-tenant-subdomain": subdomain }, skipAuth: true });
    const nextTenant = response.data?.tenant || null;
    setTenant(nextTenant);
    if (nextTenant?.theme) setBranding((current) => ({ ...current, ...nextTenant.theme, brandName: nextTenant.name || nextTenant.theme.brandName || current.brandName }));
    return nextTenant;
  }, []);
  const refreshPermissions = useCallback(async () => {
    if (!getAuthToken()) return [];
    const response = await api.get("/rbac/my-permissions");
    setPermissions(response.data?.permissions || []); setRole(response.data?.role || ""); return response.data?.permissions || [];
  }, []);
  useEffect(() => { refreshTenantConfig().catch(() => {}); if (getAuthToken()) refreshPermissions().catch(() => {}); }, [refreshTenantConfig, refreshPermissions]);
  useEffect(() => {
    const onAuthUpdated = () => { syncBranding(); refreshTenantConfig().catch(() => {}); refreshPermissions().catch(() => {}); };
    const onAuthCleared = () => resetAuthState();
    window.addEventListener("tenantos:auth-updated", onAuthUpdated);
    window.addEventListener("tenantos:auth-cleared", onAuthCleared);
    return () => { window.removeEventListener("tenantos:auth-updated", onAuthUpdated); window.removeEventListener("tenantos:auth-cleared", onAuthCleared); };
  }, [syncBranding, resetAuthState, refreshTenantConfig, refreshPermissions]);
  const hasPermission = useCallback((subject, action, resource = "*") => permissions.some((rule) => (rule.subject === "*" || rule.subject === subject) && (rule.action === "*" || rule.action === "manage" || rule.action === action) && (rule.resource === "*" || rule.resource === resource)), [permissions]);

  const applySessionBranding = useCallback(async (next) => {
    if (!getAuthToken()) throw new Error("Please log in before changing workspace branding.");
    const safe = {
      primaryColor: validHex(next.primaryColor) ? next.primaryColor.toUpperCase() : DEFAULT_PRIMARY,
      secondaryColor: validHex(next.secondaryColor) ? next.secondaryColor.toUpperCase() : DEFAULT_BRANDING.secondaryColor,
      accentColor: validHex(next.accentColor) ? next.accentColor.toUpperCase() : DEFAULT_BRANDING.accentColor,
      backgroundColor: validHex(next.backgroundColor) ? next.backgroundColor.toUpperCase() : DEFAULT_BRANDING.backgroundColor,
      textColor: validHex(next.textColor) ? next.textColor.toUpperCase() : DEFAULT_BRANDING.textColor,
      logoUrl: next.logoUrl || "",
      brandName: next.brandName || "",
    };
    // Persist to the tenant's MasterDB record so branding is restored on later logins/devices.
    const payload = { theme: safe };
    if (typeof next.name === "string") payload.name = next.name;
    const response = await api.patch("/tenant/branding", payload);
    const saved = response.data?.tenant?.theme || safe;
    const normalized = { ...safe, ...saved };
    const key = getTenantBrandKey();
    if (key) window.localStorage.setItem(key, JSON.stringify(normalized));
    window.sessionStorage.setItem("tenantos-session-branding", JSON.stringify(normalized));
    setBranding(normalized); setTenant(response.data?.tenant || null);
    window.dispatchEvent(new Event("tenantos_branding_updated"));
    return normalized;
  }, []);

  const clearSessionBranding = useCallback(async () => {
    if (getAuthToken()) {
      await api.patch("/tenant/branding", { theme: { primaryColor:DEFAULT_PRIMARY, logoUrl:"", brandName:"" } });
    }
    const key = getTenantBrandKey();
    if (key) window.localStorage.setItem(key, JSON.stringify(DEFAULT_BRANDING));
    window.sessionStorage.removeItem("tenantos-session-branding");
    setBranding({ ...DEFAULT_BRANDING });
  }, []);
  const toggleTheme = useCallback(() => setMode(v => v === "light" ? "dark" : "light"), []);
  const active = Boolean(getAuthToken()) || Boolean(getTenantSubdomain());
  const brand = useMemo(() => ({ brandName: active ? (tenant?.name || branding.brandName) : "", logoUrl: active ? branding.logoUrl : "" }), [active, branding, tenant]);
  const theme = useMemo(() => ({ fontFamily:DEFAULT_THEME.fontFamily, colors:{ ...DEFAULT_COLORS, primary:branding.primaryColor, primaryHover:`color-mix(in srgb, ${branding.primaryColor} 82%, #000)`, accent:branding.primaryColor } }), [branding]);
  const value = useMemo(() => ({ pathname, theme, brand, branding, tenant, role, permissions, hasPermission, mode, isDark:mode === "dark", toggleTheme, applySessionBranding, clearSessionBranding, refreshTenantConfig, refreshPermissions, resetAuthState, isTenantResolved:true, isTenantConfigLoading:false }), [pathname,theme,brand,branding,tenant,role,permissions,hasPermission,mode,toggleTheme,applySessionBranding,clearSessionBranding,refreshTenantConfig,refreshPermissions,resetAuthState]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() { const value = useContext(ThemeContext); if (!value) throw new Error("useTheme must be used inside ThemeProvider"); return value; }
