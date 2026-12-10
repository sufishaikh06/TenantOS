# TenantOS -- Cosmetics Domain Research and Feature Proposal

## 1. Introduction

The cosmetics industry requires efficient management of products,
inventory, sales, customers, suppliers, and employees. Cosmetics
businesses may handle skincare, makeup, haircare, body care, fragrances,
and beauty accessories.

TenantOS is proposed as a centralized business management platform that
helps cosmetics businesses manage daily operations through a unified
interface. It should provide visibility into stock levels, product
performance, customer activity, and business operations while keeping
each company's data separate from other tenants.

## 2. Cosmetics Business Overview

### 2.1 Business Categories

-   Skincare
-   Makeup
-   Haircare
-   Body Care
-   Fragrances
-   Beauty Accessories

### 2.2 Core Business Operations

-   Product Management
-   Inventory Management
-   Supplier Management
-   Sales and Order Processing
-   Customer Relationship Management
-   Marketing and Promotions
-   Business Reporting and Analytics

The system should help business users monitor stock availability,
product performance, customer behaviour, and revenue.

## 3. Business Requirements

### 3.1 Product Management

-   Create, update, view, and manage product details.
-   Organize products by brand and category.
-   Store product images and other media.
-   Manage prices, discounts, and product variants.
-   Track product availability and status.

### 3.2 Inventory Management

-   Monitor stock levels.
-   Track available, reserved, and damaged stock.
-   Maintain batch numbers and manufacturing and expiry dates where
    applicable.
-   Receive low-stock, out-of-stock, and expiry alerts.
-   Manage supplier information and replenishment.

### 3.3 Order Management

-   Create and process customer orders.
-   Track order status.
-   Generate invoices.
-   Manage cancellations, returns, refunds, and replacements.

### 3.4 Customer Management

-   Maintain customer profiles and contact details.
-   View customer purchase history.
-   Understand customer preferences and spending patterns.
-   Support loyalty programmes and promotions where required.

### 3.5 Sales Management

-   Monitor sales and revenue.
-   Review product performance.
-   Track discounts and promotional campaigns.
-   Generate sales reports.

### 3.6 Employee and Access Management

-   Create and manage employee accounts.
-   Assign roles and permissions.
-   Restrict access according to job responsibilities.
-   Review user activity where required.

## 4. Proposed Features

The following features are proposals for team discussion and approval.

### 4.1 Product Management

The product module may provide:

-   Product creation, viewing, updating, and deletion.
-   Product duplication to make it easier to add similar products.
-   Product information such as:
    -   Product name
    -   SKU (Stock Keeping Unit)
    -   Description
    -   Brand
    -   Category
    -   Ingredients
    -   Usage instructions
-   Product images and media galleries.
-   Product categories and subcategories.
-   Cost price, selling price, discounts, and applicable tax.
-   Variants such as colour, shade, size, and volume.
-   Product status and availability.

**Suggested product listing columns:**

  Column        Purpose
  ------------- -------------------------------------------------
  Image         Displays the product image
  Name          Shows the product name
  Description   Provides a short product description
  Category      Shows the product category
  Price         Displays the selling price
  Stock         Shows available stock
  Status        Shows whether the product is active or inactive
  Actions       Provides available product actions

### 4.2 Inventory Management

-   Stock tracking for available, reserved, and damaged items.
-   Warehouse or storage location tracking, if required.
-   Low-stock and out-of-stock alerts.
-   Expiry alerts for products with expiry dates.
-   Batch number, manufacturing date, and expiry date tracking.
-   Supplier profiles and contact information.
-   Purchase order management.
-   Supplier performance records.
-   Stock valuation and stock movement reports.
-   Expiry and reorder reports.

### 4.3 Order Management

-   Creating and validating orders.
-   Order details and customer information.
-   Invoice generation.
-   Order status tracking.
-   Returns, refunds, and replacements.

**Proposed order statuses:**

-   Pending
-   Confirmed
-   Processing
-   Shipped
-   Delivered
-   Cancelled

### 4.4 Customer Management

The customer module may store:

-   Customer ID
-   Name
-   Email address
-   Contact number
-   Address
-   Previous orders and purchase history
-   Product preferences
-   Spending patterns

**Possible customer engagement features:**

-   Loyalty reward points.
-   Membership levels.
-   Coupons and promotional offers.

These engagement features can be considered after the core customer and
order workflows are agreed upon.

### 4.5 Role-Based Access Control

The following roles are proposed for discussion:

  -----------------------------------------------------------------------
  Role                                Proposed responsibilities
  ----------------------------------- -----------------------------------
  Admin                               Manages tenant-level settings,
                                      users, roles, permissions, and
                                      overall business operations

  Manager                             Oversees daily business operations,
                                      products, inventory, orders, and
                                      team activities

  Inventory Staff                     Handles stock updates, stock
                                      movements, and inventory checks

  Sales Staff                         Handles sales and order-related
                                      activities

  Customer Support                    Handles customer enquiries,
                                      feedback, and support requests
  -----------------------------------------------------------------------

The team meeting specifically identified **Admin** and **Manager**. The
additional roles are proposals and should be confirmed by the team.

The access-control system may support:

-   Creating and managing roles.
-   Assigning permissions to roles.
-   Restricting access by module or action.
-   Monitoring relevant user activities.

### 4.6 Admin Responsibilities

-   Managing users, roles, and permissions.
-   Managing tenant-level settings.
-   Approving or controlling product categories and pricing rules, if
    required.
-   Overseeing inventory and replenishment approvals.
-   Monitoring sales and business performance.
-   Reviewing audit logs and access controls.
-   Viewing key business indicators.

Admin access must remain limited to the Admin's own tenant. It must not
provide access to another company's data.

### 4.7 Manager Responsibilities

-   Managing product operations.
-   Monitoring inventory and expiry dates.
-   Managing reorder requests.
-   Overseeing order fulfilment, returns, and refunds.
-   Reviewing customer feedback and escalations.
-   Coordinating daily team operations.
-   Reviewing business reports.

## 5. Dashboard and Analytics

The cosmetics dashboard may provide a quick overview of business
performance.

### 5.1 Suggested Key Performance Indicators (KPIs)

-   Total products
-   Active products
-   Total orders
-   Monthly revenue
-   Total customers
-   Average Order Value (AOV)
-   Stock value

Net profit may be included only if the system also records the required
costs and expenses. Otherwise, it should be treated as a future or
optional metric.

### 5.2 Product Analytics

-   Best-selling products.
-   Low-performing products.
-   Product category performance.
-   Product availability.

### 5.3 Sales Analytics

-   Daily, weekly, monthly, and yearly sales.
-   Revenue trends.
-   Order trends.
-   Product sales performance.
-   Discount and campaign performance.

### 5.4 Inventory Analytics

-   Current stock levels.
-   Stock movement trends.
-   Low-stock products.
-   Products nearing expiry.
-   Reorder requirements.

### 5.5 Customer Analytics

-   New and returning customers.
-   Customer retention.
-   Purchase frequency.
-   Loyalty activity, if a loyalty programme is implemented.

### 5.6 Possible Dashboard Components

-   KPI cards.
-   Bar charts.
-   Line charts.
-   Pie or doughnut charts.
-   Trend indicators.
-   Heat maps, if required.

Geographic analytics and heat maps can be treated as advanced features
until the team confirms their need.

## 6. Security and Tenant Data Isolation

Security is essential because TenantOS is designed for multiple
companies to use the same platform independently.

Proposed security requirements include:

-   Secure company login using the agreed company email and password
    workflow.
-   Strong password policies.
-   Multi-factor authentication (MFA), if approved.
-   Role-based access control.
-   Module- and action-level permissions.
-   Secure API access and backend validation.
-   Encryption and appropriate database protection.
-   Activity, login, and configuration audit logs.
-   Backups and disaster-recovery planning.
-   Session timeout and account-lockout controls.

### 6.1 Tenant Data Isolation

Each cosmetics company must only be able to access its own data,
including:

-   Products
-   Inventory
-   Orders
-   Customers
-   Suppliers
-   Employees
-   Reports

The backend should validate the tenant context for every relevant
request. A user from one company must not be able to view or modify
another company's records by changing a request or identifier.

The final technical approach for tenant isolation must follow the
architecture decisions approved by the TenantOS team.

## 7. Proposed Business Workflow

1.  The user opens TenantOS and signs in using the approved company
    login process.
2.  The system identifies the user's company (tenant) and role.
3.  The user is shown the dashboard and modules permitted for that role.
4.  Authorized users create or update products, categories, prices, and
    product information.
5.  Inventory staff or other authorized users update stock and monitor
    alerts.
6.  Sales staff process orders and generate invoices.
7.  Order fulfilment is tracked through the agreed order statuses.
8.  Customer support users handle enquiries, feedback, and
    return-related requests, if this role is approved.
9.  Managers and Admins review reports and business activity according
    to their permissions.
10. The system maintains appropriate audit records and keeps tenant data
    isolated.

## 8. Feature Priorities

To keep the first implementation manageable, the proposed features can
be grouped into priorities.

### 8.1 Essential Features

-   Product management
-   Inventory management
-   Order management
-   Customer management
-   Basic dashboard
-   Tenant data isolation
-   Agreed Admin and Manager permissions

### 8.2 Important Features

-   Supplier management
-   Sales reports
-   More detailed role and permission controls
-   Inventory and expiry reports

### 8.3 Advanced or Future Features

-   Loyalty points and membership levels
-   Multi-factor authentication, if not included in the first release
-   Geographic analytics and heat maps
-   Advanced customer analytics
-   More detailed campaign analytics

These priorities are suggestions for discussion, not final
implementation commitments.

## 9. Scope and Implementation Considerations

-   This document is a research and feature proposal for the Cosmetics
    domain.
-   Features should be reviewed and confirmed by the TenantOS team
    before implementation.
-   The team meeting identified Admin and Manager roles; other roles in
    this document are proposed.
-   The first implementation should focus on essential business
    workflows.
-   Advanced features can be planned for later phases.
-   All cosmetics-domain data must follow TenantOS tenant-isolation and
    access-control rules.
-   The final screens, workflows, and technical implementation must
    align with the overall TenantOS architecture.
-   Any decisions affecting shared architecture or other domains should
    be discussed with the team before changes are made or pushed.

## 10. Conclusion

The Cosmetics domain in TenantOS can provide a centralized platform for
managing products, inventory, orders, customers, employees, and business
performance. A clear dashboard, suitable role-based permissions, secure
workflows, and strict tenant data isolation can help cosmetics
businesses manage their operations efficiently.

This proposal provides a starting point for team review. The final
feature set and implementation plan should be confirmed by the team
before development begins.
