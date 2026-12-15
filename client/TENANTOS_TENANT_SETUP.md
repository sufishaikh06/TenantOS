# TenantOS: Subdomain Detection and Shared Theme

## What was added
- `src/api.js`: Axios client that detects a tenant subdomain and sends
  `X-Tenant-Subdomain` and `X-Tenant-Host` headers with API requests.
- `src/context/ThemeContext.jsx`: shared tenant/theme context.
- `src/App.jsx`: wraps the routed app in `ThemeProvider`.
- `src/index.css`: makes Arial (the landing-page font) the global font.
- `src/pages/public/LandingPage.css`: uses the same global font variable.

## Step 1 — Install dependencies
Open a terminal in the `client` folder and run:

```bash
npm install
```

## Step 2 — Configure the API
Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to your backend URL.
Restart the Vite server after changing `.env`.

## Step 3 — Understand the tenant header
For `food.tenantos.com`, the API client sends:

```http
X-Tenant-Subdomain: food
X-Tenant-Host: food.tenantos.com
```

For local testing, use `food.localhost:5173` (if your local DNS/browser setup
supports it), or set `VITE_DEFAULT_TENANT=food` in `.env`.

The current `/login/food` route is also recognized by `ThemeContext` for
display/theme context, but the API subdomain header is intentionally based on
the hostname (or the optional `VITE_DEFAULT_TENANT` development setting).

## Step 4 — Use the API client
Import the shared client in any page/service:

```js
import api from "../api.js";

const response = await api.get("/health");
```

Adjust the relative import path based on the file location. Do not create a new
Axios instance in every page.

## Step 5 — Use tenant context in a component
```jsx
import { useTheme } from "../context/ThemeContext.jsx";

function Example() {
  const { tenant, isTenantResolved, theme } = useTheme();

  return <p>{tenant || "Public workspace"}</p>;
}
```

## Step 6 — Start the frontend
```bash
npm run dev
```

## Important backend note
The frontend only sends the tenant header. The backend must read
`req.headers["x-tenant-subdomain"]`, validate the tenant against its database,
and enforce tenant isolation. Never trust the header alone for authorization
or data isolation. Production subdomain routing and wildcard DNS/SSL must also
be configured on the hosting platform.
