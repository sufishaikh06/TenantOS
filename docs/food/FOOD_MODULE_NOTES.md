# Food Module Notes (Priya, Week 2)

Branch: `sathyappriyacs`
Area: `server/models/tenant/`, `server/scripts/`, `client/src/pages/food/`

This page explains how the Food tenant (Swiggy, Zomato) works in TenantOS and
how to run and check it locally.

## 1. How tenant data is isolated

Every company has its own database. A request is matched to a tenant by its
subdomain (for example `swiggy.localhost`), and the resolver sets
`req.tenantDb`, a connection to that tenant's database.

| Tenant  | Database        |
|---------|-----------------|
| swiggy  | `tenant_swiggy` |
| zomato  | `tenant_zomato` |

Models are factories, so they are always built on the tenant's connection:

```js
const { getModels } = require('../models/tenant');
const { User, WorkspaceItem } = getModels(req.tenantDb);
```

`getModels` throws a clear error if `req.tenantDb` is missing, so data can
never be saved to the wrong database by accident.

## 2. Files in the Food module

| File | Purpose |
|------|---------|
| `server/models/tenant/index.js` | `getModels(conn)` entry point |
| `server/models/tenant/verifyModels.js` | Checks each model is bound to its own DB |
| `server/scripts/seedFoodData.js` | Seeds 10 items per Food tenant, plus an admin and a manager |
| `server/scripts/verifyFoodIsolation.js` | Confirms Swiggy data never appears in other tenants |
| `server/scripts/testFoodFlow.js` | End-to-end check: login, read, create, update, roles |
| `client/src/pages/food/foodMetrics.js` | Pure helpers: revenue, on-time %, SLA state |
| `client/src/pages/food/useFoodData.js` | Hook that loads live items from the API |
| `client/src/pages/food/AddFoodItemForm.jsx` | Form to create a restaurant or delivery item |
| `client/src/pages/food/StatusToggle.jsx` | Admin-only status dropdown (PATCH) |
| `client/src/pages/food/useRole.js` | Reads the user's role from the JWT |
| `client/src/pages/food/FoodDashboard.jsx` | The dashboard page |

## 3. Roles

- **admin**: can create items and change their status.
- **manager**: can view data, sees status as plain text, and must belong to an
  outlet (`outletId` is required for managers).

Hiding the dropdown in the UI is only a convenience. The server must also
return `403` when a manager tries to PATCH an item.

## 4. Running it locally

1. Make sure MongoDB is running and `server/.env` has `MASTER_DB_URI`,
   `JWT_SECRET` and `PORT`.
2. Add the tenant names to the Windows hosts file (as Administrator):
   `127.0.0.1 swiggy.localhost pw.localhost unacademy.localhost nykaa.localhost`
3. From the `server` folder:

```powershell
node scripts/seedTenants.js
node scripts/seedFoodData.js
node scripts/verifyFoodIsolation.js
node server.js
```

4. In a second terminal, run the end-to-end check:

```powershell
node scripts/testFoodFlow.js
```

5. Start the client from the `client` folder with `npm run dev`.

## 5. Seeded logins

Password for all of them is `Test@123`.

- `admin@swiggy.com`, `manager@swiggy.com`
- `admin@zomato.com`, `manager@zomato.com`

## 6. Known issues and lessons

- `Cannot find module '../models/tenant'` means `index.js` was never committed.
- `No active tenant workspace found` means the tenant is missing from the
  master database, so run `seedTenants.js`.
- Functions pasted into one PowerShell window do not exist in a new window.
- Add files to Git by name. Avoid `git add .` so local files such as `.env`
  and test helpers are never committed.