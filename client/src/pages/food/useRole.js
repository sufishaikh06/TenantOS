// client/src/pages/food/useRole.js
// Reads the logged-in user's role from the JWT stored by the login page.
// This only controls what the UI shows. The server must still check the role.

// ADJUST: use the key your LoginPage saves the token under.
const TOKEN_KEYS = ['tenantos-token', 'token', 'authToken', 'jwt'];

export function getToken() {
  for (const key of TOKEN_KEYS) {
    const value = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (value) return value;
  }
  return '';
}

export function getRole() {
  try {
    const token = getToken();
    if (!token) return null;
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return null;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return payload.role || null;
  } catch (err) {
    return null;
  }
}

export function isAdmin() {
  return ['admin', 'owner', 'superadmin'].includes(String(getRole()).toLowerCase());
}
