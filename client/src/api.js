import axios from "axios";

const ignoredSubdomains = new Set(["www", "app", "admin", "localhost", "127.0.0.1"]);
const TOKEN_KEY = "tenantos-token";
const USER_KEY = "tenantos-user";
const TENANT_KEY = "tenantos-tenant";
const DOMAIN_KEY = "tenantos-business-domain";
const ACTIVE_TENANT_KEY = "tenantos-active-subdomain";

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

export const getHostSubdomain = getTenantSubdomain;
export const getActiveSubdomain = () => getTenantSubdomain() || getStoredTenantSubdomain();

export function getBaseAppOrigin() {
  if (typeof window === "undefined") return "";
  const configured = String(import.meta.env.VITE_BASE_DOMAIN || "").trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  const hostname = window.location.hostname.toLowerCase();
  const port = window.location.port ? `:${window.location.port}` : "";
  const protocol = window.location.protocol || "http:";
  if (hostname === "localhost" || hostname === "127.0.0.1") return `${protocol}//${hostname}${port}`;
  if (hostname.endsWith(".localhost")) return `${protocol}//localhost${port}`;
  const base = configured || hostname.split(".").slice(-2).join(".");
  return `${protocol}//${base}`;
}

export function getTenantOrigin(subdomain) {
  if (typeof window === "undefined" || !subdomain) return "";
  const hostname = window.location.hostname.toLowerCase();
  const port = window.location.port ? `:${window.location.port}` : "";
  const protocol = hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1"
    ? (window.location.protocol || "http:")
    : "https:";
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1") {
    return `${protocol}//${String(subdomain).trim().toLowerCase()}.localhost${port}`;
  }
  const configured = String(import.meta.env.VITE_BASE_DOMAIN || "").trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  const base = configured || hostname.split(".").slice(-2).join(".");
  return `${protocol}//${String(subdomain).trim().toLowerCase()}.${base}`;
}
export const formatSubdomainDisplay = (subdomain) => {
  if (!subdomain) return '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const base = import.meta.env.VITE_BASE_DOMAIN || 'tenantos.com';
  return host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' ? `${subdomain}.localhost` : `${subdomain}.${base}`;
};

// Read the tenant returned by login so local localhost development can load its branding.
export function getStoredTenantSubdomain() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TENANT_KEY) || window.sessionStorage.getItem(TENANT_KEY);
    const tenant = raw ? JSON.parse(raw) : null;
    const fromTenant = typeof tenant?.subdomain === "string" ? tenant.subdomain.toLowerCase().trim() : "";
    const fromActiveKey = window.localStorage.getItem(ACTIVE_TENANT_KEY)
      || window.sessionStorage.getItem(ACTIVE_TENANT_KEY)
      || "";
    const resolved = fromTenant || fromActiveKey.trim().toLowerCase();
    return resolved || null;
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
  if (tenant) {
    storage.setItem(TENANT_KEY, JSON.stringify(tenant));
    if (typeof tenant.subdomain === "string" && tenant.subdomain.trim()) {
      storage.setItem(ACTIVE_TENANT_KEY, tenant.subdomain.trim().toLowerCase());
    }
  }
  if (businessDomain) storage.setItem(DOMAIN_KEY, businessDomain.toLowerCase());
  // Keep tenant branding between logins, but only activate it while authenticated.
  if (tenant?.subdomain) {
    const brandKey = `tenantos-branding:${tenant.subdomain.toLowerCase()}`;
    if (tenant.theme) {
      window.localStorage.setItem(brandKey, JSON.stringify({
        primaryColor: tenant.theme.primaryColor || "#223A5E",
        logoUrl: tenant.theme.logoUrl || "",
        brandName: tenant.theme.brandName || tenant.name || "",
      }));
    }
  }
  window.dispatchEvent(new Event("tenantos:auth-updated"));
}


export async function fetchMyPermissions() {
  const response = await api.get("/rbac/my-permissions");
  return response.data;
}

export const getMyPermissions = fetchMyPermissions;


export async function fetchBillingUsage(params = {}) {
  const response = await api.get("/billing/usage", { params });
  return response.data;
}

export const getBillingUsage = fetchBillingUsage;
export const fetchBillingSummary = fetchBillingUsage;

export async function fetchBillingPlans() {
  const response = await api.get("/billing/plans");
  return response.data;
}

export async function changeBillingPlan(planTier) {
  const response = await api.post("/billing/plan", { planTier });
  return response.data;
}

export async function syncBillingUsage() {
  const response = await api.post("/billing/sync");
  return response.data;
}

export function hasPermission(permissions, subject, action, resource = "*") {
  if (!Array.isArray(permissions)) return false;
  const normalize = (value) => String(value || "").toLowerCase().trim();
  return permissions.some((rule) => {
    const ruleSubject = normalize(rule?.subject);
    const ruleAction = normalize(rule?.action);
    const ruleResource = normalize(rule?.resource || "*");
    const subjectMatch = ruleSubject === "*" || ruleSubject === normalize(subject);
    const actionMatch = ruleAction === "*" || ruleAction === "manage" || ruleAction === normalize(action);
    const resourceMatch = ruleResource === "*" || ruleResource === normalize(resource);
    return subjectMatch && actionMatch && resourceMatch;
  });
}

export function getAuthToken() {
  return readStoredValue(TOKEN_KEY);
}

export const getStoredToken = getAuthToken;
export const setStoredToken = (token, remember = false) => {
  if (typeof window === 'undefined') return;
  clearAuthSession();
  (remember ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token);
};

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  [window.localStorage, window.sessionStorage].forEach((storage) => {
    const keys = Object.keys(storage);
    [TOKEN_KEY, USER_KEY, TENANT_KEY, DOMAIN_KEY, ACTIVE_TENANT_KEY, "tenantos-session-branding", "tenantos-permissions", "tenantos-role"].forEach((key) => storage.removeItem(key));
    keys.filter((key) => /tenantos-(logo|permission|role|subdomain|tenant|user|token|business-domain)/i.test(key) && !/^tenantos-branding:/i.test(key) && key !== "tenantos-theme").forEach((key) => storage.removeItem(key));
  });
  if (typeof window !== "undefined") window.dispatchEvent(new Event("tenantos:branding-reset"));
  if (typeof window !== "undefined") window.dispatchEvent(new Event("tenantos:auth-cleared"));
}

// Shared logout cleanup: remove both persistent and tab-scoped auth state.
export function logoutTenantSession(redirectTo = "/select-domain") {
  clearAuthSession();
  if (typeof window !== "undefined" && redirectTo) {
    const target = getHostSubdomain() ? `${getBaseAppOrigin()}${redirectTo.startsWith("/") ? redirectTo : `/${redirectTo}`}` : redirectTo;
    window.location.assign(target);
  }
}

// Never reuse a token from a different tenant subdomain.
export function syncTenantSessionWithHost() {
  if (typeof window === "undefined") return false;
  const hostTenant = getTenantSubdomain();
  if (!hostTenant || !getAuthToken()) return false;

  const sessionTenant = getStoredTenantSubdomain();
  const activeTenant = readStoredValue(ACTIVE_TENANT_KEY);
  const expectedTenant = sessionTenant || activeTenant;

  if (!expectedTenant || expectedTenant.toLowerCase() !== hostTenant.toLowerCase()) {
    clearAuthSession();
    return true;
  }
  return false;
}

export function getStoredBusinessDomain() {
  return readStoredValue(DOMAIN_KEY);
}

export const clearAuthStorage = clearAuthSession;

export function getStoredUser() {
  const raw = readStoredValue(USER_KEY);
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export function getActiveTenant() {
  const raw = readStoredValue(TENANT_KEY);
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export function storeSelectedBusinessDomain(domain) {
  if (typeof window === "undefined") return;
  const normalized = String(domain || "").toLowerCase();
  if (!["food", "cosmetics", "education"].includes(normalized)) return;

  const currentDomain = getStoredBusinessDomain();
  if (currentDomain && currentDomain !== normalized) clearAuthSession();
  window.sessionStorage.setItem(DOMAIN_KEY, normalized);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  // Clear stale tenant credentials before any request can send them to another host.
  syncTenantSessionWithHost();
  config.headers = config.headers || {};
  const skipAuth = config.skipAuth === true;
  delete config.skipAuth;
  const requestUrl = String(config.url || "");
  const isLoginRequest = /\/auth\/login\/?(?:\?|$)/i.test(requestUrl);

  // Localhost development has no tenant subdomain in the hostname. In that
  // case, use the subdomain returned by login and stored in the auth session.
  // Preserve an explicitly supplied header as a final fallback rather than
  // deleting it (Branding Settings and ThemeContext pass this header directly).
  if (isLoginRequest) {
    delete config.headers["X-Tenant-Subdomain"];
    delete config.headers["x-tenant-subdomain"];
  } else {
    const explicitTenant = config.headers["X-Tenant-Subdomain"] || config.headers["x-tenant-subdomain"];
    delete config.headers["x-tenant-subdomain"];
    const resolvedTenant = explicitTenant || getTenantSubdomain() || getStoredTenantSubdomain();
    if (resolvedTenant) config.headers["X-Tenant-Subdomain"] = String(resolvedTenant).trim().toLowerCase();
  }

  if (isLoginRequest || skipAuth) {
    delete config.headers.Authorization;
    delete config.headers.authorization;
  } else {
    const token = getAuthToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }

  if (typeof window !== "undefined") config.headers["X-Tenant-Host"] = window.location.hostname;
  return config;
});

export default api;
