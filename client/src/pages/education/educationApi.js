import { getAuthToken, getStoredTenantSubdomain, getTenantSubdomain } from "../../api";
import { EDUCATION_TENANTS } from "./educationMockData";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

function workspaceItemsUrl() {
  const base = String(API_BASE_URL).replace(/\/$/, "");
  return base.endsWith("/api") ? `${base}/workspace/items` : `${base}/api/workspace/items`;
}

function apiUrl(path) {
  const base = String(API_BASE_URL).replace(/\/$/, "");
  return base.endsWith("/api") ? `${base}${path}` : `${base}/api${path}`;
}

async function apiFetch(path, options = {}) {
  const subdomain = getTenantSubdomain() || getStoredTenantSubdomain() || options.subdomain || "";
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (subdomain) headers["x-tenant-subdomain"] = subdomain;
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(apiUrl(path), { ...options, headers });
}

function permissionMatches(rule, subject, action, resource) {
  if (!rule) return false;
  const matches = (actual, required) => actual === "*" || actual === required;
  return matches(String(rule.subject || "").toLowerCase(), subject)
    && (String(rule.action || "").toLowerCase() === "manage" || matches(String(rule.action || "").toLowerCase(), action))
    && matches(String(rule.resource || "*").toLowerCase(), resource);
}

export function hasEduPermission(permissions, subject, action, resource = "*") {
  if (!Array.isArray(permissions)) return false;
  const normalizedSubject = String(subject || "").toLowerCase();
  const normalizedAction = String(action || "").toLowerCase();
  const normalizedResource = String(resource || "*").toLowerCase();
  if (permissions.some((rule) => permissionMatches(rule, normalizedSubject, normalizedAction, normalizedResource))) return true;
  const educationRules = permissions.filter((rule) => String(rule?.subject || "").toLowerCase() === "education");
  return educationRules.length === 0
    && permissions.some((rule) => permissionMatches(rule, "workspace", normalizedAction, normalizedResource));
}

export async function fetchMyPermissions() {
  const response = await apiFetch("/rbac/my-permissions");
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || `Permissions API returned ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

function fallback(subdomain, reason) {
  const demo = EDUCATION_TENANTS[subdomain] || EDUCATION_TENANTS.pw;
  return {
    source: "fallback",
    reason,
    batches: [...demo.batches],
    faculty: [...demo.faculty],
    kpis: { ...demo.kpis },
  };
}

function emptyLiveWorkspace(payload) {
  return {
    source: "live",
    reason: "Connected to the workspace API; no Education records have been created yet.",
    batches: [],
    faculty: [],
    kpis: normalizeKpis([], [], [], payload),
  };
}

function unwrapRecords(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  return [];
}

function metadata(record) {
  return [record.itemType, record.category, record.type, record.kind]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());
}

function isEducationRecord(record) {
  return !record.domain || String(record.domain).toLowerCase() === "education";
}

function isBatch(record) {
  const types = metadata(record);
  return types.some((type) => type.includes("batch") || type.includes("cohort"))
    || (!types.length && (record.examCategory || record.leadFaculty || record.capacity));
}

function isFaculty(record) {
  const types = metadata(record);
  return types.some((type) => type.includes("faculty") || type.includes("teacher") || type.includes("instructor"))
    || (!types.length && (record.subject || record.weeklyHours || record.maxHours));
}

function normalizeBatch(record, index) {
  return {
    id: record.id || record._id || `education-batch-${index}`,
    name: record.name || record.title || "Untitled batch",
    examCategory: record.examCategory || record.exam || record.category || "General",
    leadFaculty: record.leadFaculty || record.faculty || record.instructor || "Unassigned",
    schedule: record.schedule || record.timing || "Schedule not set",
    enrolled: Number(record.enrolled ?? record.enrollment ?? record.students ?? 0),
    capacity: Number(record.capacity ?? record.seatCapacity ?? 1) || 1,
    status: record.status || "Upcoming",
  };
}

function normalizeFaculty(record, index) {
  return {
    id: record.id || record._id || `education-faculty-${index}`,
    name: record.name || record.fullName || "Unnamed faculty",
    subject: record.subject || record.specialization || "General",
    assignedBatches: Number(record.assignedBatches ?? record.batches ?? 0),
    weeklyHours: Number(record.weeklyHours ?? record.hours ?? 0),
    maxHours: Number(record.maxHours ?? record.capacityHours ?? 1) || 1,
    rating: Number(record.rating ?? 0),
    status: record.status || "Active",
  };
}

function normalizeKpis(records, batches, faculty, payload) {
  const sourceKpis = payload?.kpis || payload?.data?.kpis || {};
  const attendance = records.find((record) => record.avgAttendance != null || record.attendance != null);
  return {
    activeBatches: batches.filter((batch) => ["Live", "Active"].includes(batch.status)).length,
    totalStudents: batches.reduce((total, batch) => total + batch.enrolled, 0),
    activeFaculty: faculty.filter((member) => !["On Leave", "Inactive"].includes(member.status)).length,
    avgAttendance: sourceKpis.avgAttendance
      || attendance?.avgAttendance
      || attendance?.attendance
      || "0%",
  };
}

export async function fetchEducationWorkspace(subdomain, options = {}) {
  try {
    subdomain = subdomain || getTenantSubdomain() || getStoredTenantSubdomain();
    if (!subdomain) {
      const error = new Error("Tenant subdomain is required.");
      error.status = 400;
      throw error;
    }
    const headers = { "Content-Type": "application/json", "x-tenant-subdomain": subdomain };
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(workspaceItemsUrl(), {
      method: "GET",
      headers,
      signal: options.signal,
    });
    if (!response.ok) {
      if ([401, 403, 404].includes(response.status)) {
        const error = new Error(`Workspace API returned ${response.status}`);
        error.status = response.status;
        throw error;
      }
      return fallback(subdomain, `Workspace API returned ${response.status} — showing demo dataset`);
    }

    const payload = await response.json();
    const records = unwrapRecords(payload).filter(isEducationRecord);
    const batches = records.filter(isBatch).map(normalizeBatch);
    const faculty = records.filter(isFaculty).map(normalizeFaculty);
    if (!batches.length && !faculty.length) return emptyLiveWorkspace(payload);

    return {
      source: "live",
      batches,
      faculty,
      kpis: normalizeKpis(records, batches, faculty, payload),
    };
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    if (error?.status) throw error;
    return fallback(subdomain, "Backend offline or unreachable — showing demo dataset");
  }
}

export async function createEducationBatch(subdomain, batchInput) {
  subdomain = subdomain || getTenantSubdomain() || getStoredTenantSubdomain();
  if (!subdomain) return { ok: false, error: "Tenant subdomain is required." };
  const batch = {
    ...batchInput,
    id: batchInput.id || `education-${subdomain}-${Date.now()}`,
    enrolled: Number(batchInput.enrolled) || 0,
    capacity: Number(batchInput.capacity) || 1,
  };

  try {
    const headers = { "Content-Type": "application/json", "x-tenant-subdomain": subdomain };
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(workspaceItemsUrl(), {
      method: "POST",
      headers,
      body: JSON.stringify({ domain: "education", itemType: "batch", ...batch }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: payload.message || `Workspace API returned ${response.status}`, batch };
    }
    return { ok: true, batch: normalizeBatch(payload.data || payload.item || payload, 0), source: "live" };
  } catch (error) {
    return { ok: false, error: error.message || "Unable to save the batch", batch };
  }
}

export async function updateEducationBatch(subdomain, id, patch) {
  const response = await apiFetch(`/workspace/items/${encodeURIComponent(id)}`, { method: "PATCH", subdomain, body: JSON.stringify(patch) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: payload.message || `Workspace API returned ${response.status}` };
  return { ok: true, batch: normalizeBatch(payload.data || payload.item || payload, 0) };
}

export async function deleteEducationBatch(subdomain, id) {
  const response = await apiFetch(`/workspace/items/${encodeURIComponent(id)}`, { method: "DELETE", subdomain });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: payload.message || `Workspace API returned ${response.status}` };
  return { ok: true };
}
