# Branding save and theme refresh

- BrandingSettingsPage saves `logoUrl` and `theme.primaryColor` using the existing `PATCH /api/tenant/branding` endpoint.
- After a successful PATCH, it calls `refreshTenantTheme()` from ThemeContext.
- ThemeContext re-fetches `GET /api/tenant/public-config`, updates the shared brand state, and reapplies CSS variables through its existing theme effect.
- No new backend endpoint or database schema change is required.

## Test
1. Log in to a tenant account.
2. Open `/dashboard/education/settings/branding` (change domain if needed).
3. Change the logo URL and primary color.
4. Click Save Branding.
5. Confirm the success message says the workspace theme has been refreshed.
6. Navigate to another page and confirm the CSS primary color has updated.
7. Refresh the page and confirm saved values are loaded from the public-config API.
