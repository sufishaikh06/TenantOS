# Login tenant-link recovery

## Root cause found
The MongoDB account document shared for the affected account contains:
- `email`, `domain`, `subdomain`
- `isEmailVerified: true`
- `registrationStatus: active`
- `role: admin`
- no visible `tenantId`

The login and demo-verification handlers previously looked up a tenant only by:
`{ _id: account.tenantId, subdomain: account.subdomain, isActive: true }`.
For a legacy account with a missing `tenantId`, that lookup can never match, producing the reported 400 response.

## Fix
`server/routes/authRoutes.js` now uses `resolveAccountTenant(account)` in both login and demo OTP verification:
- If `tenantId` exists, it still requires an exact `_id + subdomain + active` match.
- If `tenantId` is missing, it resolves an active tenant by the account's exact subdomain, then independently verifies that the tenant's business domain matches the account's domain.
- Only after both checks pass does it save the missing `tenantId` onto the account.
- It does not attach an account based on email or subdomain alone, and it does not override a populated but stale `tenantId`.

This allows the existing verified account to be repaired on its next successful login while keeping tenant isolation checks in place.

## Validation
- `node --check` passed for all 35 server JavaScript files.
- ZIP archive integrity checked after packaging.
- Runtime login still needs to be verified against the user's connected MongoDB data. The active tenant document must have subdomain `mkd2-maryam` and domain `Education` (or equivalent normalized value).
