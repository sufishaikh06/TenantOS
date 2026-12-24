# Tenant switcher / logout cleanup and responsive brand headers

## Session cleanup
- `api.js` clears authentication, tenant, selected-domain, and active-subdomain storage together.
- `logoutTenantSession()` is the shared logout helper and returns the user to `/select-domain`.
- The Axios request interceptor compares the current tenant host with the tenant stored at login. A mismatch clears the old session before an authorization token can be sent.
- Selecting a different business domain clears the previous domain's session.
- The shared workspace header and Domain Selection header expose logout when a session exists.

## Responsive header polish
- Login header controls wrap cleanly on small screens.
- Domain Selection header label, logout, and theme controls wrap cleanly and have visible focus/hover states.
- Branding Settings spacing, title sizing, and form/preview columns adapt to narrow screens.
- The shared workspace header includes the TenantOS logo, responsive navigation, theme toggle, and logout action.

## Test checklist
1. Log in, use Log out, and confirm the app returns to `/select-domain`.
2. Choose a different business domain and confirm the previous login session is cleared.
3. Visit a tenant subdomain different from the subdomain saved with the current login; the old token must not be reused.
4. Check Login, Domain Selection, and Branding Settings at desktop and mobile widths (e.g. 390px).
