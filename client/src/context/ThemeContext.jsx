import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { getTenantSlug } from "../api.js";

const ThemeContext = createContext(null);
const STORAGE_KEY = "tenantos-theme";
const aliases = { food: "food", cosmetic: "cosmetics", cosmetics: "cosmetics", education: "education" };
const sharedTheme = {
  fontFamily: "Arial, Helvetica, sans-serif",
  colors: {
    navy: "#223A5E", deepBlue: "#355982", midBlue: "#4D79A8",
    skyBlue: "#6E9ECC", softBlue: "#9FC0E3", paleBlue: "#D0E1F2", iceWhite: "#F3F8FD",
  },
};

function resolveTenant(pathname) {
  const fromHost = getTenantSlug();
  if (fromHost && aliases[fromHost.toLowerCase()]) return aliases[fromHost.toLowerCase()];
  const match = pathname.match(/^\/login\/([^/]+)/i);
  return match ? aliases[match[1].toLowerCase()] || null : null;
}

function getSavedTheme() {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function ThemeProvider({ children }) {
  const { pathname } = useLocation();
  const [mode, setMode] = useState(getSavedTheme);
  const tenant = useMemo(() => resolveTenant(pathname), [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.dataset.tenant = tenant || "public";
    root.style.setProperty("--font-family-base", sharedTheme.fontFamily);
    Object.entries(sharedTheme.colors).forEach(([key, color]) => {
      const cssKey = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      root.style.setProperty(`--color-${cssKey}`, color);
    });
    try { window.localStorage.setItem(STORAGE_KEY, mode); } catch { /* storage may be unavailable */ }
  }, [mode, tenant]);

  const toggleTheme = () => setMode((current) => current === "light" ? "dark" : "light");
  const value = useMemo(() => ({
    tenant, theme: sharedTheme, mode, isDark: mode === "dark", toggleTheme,
    isTenantResolved: Boolean(tenant),
  }), [tenant, mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
