# Session-only tenant branding

- Branding is applied only in the active browser session.
- Primary brand colour is applied through shared CSS variables and global accent overrides.
- Uploaded logo replaces TenantOS logo in shared logo locations.
- Logout clears session branding and restores default TenantOS branding.
- Light/dark mode remains independently selectable.
- Branding is not written to the tenant database.

Test: login, select a colour and logo, apply, navigate/refresh, check all routes, toggle light/dark, logout, then verify the original blue theme and TenantOS logo return.
