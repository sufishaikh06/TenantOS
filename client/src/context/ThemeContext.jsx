import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import api, { getStoredTenantSubdomain, getTenantSlug, getTenantSubdomain } from "../api.js";

const ThemeContext = createContext(null);
const STORAGE_KEY = "tenantos-theme";
const aliases = { food: "food", cosmetic: "cosmetics", cosmetics: "cosmetics", education: "education" };

function resolveTenantCategory(pathname) {
  const slug = getTenantSlug();
  if (slug && aliases[slug.toLowerCase()]) return aliases[slug.toLowerCase()];
  const match = pathname.match(/^\/login\/([^/]+)/i);
  return match ? aliases[match[1].toLowerCase()] || null : null;
}

const sharedTheme = {
  fontFamily: "Arial, Helvetica, sans-serif",
  colors: {
    navy: "#223A5E",
    deepBlue: "#355982",
    midBlue: "#4D79A8",
    skyBlue: "#6E9ECC",
    softBlue: "#9FC0E3",
    paleBlue: "#D0E1F2",
    iceWhite: "#F3F8FD",
    primary: "#223A5E",
    primaryHover: "#355982",
    accent: "#4D79A8",
  },
};

function getSavedTheme() {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function isValidColor(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function") {
    return CSS.supports("color", value.trim());
  }
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim())
    || /^rgba?\([\d\s.,%]+\)$/i.test(value.trim())
    || /^hsla?\([\d\s.,%deg]+\)$/i.test(value.trim());
}

function createTenantTheme(config) {
  const tenantTheme = config?.tenant?.theme || {};
  const primaryColor = isValidColor(tenantTheme.primaryColor)
    ? tenantTheme.primaryColor.trim()
    : sharedTheme.colors.primary;

  return {
    fontFamily: sharedTheme.fontFamily,
    colors: {
      ...sharedTheme.colors,
      primary: primaryColor,
      primaryHover: primaryColor,
      accent: primaryColor,
    },
    brandName: tenantTheme.brandName || config?.tenant?.name || "",
    logoUrl: tenantTheme.logoUrl || "",
  };
}

function applyCssVariables(theme) {
  const root = document.documentElement;
  const primary = theme.colors.primary || sharedTheme.colors.primary;
  // Keep the tenant's chosen color as the main brand color and derive a
  // coordinated blue palette for existing pages that consume the shared
  // navy/blue CSS variables. color-mix keeps the shades readable and avoids
  // replacing neutral surfaces or the light/dark mode backgrounds.
  const palette = {
    ...theme.colors,
    primary,
    primaryHover: `color-mix(in srgb, ${primary} 82%, #000000)`,
    accent: primary,
    navy: primary,
    deepBlue: `color-mix(in srgb, ${primary} 78%, #ffffff)`,
    midBlue: `color-mix(in srgb, ${primary} 62%, #ffffff)`,
    skyBlue: `color-mix(in srgb, ${primary} 45%, #ffffff)`,
    softBlue: `color-mix(in srgb, ${primary} 28%, #ffffff)`,
    paleBlue: `color-mix(in srgb, ${primary} 14%, #ffffff)`,
  };
  Object.entries(palette).forEach(([key, value]) => {
    const cssKey = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    root.style.setProperty(`--color-${cssKey}`, value);
  });
  root.style.setProperty("--font-family-base", theme.fontFamily);
  root.style.setProperty("--text-primary", primary);
}

export function ThemeProvider({ children }) {
  const { pathname } = useLocation();
  const [mode, setMode] = useState(getSavedTheme);
  const tenant = useMemo(() => resolveTenantCategory(pathname), [pathname]);
  const tenantSubdomain = getTenantSubdomain() || getStoredTenantSubdomain();
  const [theme, setTheme] = useState(sharedTheme);
  const [brand, setBrand] = useState({ brandName: "", logoUrl: "" });
  const [isTenantConfigLoading, setIsTenantConfigLoading] = useState(false);

  // Public API: re-fetch the latest tenant branding whenever settings are saved.
  const refreshTenantTheme = useCallback(async () => {
    if (!tenantSubdomain) {
      setTheme(sharedTheme);
      setBrand({ brandName: "", logoUrl: "" });
      setIsTenantConfigLoading(false);
      return false;
    }

    setIsTenantConfigLoading(true);
    try {
      const response = await api.get("/tenant/public-config", {
        headers: { "X-Tenant-Subdomain": tenantSubdomain },
      });
      const nextTheme = createTenantTheme(response.data);
      setTheme(nextTheme);
      setBrand({ brandName: nextTheme.brandName, logoUrl: nextTheme.logoUrl });
      return true;
    } catch (error) {
      console.error(
        "Unable to refresh tenant public configuration:",
        error?.response?.data?.message || error.message,
      );
      return false;
    } finally {
      setIsTenantConfigLoading(false);
    }
  }, [tenantSubdomain]);

  useEffect(() => {
    let active = true;

    async function loadTheme() {
      if (!tenantSubdomain) {
        setTheme(sharedTheme);
        setBrand({ brandName: "", logoUrl: "" });
        setIsTenantConfigLoading(false);
        return;
      }

      setIsTenantConfigLoading(true);
      try {
        const response = await api.get("/tenant/public-config", {
          headers: { "X-Tenant-Subdomain": tenantSubdomain },
        });
        if (!active) return;
        const nextTheme = createTenantTheme(response.data);
        setTheme(nextTheme);
        setBrand({ brandName: nextTheme.brandName, logoUrl: nextTheme.logoUrl });
      } catch (error) {
        if (!active) return;
        console.error(
          "Unable to load tenant public configuration:",
          error?.response?.data?.message || error.message,
        );
        setTheme(sharedTheme);
        setBrand({ brandName: "", logoUrl: "" });
      } finally {
        if (active) setIsTenantConfigLoading(false);
      }
    }

    loadTheme();
    return () => { active = false; };
  }, [pathname, tenantSubdomain]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.style.setProperty("--bg-canvas", mode === "dark" ? "#101D30" : "#F3F8FD");
    applyCssVariables(theme);
    try { window.localStorage.setItem(STORAGE_KEY, mode); } catch { /* storage may be unavailable */ }
  }, [mode, theme]);

  const toggleTheme = () => setMode((current) => current === "light" ? "dark" : "light");
  const value = useMemo(() => ({
    tenant,
    theme,
    brand,
    mode,
    isDark: mode === "dark",
    toggleTheme,
    refreshTenantTheme,
    isTenantResolved: Boolean(tenant),
    isTenantConfigLoading,
  }), [tenant, theme, brand, mode, isTenantConfigLoading, refreshTenantTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
