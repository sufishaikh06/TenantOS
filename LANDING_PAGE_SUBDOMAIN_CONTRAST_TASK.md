# Landing page contrast fallback and invalid-subdomain handling

## Implemented in `client/src/pages/public/LandingPage.jsx`
- Validates a detected tenant subdomain through the existing `GET /api/tenant/public-config` endpoint.
- Shows a dedicated invalid-workspace screen for unknown/inactive subdomains (HTTP 400/404).
- Shows a separate retry screen if the API is temporarily unavailable, rather than incorrectly claiming the tenant does not exist.
- Calculates WCAG contrast against a white surface for the active theme primary color. If contrast is below 4.5:1 or the color is invalid, it uses the TenantOS navy fallback `#223A5E`.
- Keeps the existing landing page layout and animation unchanged for the root domain and valid tenant domains.

## Test
1. Start the backend and frontend.
2. Open `http://localhost:5173/` — the normal landing page should appear.
3. Open `http://invalidtenant.localhost:5173/` — the invalid workspace screen should appear if the backend is reachable and no active tenant has that subdomain.
4. Open a valid tenant subdomain using the same `.localhost` format — the normal landing page should appear.
5. If the API is stopped, the subdomain screen should say the workspace could not be verified and offer Try again.
