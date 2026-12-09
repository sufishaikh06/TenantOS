# Food Domain Research: TenantOS

**Author:** SATHYAPPRIYA 
**Domain:** Food
**Status:** Draft for team review

---

## 1. Purpose

TenantOS is a multi-tenant B2B SaaS platform. This document researches what a **food business** (a tenant in the Food domain) needs from the platform, so we can decide which services, features and screens to build.

## 2. Who is a tenant in the Food domain?

| Tenant type | Example |
|-------------|---------|
| Restaurant chain | Several outlets under one brand |
| Cloud kitchen | Delivery-only kitchens with many virtual brands |
| Bakery or sweet shop | Production plus retail counter |
| Catering company | Event orders, bulk quantities |
| Food manufacturer or distributor | Packaged food, wholesale orders |

Each tenant gets its own subdomain, branding and data, as in the rest of TenantOS.

## 3. Roles and login

As agreed in the meeting, the Food domain has two roles. Users log in with their **company email ID and password**.

| Capability | Admin | Manager |
|------------|:-----:|:-------:|
| Manage users and roles | Yes | No |
| Branding and tenant settings | Yes | No |
| Billing and plan | Yes | View only |
| Menu and pricing | Yes | Yes |
| Orders | Yes | Yes |
| Inventory and stock | Yes | Yes |
| Suppliers and purchase orders | Yes | Yes (create, not approve) |
| Reports and analytics | Full | Own outlet only |
| Delete records | Yes | No |

Open question: should one Manager handle several outlets, or one outlet only?

## 4. Required services and features

### 4.1 Core features (must have)

1. **Menu management**
   - Categories, items, prices, photos, veg / non-veg tags
   - Availability toggle (item sold out)
   - Variants and add-ons (size, extra cheese)
2. **Order management**
   - Create orders (dine-in, takeaway, delivery)
   - Order status: New → Preparing → Ready → Delivered or Completed
   - Kitchen display view for the cooking team
3. **Inventory and stock**
   - Ingredients with units (kg, litre, pieces)
   - Stock in and stock out
   - Low-stock alerts
4. **Dashboard and reports**
   - Today's sales, orders count, top-selling items
   - Daily and monthly sales charts

### 4.2 Important features (should have)

5. **Supplier and purchase management:** supplier list, purchase orders, received stock
6. **Recipe and cost tracking:** ingredients per dish, cost per dish, profit margin
7. **Billing and invoices:** tax calculation (GST in India), printable invoice
8. **Staff and shifts:** simple staff list and shift schedule
9. **Customer records:** contact details, order history, basic feedback

### 4.3 Nice to have (later)

10. Food safety and compliance records (FSSAI license number and expiry reminders, temperature and hygiene checklists)
11. Wastage tracking (spoiled or unsold food)
12. Delivery partner and online ordering integrations
13. Loyalty points and discount coupons
14. Multi-outlet comparison reports

## 5. Suggested 3 to 4 key features for new-user onboarding

The meeting noted that new users will be introduced to 3 to 4 key features. For the Food domain, a good set is:

1. **Menu:** add your dishes and prices
2. **Orders:** take and track orders
3. **Inventory:** track ingredients and low stock
4. **Reports:** see daily sales

## 6. Suggested screens (for UI design)

| Screen | What it shows |
|--------|---------------|
| Dashboard | Sales today, orders, low-stock alerts, top items chart |
| Menu list | Table or card grid of items with search and category filter |
| Add / edit item | Name, category, price, photo, availability, veg tag |
| Orders board | Columns: New, Preparing, Ready, Completed |
| Order details | Items, quantity, total, status buttons |
| Inventory list | Ingredient, quantity, unit, minimum level, status badge |
| Suppliers | Supplier list and purchase orders |
| Reports | Date filter, sales and item charts, export button |

## 7. Backend services and data (MERN)

Suggested API modules for Node and Express:

| Module | Example endpoints |
|--------|-------------------|
| Auth | `POST /auth/login`, `GET /auth/me` |
| Menu | `GET/POST /menu/items`, `PUT/DELETE /menu/items/:id` |
| Orders | `GET/POST /orders`, `PATCH /orders/:id/status` |
| Inventory | `GET/POST /inventory/items`, `POST /inventory/adjust` |
| Suppliers | `GET/POST /suppliers`, `POST /purchase-orders` |
| Reports | `GET /reports/sales?from=&to=` |

Suggested MongoDB collections:

| Collection | Main fields |
|------------|-------------|
| `menuItems` | tenantId, name, category, price, isAvailable, isVeg |
| `orders` | tenantId, items[], total, type, status, createdBy |
| `inventoryItems` | tenantId, name, unit, quantity, minLevel |
| `suppliers` | tenantId, name, phone, items supplied |
| `purchaseOrders` | tenantId, supplierId, items[], status |

**Multi-tenant rule:** every record has a `tenantId`, and every query must filter by it, so one food business can never see another's data.

## 8. Tenant-specific settings

- Business name and logo (white-label)
- Currency and tax rate
- Outlet or branch list
- Order types enabled (dine-in, takeaway, delivery)
- Opening hours

## 9. Risks and open questions

- Do we build ordering for **customers** too, or only staff tools for the business?
- Do we integrate with delivery apps, or keep it manual in version 1?
- Should invoices follow GST rules from the start?
- Do the Food, Cosmetics and Education domains share the same core modules (users, billing, reports) and differ only in domain features?
- Which of the features above are in scope for the internship timeline?

## 10. Suggested priority for version 1

1. Login, roles (Admin, Manager)
2. Menu management
3. Order management
4. Inventory with low-stock alerts
5. Basic dashboard and sales report

Everything else is for later versions.
