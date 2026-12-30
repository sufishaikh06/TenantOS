# Branding Permission Guard and Responsive Polish

## Completed
1. Added `client/src/components/ForbiddenView.jsx`, a reusable theme-aware 403 view with a return link.
2. Protected both Branding Settings routes with `branding:update:*` using the shared PermissionContext.
3. Added a second permission check inside `BrandingSettingsPage.jsx`; the page waits for permission loading, renders the reusable 403 view when unauthorized, and guards save/restore handlers.
4. Updated `server/routes/tenantAdminRoutes.js` so `PATCH /api/tenant/branding` enforces `requirePermission('branding', 'update', '*')` instead of the old admin-only middleware. This keeps backend authorization aligned with the UI permission.
5. Reworked Branding Settings layout for small screens and desktop: stacked mobile form/preview, two-column desktop layout, responsive controls, logo preview, and clear validation/status messages.
6. Improved Role Matrix responsive spacing and horizontal matrix scrolling, plus mobile form layout.
7. Added a mobile card layout for User Management while retaining the desktop table.

## Files changed
- `client/src/components/ForbiddenView.jsx` (new)
- `client/src/App.jsx`
- `client/src/index.css`
- `client/src/pages/settings/BrandingSettingsPage.jsx`
- `client/src/pages/settings/RoleMatrixPage.jsx`
- `client/src/pages/settings/UserManagementPage.jsx`
- `server/routes/tenantAdminRoutes.js`

## Authorization behaviour
- The UI requires `branding:update:*`.
- The branding update API independently requires the same permission and returns HTTP 403 when the role does not have it.
- System Admin's wildcard `*:manage:*` permission satisfies the check; roles without branding update permission see the reusable Forbidden view.
