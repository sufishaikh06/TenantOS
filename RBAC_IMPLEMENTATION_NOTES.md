# TenantOS RBAC and User Management

## Implemented
- `client/src/api.js`: `fetchMyPermissions`, `getMyPermissions`, and reusable `hasPermission`.
- `client/src/context/PermissionContext.jsx`: loads the signed-in user's effective permissions and exposes `permissions`, `hasPermission`, role metadata, loading/error state, and refresh.
- `client/src/pages/settings/RoleMatrixPage.jsx`: loads `/api/rbac/catalog` and `/api/rbac/roles`; displays the default role matrix; supports custom role create, edit, enable/disable, and delete.
- `client/src/pages/settings/UserManagementPage.jsx`: loads the tenant member roster and role options; supports role assignment and readable 403 handling.
- `server/models/master/Account.js`: persists each account's role.
- `server/routes/authRoutes.js`: includes tenant-scoped `GET /api/auth/users` and `PATCH /api/auth/users/:userId/role`; login/OTP JWT role claims use the stored account role.
- `client/src/App.jsx`: registers Role Matrix and User Management routes and permission-aware navigation links.

## API endpoints used
- `GET /api/rbac/catalog`
- `GET /api/rbac/my-permissions`
- `GET /api/rbac/roles`
- `POST /api/rbac/roles`
- `PATCH /api/rbac/roles/:roleId`
- `DELETE /api/rbac/roles/:roleId`
- `GET /api/auth/users`
- `PATCH /api/auth/users/:userId/role`

## Notes
The current project has an Account model but no invitation/member-creation workflow. The roster therefore lists accounts already associated with the active tenant subdomain. Role changes are persisted and are included in the member's JWT at the next login. Existing active sessions retain their current JWT role until they sign in again.
