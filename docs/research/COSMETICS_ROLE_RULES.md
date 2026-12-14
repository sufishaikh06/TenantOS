# TenantOS – Cosmetics Domain Role Rules

**Project:** TenantOS – Multi-Tenant B2B SaaS Platform  
**Domain:** Cosmetics  
**Prepared by:** Noor (Cosmetics Domain Developer)  
**Status:** Proposed rules – subject to team review and approval  
**Scope:** Initial Cosmetics product-retail workspace

---

## 1. Purpose

This document defines the proposed permissions for the two initial roles in the Cosmetics workspace: **Admin** and **Manager**. It is intended to guide the dashboard interface and backend authorization for Cosmetics operations.

These rules are proposals for the team's review. They should not be treated as approved system behavior until the team lead confirms them.

## 2. Role Overview

### Admin

The Admin has overall management authority within their own cosmetics tenant. The Admin can manage users and role assignments, configure the product catalogue, oversee inventory and orders, manage suppliers, and view business reports.

### Manager

The Manager handles day-to-day cosmetics operations within the same tenant. The Manager can work with products, stock, orders, suppliers, customers, and operational reports, but cannot change tenant-level settings or manage user roles.

## 3. Permission Matrix

| Module | Admin | Manager |
|---|---|---|
| Dashboard | View all tenant dashboard metrics and reports | View operational dashboard metrics and permitted sales summaries |
| Products | Create, view, update, activate, and archive products and variants | View and create products; update permitted product details; cannot archive products or change restricted settings |
| Categories and brands | Create, view, update, and archive catalogue categories and brands | View catalogue categories and brands; request changes from Admin |
| Inventory | View stock, adjust quantities, manage stock movements, batches, expiry dates, and approve stock write-offs | View stock, record approved stock receipts, and submit stock adjustment requests with a reason |
| Low-stock and expiry alerts | View and manage alerts | View and acknowledge operational alerts |
| Orders | View and manage all tenant orders; approve cancellations, returns, and refunds according to business policy | View and process orders through permitted status transitions; raise cancellation, return, or refund requests |
| Suppliers | Create, view, update, and archive supplier records | View suppliers and prepare purchase-order drafts |
| Purchase orders | Review and approve purchase orders; oversee receiving records | Create and update drafts; record receipt against an approved purchase order |
| Customers | View and update customer records; oversee customer support activity | View customer records and update permitted contact or support notes |
| Sales and reports | View operational and financial reports, including revenue and cost data where available | View operational reports and permitted sales summaries; no access to restricted cost or profit information |
| Employees and roles | Create, deactivate, and assign roles to tenant users, subject to the platform's user-management design | No permission to create users, deactivate users, or change roles |
| Tenant settings | Manage settings for their own tenant, subject to platform-level controls | View only settings needed for daily work; cannot change tenant settings |
| Audit history | View tenant activity and audit records | View activity relevant to assigned operational work, if enabled |

## 4. Important Authorization Rules

1. **Tenant boundary:** Admins and Managers may access records only within their authenticated tenant. A role does not grant access to another company's data.
2. **Backend enforcement:** Every protected API must verify the authenticated user, tenant context, and required permission on the server. Hiding a button in React is not sufficient security.
3. **Tenant context:** The backend must resolve the tenant using the agreed TenantOS tenant-resolution process. Do not trust a `tenantId` supplied by the browser as proof of tenant access.
4. **Least privilege:** A Manager receives only the permissions needed for daily operations. Restricted actions should be denied by default.
5. **Sensitive actions:** Stock write-offs, refunds, user-role changes, product archiving, and tenant-setting changes should be protected and recorded in an audit history where the feature is implemented.
6. **No permanent history loss:** Prefer archiving or status changes over permanently deleting products, orders, stock movements, or audit records.
7. **Data minimization:** Customer information should be visible only to users who need it for their assigned work.

## 5. Suggested Order Status Workflow

The following status flow is proposed for review:

`Pending → Confirmed → Processing → Shipped → Delivered`

An order may be marked `Cancelled` only when the business rules allow it. A Manager may request a cancellation or refund; approval should follow the team's agreed policy.

## 6. Cosmetics-Specific Controls

- Product variants such as shade, colour, size, and volume should be managed as catalogue data.
- Inventory should be tracked by SKU or variant, not only by the parent product.
- Batch number and expiry date should be recorded for products where batch/expiry tracking applies.
- Stock adjustments should include a reason and should be traceable.
- Reports should distinguish sales revenue from profit. Profit must not be displayed unless the application has reliable cost and expense data.

## 7. Implementation Notes

- Use the agreed TenantOS authentication and tenant-resolution architecture.
- Enforce permissions in server routes/controllers or the team's approved authorization layer.
- Use the frontend only to show or hide actions for usability; the backend remains the security authority.
- Keep permission names consistent across the API and React interface. Final permission identifiers should be agreed with the team before coding.
- The initial scope includes only **Admin** and **Manager**. Additional roles such as Inventory Staff or Customer Support should be added only after team approval.

## 8. Assumptions and Open Team Decisions

- The initial Cosmetics workspace is for product retail, not salon appointments or beauty treatments.
- Admin and Manager are the only initial roles identified in this proposal.
- Refund approval limits, order-status transitions, and exact Manager editing rights need team confirmation.
- These rules are a proposal and must be reviewed by the team lead before implementation.

---

**Conclusion:** The proposed role model gives Admins tenant-level oversight while allowing Managers to handle daily Cosmetics operations with restricted permissions. Tenant isolation and server-side authorization must apply to both roles.
