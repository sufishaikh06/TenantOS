# TenantOS Frontend UI Update

This update keeps the existing React/Vite project structure and refreshes the public landing page, domain selection page, and three domain login experiences.

## Included domain illustrations
The supplied illustrations are copied into `public/` and referenced locally:
- `food-domain.png`
- `cosmetic-domain.png`
- `education-domain.png`

The TenantOS logo remains at `public/tenantos-logo.png`.

## Run locally
From this `client` directory:

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

## Routes
- `/` — landing page
- `/select-domain` — choose Food, Cosmetic, or Education
- `/login/food`
- `/login/cosmetics`
- `/login/education`

Login currently performs client-side form validation only. Connect the submit, password-reset, and Google sign-in handlers to the project's authentication service before production use.
