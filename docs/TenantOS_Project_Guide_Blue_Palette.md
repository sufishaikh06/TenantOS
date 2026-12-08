# TenantOS — Multi-Tenant B2B SaaS Platform

## Project Blueprint & Team Implementation Guide

**One shared application. Independent organization workspaces.**  
Secure data separation, configurable branding and usage-based billing.

![Confirmed blue monochromatic palette](assets/image1.png)

## 1. Project Overview

TenantOS is a Multi-Tenant B2B SaaS Management Platform. It allows multiple organizations to use one shared software application while keeping each organization's users, data, permissions and branding separate.

### In simple terms

Instead of building a separate application for every company, we build one common platform and give each company its own private workspace.

### A practical example

Acme Corporation, Globex Solutions and Nova Technologies subscribe to TenantOS. Each organization accesses its own tenant subdomain, sees its configured branding and can access only the information allowed for that organization.

![Conceptual TenantOS architecture](assets/image2.png)

*Conceptual architecture overview — not a deployment topology.*

## 2. Problem Statement & Value

| Challenge | How TenantOS addresses it |
|---|---|
| Data separation | One company must not read or change another company's records. |
| Centralized software | Teams maintain one shared codebase instead of separate applications. |
| Custom branding | Each organization can display its own name, logo and configured theme colours. |
| Access control | Employees receive permissions based on their roles and allowed actions. |
| Usage-based billing | API activity can be measured per organization for metered billing. |

## 3. How the Platform Works

1. A company registers and is added to the central Master Database.
2. TenantOS assigns or resolves the company's tenant identifier and subdomain.
3. When a request arrives, Express middleware resolves the tenant context.
4. The backend verifies the user's JWT and confirms the user belongs to that tenant.
5. RBAC middleware checks whether the user can perform the requested action.
6. The request is served using that tenant's database connection.
7. API usage is recorded against the tenant and can later be synchronized to Stripe.

![Secure request lifecycle](assets/image3.png)

*Request lifecycle — tenant resolution and authorization must happen on the server.*

## 4. Core Modules to Build

| Module | What the team builds |
|---|---|
| Tenant management | Register organizations, store tenant configuration and manage tenant status. |
| Dynamic subdomain routing | Resolve the organization from its subdomain or an approved development header. |
| Database-per-tenant isolation | Use Mongoose connections keyed by tenant; prevent cross-tenant database access. |
| Authentication | Signup/login, password hashing, JWT creation and tenant-aware verification. |
| White-label branding | Fetch tenant logo, company name and colours; apply them using CSS variables. |
| RBAC | Implement roles such as Admin, Manager and Viewer, plus granular Subject → Action → Resource permissions. |
| API usage tracking | Record API requests by tenant and aggregate usage for billing. |
| Metered billing | Use Stripe test mode and a scheduled job to synchronize usage metrics. |

## 5. Confirmed Design System

The team has confirmed the blue palette shown in the supplied reference image. Use these exact colour values consistently across the landing page, authentication screens, tenant workspace and platform administration.

| Colour role | Hex value | Recommended use |
|---|---|---|
| Deep Navy | `#223A5E` | Primary brand colour, headings, navigation and strong emphasis. |
| Deep Blue | `#355982` | Secondary surfaces, selected navigation and supporting emphasis. |
| Mid Blue | `#4D79A8` | Primary buttons, links, icons and chart series. |
| Sky Blue | `#6E9ECC` | Hover states, secondary buttons and visual accents. |
| Soft Blue | `#9FC0E3` | Subtle highlights, tags and chart fills. |
| Pale Blue | `#D0E1F2` | Cards, dividers, borders and low-emphasis backgrounds. |
| Ice White | `#F3F8FD` | Main page background and clean content surfaces. |

### Design application guidance

- Use Deep Navy (`#223A5E`) for the strongest visual anchor and primary text on light backgrounds.
- Use Ice White (`#F3F8FD`) as the main canvas to keep the interface bright and spacious.
- Use Pale Blue (`#D0E1F2`) and Soft Blue (`#9FC0E3`) for cards, panels and low-emphasis states.
- Reserve Mid Blue (`#4D79A8`) and Sky Blue (`#6E9ECC`) for interactive elements and emphasis.
- Maintain readable contrast for all text, status indicators and controls.
- Tenant branding may override selected workspace variables such as logo and primary colour, but must not weaken accessibility or alter security indicators.

![TenantOS workspace dashboard concept](assets/image5.png)

*TenantOS workspace dashboard concept — styled with the confirmed blue palette.*

## 6. Suggested Screens

- Public landing page and navigation
- Login and signup
- Platform administrator dashboard
- Tenant workspace dashboard
- Organization and user management
- Roles and permissions matrix
- API usage and billing
- Branding and workspace settings

## 7. Development Roadmap

| Timeline | Focus | Deliverables |
|---|---|---|
| Week 1 — Foundation | Repository, React/Vite, Express and Master Database. | Tenant registration and tenant resolution. |
| Week 2 — Isolation & branding | Mongoose tenant connection manager and isolated data access. | Tenant-aware database connections and dynamic branding. |
| Week 3 — Authentication & RBAC | Signup/login, JWT, roles, permissions and guarded routes. | Backend authorization and permission-aware UI. |
| Week 4 — Usage, billing & testing | Usage logs, aggregation, Stripe test mode and scheduled sync. | Billing integration and security tests. |

## 8. Recommended Technology Stack

| Area | Suggested tools |
|---|---|
| Frontend | React + Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express.js, node-cron |
| Database | MongoDB Atlas Free tier for development, or local MongoDB |
| ODM | Mongoose |
| Authentication | jsonwebtoken and bcryptjs |
| UI | Lucide React, Recharts, Google Fonts; optional Framer Motion |
| Testing | Postman, browser developer tools and automated tests |
| Collaboration | Git and GitHub |
| Billing | Stripe Test Mode |

## 9. Suggested Team Work Split

Adapt this split to the actual team size. Agree on API contracts and shared component conventions before parallel implementation.

| Work area | Responsibilities |
|---|---|
| Frontend — Core UI | Landing, authentication screens, layout, navigation and responsive design. |
| Frontend — Tenant workspace | Dashboard, organization settings, branding preview and tenant-aware routing. |
| Frontend — RBAC and billing | Users, roles, permission matrix, API usage and billing screens. |
| Backend — Tenant infrastructure | Master DB, tenant registry, subdomain resolver and connection manager. |
| Backend — Security | Authentication, tenant-aware JWT verification, RBAC middleware and security tests. |
| Backend — Usage and billing | Usage logs, aggregation, Stripe test integration and scheduled sync. |

## 10. Security & Implementation Rules

- Resolve the tenant on the backend; never trust a tenant database name sent by the browser.
- Verify that the authenticated user belongs to the resolved tenant on every protected request.
- Use a safe tenant registry lookup and allowlisted connection configuration; never accept arbitrary connection strings from requests.
- Use separate tenant database models/connections carefully and handle connection lifecycle, caching and pool limits.
- Enforce RBAC in backend middleware. Hiding a button in React is not security by itself.
- Keep secrets in environment variables and never commit `.env` files to GitHub.
- Test cross-tenant access deliberately: a token from Tenant A must not retrieve Tenant B data.

## 11. First Team Milestone

**Start small: prove the multi-tenant foundation first.**  
Use only two demo tenants — Acme and Globex — before expanding the feature set.

1. Register Acme and Globex in the Master Database.
2. Resolve their different subdomains in Express.
3. Connect each request to the correct tenant database.
4. Create one user in each tenant and authenticate them.
5. Show different logos or primary colours in the same React codebase.
6. Attempt a cross-tenant request and confirm the backend blocks it.

If this milestone works reliably, the team has demonstrated the central idea of TenantOS.

## 12. Important Scope Clarification

TenantOS is not an e-commerce marketplace and does not automatically create different industry-specific websites. It is shared business software that gives each organization its own workspace, data, branding, users, permissions and usage records.

The team should build the common platform first and add industry-specific business modules only if they are explicitly required by the project specification.

---

## Team Summary

**One platform. Multiple organizations. Independent workspaces. Complete data isolation.**
