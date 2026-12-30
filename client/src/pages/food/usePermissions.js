// client/src/pages/food/usePermissions.js
// Loads the logged-in user's permissions from /api/rbac/my-permissions.
// If that call fails, it falls back to the role in the JWT so the page
// still behaves sensibly. The server must still enforce permissions.
import { useEffect, useState, useCallback } from 'react';
import api from '../../api';
import { getRole } from './useRole';

// ADJUST: the subject name used for food items in permissionCatalog.js
export const ITEM_SUBJECT = 'workspace';

const FALLBACK = {
  admin: ['*:*'],
  manager: [`${ITEM_SUBJECT}:read`, `${ITEM_SUBJECT}:create`, `${ITEM_SUBJECT}:update`],
  viewer: [`${ITEM_SUBJECT}:read`],
};

// Accepts "subject:action:resource" strings or {subject, action, resource}.
function normalize(p) {
  if (typeof p === 'string') {
    const [s, a, r = '*'] = p.split(':');
    return { s, a, r };
  }
  if (p && typeof p === 'object') {
    return { s: p.subject, a: p.action, r: p.resource || '*' };
  }
  return null;
}

function matches(list, subject, action) {
  return list.some(
    (p) => (p.s === '*' || p.s === subject) && (p.a === '*' || p.a === action)
  );
}

export default function usePermissions() {
  const [permissions, setPermissions] = useState([]);
  const [role, setRole] = useState(getRole());
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState('none'); // 'api' or 'fallback'

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await api.get('/rbac/my-permissions');
        const data = res.data || {};
        const raw = Array.isArray(data) ? data : data.permissions || [];
        if (cancelled) return;
        setPermissions(raw.map(normalize).filter(Boolean));
        if (data.role) setRole(String(data.role).toLowerCase());
        setSource('api');
      } catch (err) {
        if (cancelled) return;
        const r = String(getRole() || 'viewer').toLowerCase();
        setRole(r);
        setPermissions((FALLBACK[r] || FALLBACK.viewer).map(normalize));
        setSource('fallback');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const can = useCallback(
    (subject, action) => matches(permissions, subject, action),
    [permissions]
  );

  return { role, permissions, can, loading, source };
}