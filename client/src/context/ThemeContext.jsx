import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import api, { getAuthToken, getStoredTenantSubdomain } from "../api.js";

const ThemeContext = createContext(null);
const MODE_KEY = "tenantos-theme";
const DEFAULT_PRIMARY = "#223A5E";
const DEFAULT_BRANDING = { primaryColor: DEFAULT_PRIMARY, logoUrl: "", brandName: "" };
const DEFAULT_COLORS = { navy:DEFAULT_PRIMARY, deepBlue:"#355982", midBlue:"#4D79A8", skyBlue:"#6E9ECC", softBlue:"#9FC0E3", paleBlue:"#D0E1F2", iceWhite:"#F3F8FD", primary:DEFAULT_PRIMARY, primaryHover:"#355982", accent:"#4D79A8" };
const DEFAULT_THEME = { fontFamily:"Arial, Helvetica, sans-serif", colors:DEFAULT_COLORS };
const validHex = value => /^#[0-9a-f]{6}$/i.test(String(value || ""));

function getTenantBrandKey() {
  const subdomain = getStoredTenantSubdomain();
  return subdomain ? `tenantos-branding:${subdomain.toLowerCase()}` : null;
}
function readActiveBranding() {
  if (!getAuthToken()) return { ...DEFAULT_BRANDING };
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
  root.dataset.theme = mode;
  root.dataset.brandActive = getAuthToken() && (primary.toLowerCase() !== DEFAULT_PRIMARY.toLowerCase() || Boolean(branding.logoUrl) || Boolean(branding.brandName)) ? "true" : "false";
}

export function ThemeProvider({ children }) {
  const { pathname } = useLocation();
  const [mode, setMode] = useState(() => { try { return localStorage.getItem(MODE_KEY) === "dark" ? "dark" : "light"; } catch { return "light"; } });
  const [branding, setBranding] = useState(readActiveBranding);

  const syncBranding = useCallback(() => setBranding(readActiveBranding()), []);
  useEffect(() => {
    applyVariables(mode, branding);
    try { localStorage.setItem(MODE_KEY, mode); } catch {}
  }, [mode, branding]);
  useEffect(() => {
    window.addEventListener("tenantos:branding-reset", syncBranding);
    window.addEventListener("tenantos:auth-updated", syncBranding);
    window.addEventListener("storage", syncBranding);
    return () => {
      window.removeEventListener("tenantos:branding-reset", syncBranding);
      window.removeEventListener("tenantos:auth-updated", syncBranding);
      window.removeEventListener("storage", syncBranding);
    };
  }, [syncBranding]);

  const applySessionBranding = useCallback(async (next) => {
    if (!getAuthToken()) throw new Error("Please log in before changing workspace branding.");
    const safe = {
      primaryColor: validHex(next.primaryColor) ? next.primaryColor.toUpperCase() : DEFAULT_PRIMARY,
      logoUrl: next.logoUrl || "",
      brandName: next.brandName || "",
    };
    // Persist to the tenant's MasterDB record so branding is restored on later logins/devices.
    const response = await api.patch("/tenant/branding", { theme: safe });
    const saved = response.data?.tenant?.theme || safe;
    const normalized = { ...safe, ...saved };
    const key = getTenantBrandKey();
    if (key) window.localStorage.setItem(key, JSON.stringify(normalized));
    window.sessionStorage.setItem("tenantos-session-branding", JSON.stringify(normalized));
    setBranding(normalized);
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
  const active = Boolean(getAuthToken());
  const brand = useMemo(() => ({ brandName: active ? branding.brandName : "", logoUrl: active ? branding.logoUrl : "" }), [active, branding]);
  const theme = useMemo(() => ({ fontFamily:DEFAULT_THEME.fontFamily, colors:{ ...DEFAULT_COLORS, primary:branding.primaryColor, primaryHover:`color-mix(in srgb, ${branding.primaryColor} 82%, #000)`, accent:branding.primaryColor } }), [branding]);
  const value = useMemo(() => ({ pathname, theme, brand, branding, mode, isDark:mode === "dark", toggleTheme, applySessionBranding, clearSessionBranding, isTenantResolved:true, isTenantConfigLoading:false }), [pathname,theme,brand,branding,mode,toggleTheme,applySessionBranding,clearSessionBranding]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() { const value = useContext(ThemeContext); if (!value) throw new Error("useTheme must be used inside ThemeProvider"); return value; }
