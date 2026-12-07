# TenantOS — Multi-Tenant B2B SaaS Architecture

**TenantOS** is an enterprise-grade B2B SaaS infrastructure built on the **MERN stack (MongoDB, Express.js, React, Node.js)**. It enables multiple organizations ("tenants") to operate on a single shared codebase while maintaining strict database isolation, dynamic subdomain routing, white-label UI branding, granular Role-Based Access Control (RBAC), and metered API billing.

---

## Core Modules & Architecture

1. **Dynamic Subdomain Routing (`Express.js`):** Middleware intercepts wildcard subdomains (e.g., `acme.localhost:5173`, `globex.localhost:5173`) or the `x-tenant-subdomain` header, queries the central Master Database, and injects the tenant's context into every request.
2. **Database-per-Tenant Isolation (`MongoDB` & `Mongoose`):** Uses dynamic Mongoose connection pooling (`mongoose.createConnection`) keyed by tenant subdomain so Company A's data is physically segregated from Company B's database.
3. **White-Label UI (`React` + `CSS Variables`):** Automatically detects `window.location.hostname`, fetches the active tenant's brand configuration (primary color, logo, company name), and updates global CSS custom properties (`--color-primary`) in real time.
4. **Granular RBAC Engine (`Node.js`):** Enforces a `Subject -> Action -> Resource` authorization matrix across roles (`Admin`, `Manager`, `Viewer`) and custom feature flags, dynamically hiding restricted UI routes and blocking unauthorized API requests.
5. **Metered Billing (`Stripe` & `node-cron`):** Tracks per-tenant API usage and runs a scheduled background job to sync usage metrics with Stripe Billing Meters.

---

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios, CSS Custom Properties
- **Backend:** Node.js, Express.js (CommonJS), `node-cron`
- **Database:** MongoDB, Mongoose (Dynamic Connection Pooling)
- **Authentication & Security:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Cross-Tenant JWT Verification
- **Billing & Version Control:** Stripe API (Metered Billing), Git & GitHub

---

## Repository Structure

```text
TenantOS/
├── docs/                   # Wireframes, Work Distribution Doc, API Docs, Security Audit & Report
├── server/
│   ├── config/             # MasterDB connection configuration
│   ├── models/
│   │   ├── master/         # Central Tenant registry schema
│   │   └── tenant/         # Tenant-isolated schemas (User, Role, Project, ApiUsageLog)
│   ├── middleware/         # Tenant resolver, JWT isolation guard, RBAC guard, usage tracker
│   ├── utils/              # Mongoose connection pool manager
│   ├── controllers/        # Route business logic
│   ├── routes/             # Express API endpoints
│   ├── jobs/               # Scheduled Stripe metered billing sync
│   └── server.js           # Express application entry point
├── client/
│   └── src/
│       ├── context/        # AuthContext & dynamic white-label ThemeContext
│       ├── hooks/          # Custom permission & tenant hooks
│       ├── services/       # Axios client with automatic subdomain & JWT headers
│       ├── components/     # Permission-aware Navbar, Sidebar & shared UI
│       └── pages/          # Auth, Workspace Dashboard, Admin RBAC Manager & Billing views
└── README.md