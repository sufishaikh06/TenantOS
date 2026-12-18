# TenantOS: tenant provisioning and dynamic branding fix

This update keeps the existing UI and adds tenant workspace provisioning to the current account flow.

## What changed
- A verified signup now creates its tenant workspace record in the master database before the account is activated.
- Existing verified accounts are safely backfilled at successful login if their tenant record is missing.
- `server/scripts/provisionExistingTenants.js` can provision all already-active accounts without creating duplicate tenant records.
- Tenant database names are derived from the account subdomain (`tenant_<subdomain>`). The tenant DB URI is built from `TENANT_DB_BASE_URI`, falling back to `MASTER_DB_URI`.
- Tenant domain values are converted to the `Tenant` model's expected enum (`Food`, `Cosmetics`, `Education`).
- The frontend fetches `/api/tenant/public-config` and applies tenant CSS variables. On localhost it uses the tenant returned by login, so local development can test branding without configuring wildcard subdomains.
- The existing blue brand palette remains the fallback.

## Required server environment
Create `server/.env` locally (never commit it):

```env
PORT=5000
MASTER_DB_URI=your_master_mongodb_atlas_uri
TENANT_DB_BASE_URI=your_mongodb_atlas_cluster_uri
JWT_SECRET=your_long_random_secret
```

`TENANT_DB_BASE_URI` may be the same Atlas cluster URI as `MASTER_DB_URI`. It is used to create a separate database per tenant. Ensure the Atlas database user has permission to create/read/write databases and the IP access list allows the machine running the backend.

## Provision existing active accounts
From the project root:

```powershell
cd server
npm install
npm run tenants:provision
npm run dev
```

The script checks accounts where `isEmailVerified` is true and `registrationStatus` is `active`, then creates only missing tenant records. It does not delete or overwrite existing tenant branding.

For a new registration, the workspace is created during demo OTP verification. If provisioning fails, the account remains pending and the API returns an error that can be used to troubleshoot the configuration.

## Start frontend
In a second terminal:

```powershell
cd client
npm install
npm run dev
```

## Verify
1. Run the existing-account provisioning command once.
2. Check Atlas: the master database should contain a tenant document for the account subdomain.
3. Test the API (replace `your-subdomain` with the actual account subdomain):

```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/tenant/public-config" -Headers @{"x-tenant-subdomain"="your-subdomain"}
```

4. Log in through the frontend. The response stores the tenant subdomain and ThemeContext fetches the public config.
5. In browser DevTools, inspect the `<html>` element and check `--color-primary`, `--color-primary-hover`, and `--color-accent`.

## Important notes
- Do not share or commit `.env`.
- The demo OTP endpoint accepts any six digits and is for demonstration only, not production email verification.
- The tenant record stores a separate database URI, but this update does not migrate existing account data into tenant databases or add tenant database collections. It provisions the workspace metadata and connection configuration required by the existing resolver.
- Google authentication remains a separate, unconfigured feature.
