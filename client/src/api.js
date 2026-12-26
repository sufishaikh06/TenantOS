import axios from "axios";

const ignoredSubdomains = new Set(["www", "app", "admin", "localhost", "127.0.0.1"]);
const TOKEN_KEY = "tenantos-token";
const USER_KEY = "tenantos-user";
const TENANT_KEY = "tenantos-tenant";
const DOMAIN_KEY = "tenantos-business-domain";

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

// Read the tenant returned by login so local localhost development can load its branding.
export function getStoredTenantSubdomain() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TENANT_KEY) || window.sessionStorage.getItem(TENANT_KEY);
    const tenant = raw ? JSON.parse(raw) : null;
    return typeof tenant?.subdomain === "string" ? tenant.subdomain.toLowerCase().trim() : null;
  } catch {
    return null;
  }
}

// Route domains (food/cosmetics/education) are business categories, NOT tenant subdomains.
export function getTenantSlug() {
  const hostTenant = getTenantSubdomain();
  if (hostTenant) return hostTenant;

  if (typeof window !== "undefined") {
    const routeMatch = window.location.pathname.match(/^\/login\/([^/]+)/i);
    if (routeMatch) return routeMatch[1].toLowerCase();
  }

  return import.meta.env.VITE_DEFAULT_TENANT?.trim() || null;
}

function readStoredValue(key) {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key) || window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function storeAuthSession({ token, user, tenant, rememberMe = false, businessDomain }) {
  if (!token || typeof window === "undefined") {
    throw new Error("The login response did not include an authentication token.");
  }

  clearAuthSession();
  const storage = rememberMe ? window.localStorage : window.sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  if (user) storage.setItem(USER_KEY, JSON.stringify(user));
  if (tenant) storage.setItem(TENANT_KEY, JSON.stringify(tenant));
  if (businessDomain) storage.setItem(DOMAIN_KEY, businessDomain);
}

export function getAuthToken() {
  return readStoredValue(TOKEN_KEY);
}
export function getStoredUser() {
  const raw = readStoredValue(USER_KEY);

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
export function clearAuthSession() {
  if (typeof window === "undefined") return;
  [window.localStorage, window.sessionStorage].forEach((storage) => {
    [TOKEN_KEY, USER_KEY, TENANT_KEY, DOMAIN_KEY].forEach((key) => storage.removeItem(key));
  });
}

export function getStoredBusinessDomain() {
  return readStoredValue(DOMAIN_KEY);
}

export function storeSelectedBusinessDomain(domain) {
  if (typeof window === "undefined") return;
  const normalized = String(domain || "").toLowerCase();
  if (!["food", "cosmetics", "education"].includes(normalized)) return;
  window.sessionStorage.setItem(DOMAIN_KEY, normalized);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  const requestUrl = String(config.url || "");
  const isLoginRequest = /\/auth\/login\/?(?:\?|$)/i.test(requestUrl);

 const tenant =
  getTenantSubdomain() ||
  getStoredTenantSubdomain() ||
  import.meta.env.VITE_TENANT_SUBDOMAIN?.trim();

if (!isLoginRequest && tenant) {
  config.headers["X-Tenant-Subdomain"] = tenant;
} else {
  delete config.headers["X-Tenant-Subdomain"];
}

  if (isLoginRequest) {
    delete config.headers.Authorization;
  } else {
    const token = getAuthToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }

  if (typeof window !== "undefined") config.headers["X-Tenant-Host"] = window.location.hostname;
  return config;
});

export default api;
