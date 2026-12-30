import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchMyPermissions, getAuthToken, hasPermission as checkPermission } from "../api.js";

const PermissionContext = createContext(null);

export function PermissionProvider({ children }) {
  const [permissions, setPermissions] = useState([]);
  const [role, setRole] = useState("");
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(Boolean(getAuthToken()));
  const [error, setError] = useState("");

  const refreshPermissions = useCallback(async () => {
    if (!getAuthToken()) {
      setPermissions([]);
      setRole("");
      setSource("");
      setLoading(false);
      setError("");
      return [];
    }
    setLoading(true);
    try {
      const result = await fetchMyPermissions();
      const next = Array.isArray(result.permissions) ? result.permissions : [];
      setPermissions(next);
      setRole(result.role || "");
      setSource(result.source || "");
      setError("");
      return next;
    } catch (err) {
      setPermissions([]);
      setError(err.response?.data?.message || "Could not load your workspace permissions.");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPermissions();
    const handleAuth = () => refreshPermissions();
    const handleReset = () => {
      setPermissions([]);
      setRole("");
      setSource("");
      setError("");
      setLoading(false);
    };
    window.addEventListener("tenantos:auth-updated", handleAuth);
    window.addEventListener("tenantos:branding-reset", handleReset);
    return () => {
      window.removeEventListener("tenantos:auth-updated", handleAuth);
      window.removeEventListener("tenantos:branding-reset", handleReset);
    };
  }, [refreshPermissions]);

  const hasPermission = useCallback(
    (subject, action, resource = "*") => checkPermission(permissions, subject, action, resource),
    [permissions]
  );

  const value = useMemo(() => ({
    permissions, role, source, loading, error, hasPermission, refreshPermissions,
  }), [permissions, role, source, loading, error, hasPermission, refreshPermissions]);

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

export function usePermissions() {
  const value = useContext(PermissionContext);
  if (!value) throw new Error("usePermissions must be used inside PermissionProvider.");
  return value;
}
