// client/src/pages/food/useRole.js
// Reads the logged-in user's role from the JWT stored by the login page.
// This only controls what the UI shows. The server must still check the role.

// ADJUST: use the key your LoginPage saves the token under.
const TOKEN_KEYS = ['token', 'authToken', 'jwt'];

export function getToken() {
  for (const key of TOKEN_KEYS) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }
  return '';
}

export function getRole() {
  try {
    const token = getToken();
    if (!token) return null;
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return payload.role || null;
  } catch (err) {
    return null;
  }
}

export function isAdmin() {
  return String(getRole()).toLowerCase() === 'admin';
}