# TenantOS Branding Settings

## What was added
- `client/src/pages/settings/BrandingSettingsPage.jsx`: logo URL input, live logo preview, HEX and color picker controls, live primary-color swatch and UI preview, and save action.
- Route: `/dashboard/:domain/settings/branding`.
- Dashboard header shortcut and Cosmetics sidebar shortcut to open Branding Settings.
- The page loads existing settings from `GET /api/tenant/public-config` and saves using the existing `PATCH /api/tenant/branding` endpoint.
- Login and demo-verification JWTs now include the `Admin` role required by the existing branding admin route.

## Run
From `client`:
```powershell
npm install
npm run dev
```
From `server`:
```powershell
npm install
npm run dev
```

Log out and log in again after updating the backend so the browser receives a new JWT with the Admin role.

## Open
After login, use the **Branding Settings** link in the dashboard header, or open:
`/dashboard/education/settings/branding`
(replace `education` with `food` or `cosmetics` as appropriate).

## Notes
- The save request requires a valid tenant JWT and the `x-tenant-subdomain` header.
- Logo URLs must be publicly accessible HTTP/HTTPS URLs or a same-origin path beginning with `/`.
- The backend model currently persists `theme.logoUrl` and `theme.primaryColor`; no new database fields or endpoints were introduced.
