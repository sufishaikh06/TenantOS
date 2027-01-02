# Signup organization discovery troubleshooting

The signup page loads organizations from `GET /api/tenant/public-list?domain=education`. This endpoint queries the `tenants` collection on the MongoDB connection configured by `MASTER_DB_URI`. It does not scan tenant databases such as `tenant_mkd2_maryam` or `tenant_hoorain_hoorain`.

## Local checks

1. Start the backend from `server` using `npm run dev`. Confirm it prints `MasterDB connected successfully.` and `TenantOS server running on port 5000`.
2. Open `http://127.0.0.1:5000/api/health`. `masterDbState` should be `1`; `masterDbName` shows the database selected by `MASTER_DB_URI`.
3. Open `http://127.0.0.1:5000/api/tenant/public-list?domain=education`. The response should contain `success: true` and a `tenants` array.
4. If `tenants` is empty, add or restore the organization record in the MasterDB `tenants` collection. A tenant database by itself is not a public organization registry record.
5. The Vite proxy now targets `127.0.0.1:5000` to avoid localhost IPv4/IPv6 resolution mismatches on some Windows setups. Restart Vite after changing its config.

Never paste or share the full `MASTER_DB_URI`; it contains database credentials.
