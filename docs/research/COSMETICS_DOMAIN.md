# Cosmetics Domain Research and Feature Proposal

**Project:** TenantOS – Multi-Tenant B2B SaaS Platform  
**Domain:** Cosmetics  
**Prepared by:** Noor (Cosmetics Domain Developer)  
**Status:** Proposed requirements – subject to team review and approval

---

## 1. Introduction

Cosmetics businesses manage products, stock, suppliers, customer orders and sales. TenantOS can provide a centralized workspace to help a cosmetics business manage these daily operations.

This document identifies the core business requirements and proposed features for the Cosmetics workspace. It is intended to guide the team's initial design and development.

## 2. Cosmetics Business Overview

The Cosmetics domain may include businesses selling:

- Skincare products
- Makeup and beauty products
- Haircare products
- Body-care products
- Fragrances
- Beauty accessories

The initial TenantOS scope focuses on product retail and business operations. Salon appointments, beauty treatments and similar service-management features are outside this initial scope unless the team approves them later.

## 3. Core Business Modules and Requirements

### 3.1 Product Management

**Purpose:** Maintain an organised catalogue of cosmetics products.

**Proposed features:**
- Add, view, update and deactivate products.
- Organise products by brand and category.
- Store product name, SKU, description, price and product image.
- Maintain ingredients and usage instructions where applicable.
- Support product variants such as shade, colour, size and volume.

**Key information:** Product ID, name, SKU, brand, category, description, variant, price, image and status.

### 3.2 Inventory Management

**Purpose:** Track stock availability and reduce stock-related problems.

**Proposed features:**
- View available stock and update stock quantities.
- Track stock movements and adjustments.
- Maintain batch numbers and expiry dates where applicable.
- Show low-stock, out-of-stock and near-expiry alerts.
- Record stock received from suppliers.

**Key information:** Product ID, quantity, batch number, manufacturing date (if available), expiry date (if applicable) and stock status.

### 3.3 Order Management

**Purpose:** Manage customer orders from creation to completion.

**Proposed features:**
- View and manage orders.
- Update order status.
- Record order items, quantities and totals.
- Manage cancellations, returns and refunds according to business permissions.
- Maintain order and invoice records.

**Suggested order statuses:** Pending, Confirmed, Processing, Shipped, Delivered and Cancelled.

### 3.4 Supplier Management

**Purpose:** Maintain supplier details and support stock replenishment.

**Proposed features:**
- Add and update supplier records.
- Store supplier contact details.
- Record products supplied.
- Create and track purchase orders, if included in the approved scope.

**Key information:** Supplier ID, business name, contact person, email, phone number and supplied products.

### 3.5 Customer Management

**Purpose:** Keep customer information and purchase records organised.

**Proposed features:**
- Maintain customer profiles and contact details.
- View customer order history.
- Record customer enquiries or complaints.
- Support authorised staff in handling customer-related issues.

**Key information:** Customer ID, name, email, phone number and order history. Store only information required for business operations.

### 3.6 Sales and Reports

**Purpose:** Help the business understand sales activity and performance.

**Proposed features:**
- View sales totals for selected periods.
- Track order counts and average order value.
- Identify best-selling products.
- View sales trends and product performance.
- Generate basic sales and inventory reports.

**Suggested dashboard indicators:** Total orders, sales revenue, active products, low-stock products and top-selling products.

*Note: Profit reporting should only be added when the system also records the costs and expenses needed to calculate it accurately.*

### 3.7 Employee and Role Management

**Purpose:** Control employee access to business information and operations.

**Proposed roles for the initial scope:**

| Role | Proposed responsibilities |
|---|---|
| Admin | Manage users and permissions, configure business settings, oversee products and inventory, and view business reports. |
| Manager | Handle day-to-day product, inventory and order operations, and view operational reports. |

Permissions must be enforced by the backend, not only by hiding or showing frontend menu items. The final permission matrix must be confirmed by the team.

### 3.8 Cosmetics-Specific Requirements

Cosmetics products have some data requirements that general retail products may not need.

- **Shade and colour:** Support shades for products such as lipstick and foundation.
- **Variants:** Support different sizes, volumes and packaging options.
- **Batch tracking:** Identify stock by batch where the business requires it.
- **Expiry tracking:** Record and monitor expiry dates for applicable products.
- **Ingredients and usage:** Store product ingredients and usage instructions where applicable.

These requirements should be connected to Product Management and Inventory Management rather than built as separate complex modules.

### 3.9 Tenant Data Isolation

**Purpose:** Ensure each company using TenantOS can access only its own business data.

**Requirements:**
- Each tenant must have its own isolated business data.
- Products, inventory, orders, suppliers and customers must be associated with the correct tenant.
- Backend APIs must verify the authenticated user's tenant before reading or changing data.
- A user from one tenant must not be able to access another tenant's records by changing an ID or request.
- Role permissions must also be checked on the backend.

Tenant isolation is a platform-wide requirement and must follow the architecture agreed by the TenantOS team.

## 4. Proposed User Workflow

1. An authorised employee signs in using the company's login process.
2. TenantOS identifies the employee's tenant and role.
3. The employee sees the dashboard and modules permitted for their role.
4. Staff manage products and update inventory.
5. Orders are recorded and their statuses are updated.
6. Admins and Managers review relevant sales and inventory information according to their permissions.
7. The backend checks tenant ownership and permissions for every protected operation.

## 5. Initial Dashboard Requirements

The Cosmetics dashboard may include:

- Total products
- Total orders
- Sales revenue for a selected period
- Low-stock products
- Near-expiry products
- Best-selling products

The first version should use clear summary cards and simple tables or charts. The exact metrics and layout should be agreed with the team.

## 6. Implementation Priorities

| Priority | Scope |
|---|---|
| Critical | Tenant data isolation and backend permission checks |
| Essential | Product management, inventory, orders and Admin/Manager roles |
| Important | Supplier management, customer management, sales reports and dashboard |
| Cosmetics-specific | Shade/variant details, batch and expiry tracking |
| Future enhancements | Loyalty programmes, advanced analytics, AI recommendations and marketing automation |

The team may adjust priorities based on the shared sprint plan and technical dependencies.

## 7. Scope and Assumptions

- This document proposes requirements for a cosmetics product-retail workspace.
- The initial roles documented here are Admin and Manager, as identified in the team's meeting notes.
- Other roles, such as Inventory Staff or Sales Staff, are not included in the initial role scope unless approved.
- The features listed are proposals, not confirmation that every feature will be implemented in the first sprint.
- The team should confirm the final data fields, permissions, API behaviour and UI before implementation.
- The Cosmetics workspace must use the shared TenantOS architecture and agreed design system.

## 8. Conclusion

The proposed Cosmetics workspace will help a cosmetics business manage its products, inventory, orders, suppliers, customers and sales in one place. Cosmetics-specific details such as shades, variants, batches and expiry dates will support the needs of this domain.

This document provides an initial requirement baseline for team review. Development should proceed according to the approved scope, shared architecture and sprint assignments.
