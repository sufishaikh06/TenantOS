# TenantOS signup flow (demo OTP)

## Frontend
- `GET STARTED` opens `/signup`.
- Step 1 collects company name, company email, business domain and password.
- Step 1 sends `POST /api/auth/register`; details are stored in the master database as a pending account.
- Step 2 accepts any six numeric digits and sends `POST /api/auth/verify-demo-otp`.
- Step 3 confirms account creation and continues to `/select-domain`.
- Existing login uses `POST /api/auth/login` and checks the same registered master account and selected business domain.

## Backend configuration
Set `MASTER_DB_URI` and a strong `JWT_SECRET` in `server/.env`. The server must be running on port 5000. During Vite development, `/api` is proxied to `http://localhost:5000`.

## Demo-only OTP warning
`POST /api/auth/verify-demo-otp` intentionally accepts any six-digit numeric value. It does not send email and is not suitable for production. Replace it with generated, expiring, single-use OTPs delivered through a verified email provider before deployment.

## Tenant provisioning boundary
This implementation stores company accounts and their selected business category in the master database and issues a JWT with the account/subdomain/business-domain claims. It does not create a tenant database or a `Tenant` master record with a tenant-specific `dbUri`. Tenant-isolated workspace APIs therefore still require the project's tenant provisioning flow before they can serve real tenant data. The existing dashboard routes can be opened for UI demonstration.
