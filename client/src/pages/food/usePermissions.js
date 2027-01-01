// Loads the logged-in user's permissions from /api/rbac/my-permissions.
// Falls back to the JWT role if that call fails. The server still enforces access.
import { useEffect, useState, useCallback } from "react";
import api from "../../api";
import { getRole } from "./useRole";

export const ITEM_SUBJECT = "workspace";

const FALLBACK = {
  admin: ["*:manage"],
  manager: [`${ITEM_SUBJECT}:read`, `${ITEM_SUBJECT}:create`],
  viewer: [`${ITEM_SUBJECT}:read`],
};

// Accepts "subject:action:resource" strings or {subject, action, resource}.
function normalize(p) {
  if (typeof p === "string") {
    const [s, a, r = "*"] = p.split(":");
    return { s, a, r };
  }
  if (p && typeof p === "object") {
    return { s: p.subject, a: p.action, r: p.resource || "*" };
  }
  return null;
}

function matches(list, subject, action) {
  const subjects = subject === ITEM_SUBJECT ? [ITEM_SUBJECT, "food"] : [subject];
  return list.some(
    (p) =>
      (p.s === "*" || subjects.includes(p.s)) &&
      (p.a === "*" || p.a === "manage" || p.a === action)
  );
}

export default function usePermissions() {
  const [permissions, setPermissions] = useState([]);
  const [role, setRole] = useState(getRole());
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState("none");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await api.get("/rbac/my-permissions");
        const data = res.data || {};
        const raw = Array.isArray(data)
          ? data
          : data.permissions || data.data?.permissions || [];
        if (cancelled) return;
        setPermissions(raw.map(normalize).filter(Boolean));
        if (data.role) setRole(String(data.role).toLowerCase());
        setSource("api");
      } catch (err) {
        if (cancelled) return;
        const r = String(getRole() || "viewer").toLowerCase();
        setRole(r);
        // A 403 means the server refused this role, so grant nothing.
        const fallback = err.response?.status === 403 ? [] : FALLBACK[r] || FALLBACK.viewer;
        setPermissions(fallback.map(normalize));
        setSource("fallback");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const can = useCallback(
    (subject, action) => matches(permissions, subject, action),
    [permissions]
  );

  return { role, permissions, can, loading, source };
}