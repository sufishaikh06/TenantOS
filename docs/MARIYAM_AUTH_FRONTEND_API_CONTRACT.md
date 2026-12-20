# Mariyam – Frontend Authentication Integration Contract

This document records the frontend request/response contract required by the LoginPage integration.
It does not implement the backend endpoint. The current server repository does not yet register
`POST /api/auth/login`; the backend owner must implement that route before a real login can succeed.

## Endpoint

`POST /api/auth/login`

The client Axios base URL is configured by `VITE_API_BASE_URL` (for example,
`http://localhost:5000/api`), so the frontend calls `api.post('/auth/login', body)`.

## Request JSON

```json
{
  "email": "user@company.com",
  "password": "user-password",
  "domain": "food"
}
```

`domain` is the selected business category and must be one of `food`, `cosmetics`, or `education`.
It is NOT a tenant subdomain. The backend should locate the user/account, identify its actual
tenant, and verify that the user's tenant belongs to the selected business category. Do not
use `food`, `cosmetics`, or `education` as the tenant database/subdomain identifier.

The frontend intentionally does not send `X-Tenant-Subdomain` or an old bearer token on this
login request, because the backend is expected to identify the tenant from the account.

## Successful response JSON

```json
{
  "success": true,
  "token": "<tenant-scoped-jwt>",
  "user": {
    "id": "<user-id>",
    "name": "User Name",
    "email": "user@company.com",
    "role": "Admin"
  },
  "tenant": {
    "name": "Company Name",
    "subdomain": "company",
    "domain": "Food"
  }
}
```

The frontend also accepts `accessToken` in place of `token`, or the same fields nested under
`data`. The JWT must include the verified tenant identity and user identity; backend middleware
must validate the tenant claim on subsequent protected requests.

## Error responses

Return JSON in the form `{ "success": false, "message": "Readable error message" }`.
Recommended statuses:
- `400`: missing/invalid input
- `401`: invalid email or password
- `403`: account is not allowed in the selected business category or is inactive
- `404`: account/tenant not found (avoid revealing sensitive account existence details where possible)
- `500`: unexpected server error

## Frontend behavior implemented

- Domain selection stores the selected business category and navigates to `/login/:domain`.
- Login validates the email/password fields and sends the request to the endpoint above.
- On success, it stores the JWT in `localStorage` when Remember me is selected, otherwise
  in `sessionStorage`; user and tenant metadata are stored alongside it when provided.
- Subsequent API calls attach `Authorization: Bearer <token>`.
- Login requests do not send the category as a tenant subdomain header.
- The existing login UI, domain imagery, theme toggle, and dashboard destinations are preserved.

## Backend dependency

The current `server/server.js` only exposes health and tenant public-config routes. The backend
team member implementing authentication must add the login route/controller and tenant-scoped
user lookup/password verification/JWT signing. Do not add a second route or duplicate auth
implementation in the frontend branch.
