# Food Module Test Checklist

Owner: Priya | Branch: `sathyappriyacs`
Tenants: swiggy, zomato | Password for seeded users: `Test@123`

Tick each box only after you have seen the result yourself.

## 1. Setup

- [ ] MongoDB is running (Compass connects to `127.0.0.1:27017`)
- [ ] `server/.env` has `MASTER_DB_URI`, `JWT_SECRET`, `PORT`
- [ ] Hosts file has `swiggy.localhost` and `zomato.localhost`
- [ ] `node scripts/seedTenants.js` ran without errors
- [ ] `node scripts/seedFoodData.js` ran without errors
- [ ] `node server.js` prints "MasterDB connected successfully."

## 2. Data isolation

- [ ] `node scripts/verifyFoodIsolation.js` prints `FOOD TENANT ISOLATION OK`
- [ ] Compass: `tenant_swiggy.workspaceitems` has 10 documents
- [ ] Compass: `tenant_zomato.workspaceitems` has 10 documents
- [ ] No `#ZM-` titles inside `tenant_swiggy`
- [ ] No `#SW-` titles inside `tenant_zomato`
- [ ] `tenant_pw` and `tenant_nykaa` contain no Food items

## 3. Authentication

| Test | Expected | Result |
|------|----------|--------|
| Login `admin@swiggy.com` with the right password | 200 and a token | |
| Login with a wrong password | 401 | |
| Login `manager@swiggy.com` | 200 and a token | |
| `GET /api/auth/me` with the admin token | admin user, no password field | |
| Swiggy token used on `pw.localhost` | rejected (401/403/404) | |
| Request without a token | 401 or 403 | |

## 4. Dashboard (browser)

- [ ] Admin login reaches the Food dashboard
- [ ] Summary cards show live numbers, with no "Showing mock data" bar
- [ ] The live order / SLA feed lists the seeded orders
- [ ] A delayed order shows the `breached` SLA badge
- [ ] A cancelled order is not counted in today's sales
- [ ] Browser console shows no red errors

## 5. Create form

- [ ] Empty name shows "Please enter a name." with no network call
- [ ] A negative amount shows a validation message
- [ ] A valid item shows a green "was added" message
- [ ] The feed refreshes and shows the new item
- [ ] Compass shows the item in `tenant_swiggy` only

## 6. Status toggle and roles

- [ ] Admin sees a status dropdown on each live row
- [ ] Changing the status saves and the row refreshes
- [ ] Manager sees plain text, not a dropdown
- [ ] A manager PATCH sent directly to the API returns 403
- [ ] An invalid status value is rejected by the server

## 7. Clean up after testing

- [ ] Delete test items such as `E2E-TEST Paneer Roll` in Compass
- [ ] Delete `server/call.ps1` and `server/tmp-test-factories.js`
- [ ] `git status` shows no `.env` or test helper files

## 8. Result summary

Date tested: ____________

Passed: ____ / ____

Blocked by teammates (list what and who): ______________________________

Bugs found (file, what happened): ______________________________