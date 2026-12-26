# TenantOS — Week 3 Plan: Authentication & Granular RBAC (Dec 24 – Dec 30)

## Week 2 Exit Checklist (Day 14 — Wed, Dec 23)
- [ ] MasterDB `Tenant` schema, `connectionManager.js`, `tenantResolver.js`, and `authMiddleware.js` merged on `main`.
- [ ] `seedTenants.js` (`pw`, `unacademy`, `swiggy`, `nykaa`) and `testIsolation.js` (`14/14` middleware checks) merged on `main`.
- [ ] `PATCH /api/tenant/branding` wired with `requireAdmin` on `main`.
- [ ] `EducationDashboard.jsx` connected to `educationApi.js` with live/fallback states on `main`.
- [ ] Review and merge remaining open Week 2 PRs from Mariyam, Priya, and Noor.
- [ ] Confirm cross-tenant check across Education (`pw` / `unacademy`), Food (`swiggy`), and Cosmetics (`nykaa`).

## RBAC Model (`Subject -> Action -> Resource`)
TenantOS uses role-based access control backed by tenant-scoped permission rules stored in MasterDB (`server/models/master/Role.js`, scoped by `tenantId` to preserve `server/models/tenant/` folder ownership).

### Supported Subjects
`workspace`, `branding`, `users`, `roles`, `education`, `food`, `cosmetics`, `billing`, `usage` (plus `*` wildcard)

### Supported Actions
`create`, `read`, `update`, `delete`, `manage` (implies all actions; plus `*` wildcard)

### Default Role Matrix
| Role | Scope Summary | Example Permissions |
| :--- | :--- | :--- |
| **Admin** (`admin`, `owner`, `superadmin`) | Full tenant workspace & RBAC control | `*:manage:*` |
| **Manager** (`manager`) | Read/create operational items; read-only settings/roles | `workspace:read:*`, `workspace:create:*`, `education:create:batch`, `food:create:item`, `cosmetics:create:product`, `users:read:*`, `roles:read:*`, `branding:read:*` |
| **Viewer** (`viewer`) | Read-only dashboards & workspace theme | `workspace:read:*`, `education:read:*`, `food:read:*`, `cosmetics:read:*`, `branding:read:*` |

## Week 3 Team Work Split (Strict Folder Boundaries)
- **Sufi (`sufi` / `lead/sufi`):** `docs/WEEK3_RBAC_PLAN.md`, `server/utils/permissionCatalog.js`, `server/models/master/Role.js`, `server/middleware/rbacMiddleware.js`, `server/routes/rbacRoutes.js`, `client/src/pages/education/` (permission-aware Education UI).
- **Mariyam (`dev/mariyam`):** `client/src/pages/admin/` (Roles & Permissions Matrix UI + Organization/User Management screen), `client/src/context/` (expose `permissions` from `/api/rbac/my-permissions`).
- **Priya (`dev/priya`):** `server/models/tenant/`, `server/routes/authRoutes.js` (ensure `Viewer` role support + role claim in JWT), `client/src/pages/food/` (permission-aware Food actions).
- **Noor (`dev/noor`):** `server/routes/workspaceRoutes.js` (generalize beyond Cosmetics-only check or document domain dispatch + apply `requirePermission`), `client/src/components/`, `client/src/pages/cosmetics/` (permission-aware Cosmetics actions).

## Important Security Rules
1. Frontend button hiding is UX only; every protected route must enforce `resolveTenant`, `authMiddleware`, and `requirePermission` / `requireAdmin` on the server.
2. Disabled DB roles (`isActive: false`) must deny access (`403`) rather than fall back to default permissions.
3. System roles (`isSystem: true`) cannot be deleted via the API.
