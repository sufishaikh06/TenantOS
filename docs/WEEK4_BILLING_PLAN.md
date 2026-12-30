# TenantOS Week 4 Plan: Usage & Billing

## Deliverables
- Add a MasterDB `UsageLog` schema keyed by tenant, account, endpoint, method, status, and measured units.
- Add authenticated middleware that records per-tenant API usage without logging secrets, credentials, or raw database URIs.
- Add a scheduled aggregation job (using the approved scheduler, such as `node-cron`) for daily and monthly tenant usage totals.
- Add Stripe test-mode metered billing endpoints for plans, usage summaries, checkout/customer portal handoff, and webhook reconciliation.
- Add a Usage & Billing frontend screen with tenant-scoped summaries, invoice/status display, and permission-hidden navigation links.

## Security and acceptance criteria
- Every usage query and mutation is scoped by the resolved tenant ID.
- Billing and usage endpoints enforce `billing:read`, `billing:manage`, or `usage:read` permissions.
- Webhook signatures are verified before any billing state changes.
- Logs and API responses never expose secrets, credentials, raw `dbUri` values, or payment secrets.
- Aggregations are idempotent and safe to rerun.
- Offline tests cover tenant isolation, permission denial, aggregation boundaries, and webhook rejection.
- Stripe integration tests use test-mode fixtures only.

## Ownership and rollout
- Backend: schema, middleware, aggregation, billing routes, and webhook handling.
- Frontend: Usage & Billing screen and permission-aware navigation.
- Verification: seed-safe fixtures, unit tests, live API smoke tests, build, and diff checks.
