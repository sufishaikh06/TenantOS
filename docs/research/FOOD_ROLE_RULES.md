# Food Domain: Role Rules

**Author:** Priya
**Applies to:** Food tenants in TenantOS (for example the `swiggy` tenant)
**Roles:** `admin`, `manager`
**Login:** company email and password

---

## 1. Role summary

| Role | Who | Scope |
|------|-----|-------|
| `admin` | Business owner or head office | Whole company, all outlets |
| `manager` | Outlet manager | Own outlet only |

The role is stored on the `User` record (in the tenant's own database) and is also included in the JWT after login, so every API request knows who is calling.

## 2. Permission matrix

`Y` = allowed, `N` = not allowed, `Own` = only their own outlet, `View` = read only.

| Module | Action | Admin | Manager |
|--------|--------|:-----:|:-------:|
| Users | View list | Y | N |
| Users | Create, edit, deactivate | Y | N |
| Roles | Assign roles | Y | N |
| Branding and settings | View | Y | View |
| Branding and settings | Edit | Y | N |
| Outlets | Create, edit | Y | N |
| Menu | View | Y | Y |
| Menu | Create, edit, mark available or sold out | Y | Y |
| Menu | Delete | Y | N |
| Orders | View | Y (all outlets) | Own |
| Orders | Create, update status | Y | Own |
| Orders | Cancel | Y | Own |
| Inventory | View | Y (all outlets) | Own |
| Inventory | Add, adjust stock | Y | Own |
| Inventory | Delete item | Y | N |
| Suppliers | View | Y | Y |
| Suppliers | Create, edit | Y | N |
| Purchase orders | Create | Y | Own |
| Purchase orders | Approve | Y | N |
| Reports | Sales and usage reports | Y (all outlets) | Own |
| Reports | Export | Y | N |
| Billing and plan | View | Y | View |
| Billing and plan | Change plan | Y | N |

## 3. Rules the code must follow

1. **Tenant isolation first.** Every query runs on the current tenant's database (`req.tenantDb`). A user can never read another tenant's data, whatever their role.
2. **Check the role on the server.** Hiding a button in React is only for appearance. Every protected API route must check the role.
3. **Managers are limited to their outlet.** For manager requests, filter orders, inventory and reports by the `outletId` stored on the user.
4. **Admins have no outlet.** The user's `outletId` is `null`, which means access to all outlets.
5. **Deleting is admin-only.** Managers can deactivate or mark things unavailable, but cannot delete.
6. **Unknown role means no access.** If the role is missing or not recognised, return `403`.
7. **Never trust the role sent by the client.** Always read it from the verified JWT.

## 4. Suggested route protection

| Route | Method | Allowed roles |
|-------|--------|---------------|
| `/api/auth/login` | POST | Public |
| `/api/auth/register` | POST | Public (first admin of a tenant only) |
| `/api/users` | GET, POST | admin |
| `/api/menu` | GET, POST, PUT | admin, manager |
| `/api/menu/:id` | DELETE | admin |
| `/api/orders` | GET, POST, PATCH | admin, manager (manager limited to own outlet) |
| `/api/inventory` | GET, POST | admin, manager (manager limited to own outlet) |
| `/api/inventory/:id` | DELETE | admin |
| `/api/suppliers` | GET | admin, manager |
| `/api/suppliers` | POST, PUT | admin |
| `/api/reports/sales` | GET | admin, manager (manager limited to own outlet) |

## 5. Example middleware (for the later auth stage)

```js
// server/middleware/authorizeRoles.js
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // req.user is set after the JWT is verified
    const role = req.user && req.user.role;

    if (!role || !allowedRoles.includes(role)) {
      return res.status(403).json({ message: 'Access denied for your role' });
    }
    next();
  };
};

module.exports = authorizeRoles;
```

Usage in a route file:

```js
router.delete('/menu/:id', authorizeRoles('admin'), deleteMenuItem);
router.get('/orders', authorizeRoles('admin', 'manager'), getOrders);
```

## 6. What each role sees in the Food dashboard

| Dashboard section | Admin | Manager |
|-------------------|-------|---------|
| Today's sales | All outlets | Own outlet |
| Orders by status | All outlets | Own outlet |
| Low-stock alerts | All outlets | Own outlet |
| Delivery SLA card | All outlets | Own outlet |
| Users and Roles menu item | Shown | Hidden |
| Branding and Billing menu items | Shown | Hidden (billing view only) |

## 7. Test users in the mock data

The users in `FOOD_MOCK_DATA.json` match these rules:

| Email | Role | Outlet |
|-------|------|--------|
| admin@swiggydemo.example | admin | All |
| manager.annanagar@swiggydemo.example | manager | OUT01 |
| manager.tnagar@swiggydemo.example | manager | OUT02 |

Passwords are not stored in this file. They are created by the register and seed step in the backend.

## 8. Open questions for the team

- Can a manager handle more than one outlet?
- Should managers be allowed to export reports?
- Do Cosmetics and Education use the same two roles, so that `authorizeRoles` is shared?
