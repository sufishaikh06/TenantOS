# Billing & Usage UI implementation

## Frontend
- `client/src/api.js` exports `fetchBillingUsage(params)`, `getBillingUsage`, and `fetchBillingSummary`.
- `client/src/pages/settings/BillingUsagePage.jsx` displays the current plan, quota progress, usage summary cards, a 14-day daily request chart, synced/unsynced usage, and quota warning/overage alerts.
- The page is available at `/dashboard/:domain/settings/billing` and is shown in workspace navigation when the current user has `billing:read`.

## API
- `GET /api/billing/usage` is tenant-scoped and requires authentication plus `billing:read`.
- The endpoint reads the tenant's `Subscription` and `UsageLog` records from MasterDB.
- Response fields include plan details, monthly quota, current-period totals, synced and unsynced units, daily request totals, and quota warning/overage state.

## Notes
- If a tenant has no Subscription document yet, the endpoint uses the existing free-plan quota default.
- Synced/unsynced figures reflect the `UsageLog.syncedToStripe` field; they do not imply Stripe billing has been configured or that an invoice has been created.
