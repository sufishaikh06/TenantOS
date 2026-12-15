# TenantOS client — corrected frontend

## What was corrected
- Repaired the broken import in `src/App.jsx` (a literal `\n` had been pasted into the import line).
- Repaired the login-route regular expression in `src/api.js`.
- Kept one shared font family (Arial, Helvetica, sans-serif) across landing, domain selection and login pages.
- Added the three supplied transparent domain illustrations under `public/domain-images/`.
- Replaced remote domain images with the supplied local images in the landing page, domain selector and domain-specific login pages.
- Removed domain emojis/icons from the landing workspace cards so the illustrations are the visual focus.
- Rebuilt the login page password visibility control so the button toggles `password` ↔ `text` correctly.
- Added a broad, animated ocean-wave background and responsive login layout.
- Corrected image and logo class names and made the domain selector responsive.

## Run locally
1. Open this `client` folder in VS Code.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env` if you need to configure the backend URL.
5. Run `npm run dev`.
6. Open the Vite URL shown in the terminal.

## Tenant routing
- Domain selection navigates to `/login/food`, `/login/cosmetics` or `/login/education`.
- `api.js` adds `X-Tenant-Subdomain` and `X-Tenant-Host` request headers.
- For local subdomain testing, use a host such as `food.localhost:5173`. Normal `localhost:5173` uses the route-based tenant detection.
- Set `VITE_API_BASE_URL` to the backend API base URL. The default is `/api`.

## Important backend note
The login form currently performs frontend validation only. It does not authenticate a real user until your backend authentication endpoint / OAuth configuration is connected. The dashboard routes are placeholders in this frontend.

## Build
Run `npm run build` after `npm install` to create the production build in `dist/`.
