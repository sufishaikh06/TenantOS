import axios from "axios";

const ignoredSubdomains = new Set(["www", "app", "admin", "localhost", "127.0.0.1"]);

export function getTenantSubdomain(hostname) {
  const host = String(hostname ?? (typeof window !== "undefined" ? window.location.hostname : ""))
    .toLowerCase()
    .split(":")[0];

  if (!host || host === "localhost" || host === "127.0.0.1") return null;

  if (host.endsWith(".localhost")) {
    const candidate = host.slice(0, -".localhost".length).split(".")[0];
    return ignoredSubdomains.has(candidate) ? null : candidate;
  }

  const rootDomain = (import.meta.env.VITE_ROOT_DOMAIN || "tenantos.com")
    .toLowerCase().replace(/^\.+|\.+$/g, "");

  if (host === rootDomain || !host.endsWith(`.${rootDomain}`)) return null;

  const candidate = host.slice(0, -(rootDomain.length + 1)).split(".")[0];
  return ignoredSubdomains.has(candidate) ? null : candidate;
}

export function getTenantSlug() {
  const hostTenant = getTenantSubdomain();
  if (hostTenant) return hostTenant;

  if (typeof window !== "undefined") {
    // Existing route-based login: /login/food, /login/cosmetics, /login/education.
    const routeMatch = window.location.pathname.match(/^\/login\/([^/]+)/i); if (routeMatch) return routeMatch[1].toLowerCase();
  }

  return import.meta.env.VITE_DEFAULT_TENANT?.trim() || null;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const tenant = getTenantSlug();
  config.headers = config.headers || {};
  if (tenant) config.headers["X-Tenant-Subdomain"] = tenant;
  if (typeof window !== "undefined") config.headers["X-Tenant-Host"] = window.location.hostname;
  return config;
});

export default api;
