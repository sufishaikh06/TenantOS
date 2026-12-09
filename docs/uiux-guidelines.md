# TenantOS UI/UX Guidelines

**Author:** sathyappriyacs
**Project:** TenantOS, Multi-Tenant B2B SaaS Architecture
**Stack:** MERN (MongoDB, Express.js, React, Node.js)

---

## 1. What is UI/UX?

- **UI (User Interface)** is how the product looks: colors, fonts, buttons, spacing and icons.
- **UX (User Experience)** is how the product feels to use: how easy it is to find things, finish tasks and avoid mistakes.

Good UI/UX means a new user can understand the app quickly without needing training.

## 2. Project Goal and Users

TenantOS lets multiple organizations ("tenants") use one shared application while keeping their data separate. Each tenant gets its own subdomain, branding and user roles.

**Main user types:**

| User | What they need |
|------|----------------|
| Super Admin | Manage all tenants, plans and billing across the platform |
| Tenant Admin | Manage their own organization: users, roles, branding, usage |
| Tenant Member | Use the product features allowed by their role |

## 3. Design Principles

1. **Simple and clean.** One main action per screen, with plenty of white space.
2. **Consistent.** The same colors, fonts and button styles on every page.
3. **Role-aware.** Users only see menus and buttons they are allowed to use (RBAC).
4. **White-label ready.** Colors and logo can change per tenant without breaking the layout.
5. **Responsive.** Works on mobile, tablet and desktop.
6. **Accessible.** Readable text, strong color contrast, keyboard-friendly forms.
7. **Clear feedback.** Show loading states, success messages and helpful error messages.

## 4. Color Palette and Typography

> These are starter values. Update them once the team agrees on a final design.

**Default colors (used when a tenant has no custom branding):**

| Purpose | Color | Hex |
|---------|-------|-----|
| Primary | Blue | `#2563EB` |
| Secondary | Slate | `#475569` |
| Success | Green | `#16A34A` |
| Warning | Amber | `#F59E0B` |
| Error | Red | `#DC2626` |
| Background | Light gray | `#F8FAFC` |
| Text | Dark slate | `#0F172A` |

**Fonts:**
- Headings: Inter, Bold
- Body text: Inter, Regular (16px)
- Code and IDs: monospace

**White-label rule:** only the primary color, logo and tenant name change per tenant. Layout, spacing and fonts stay the same.

## 5. Main Screens

1. **Landing page:** product overview and login/signup buttons
2. **Login / Signup:** email, password, tenant selection or subdomain
3. **Dashboard:** summary cards, recent activity, usage overview
4. **User Management:** list, invite, edit and remove users
5. **Roles and Permissions:** assign roles and view what each role can do
6. **Branding Settings:** upload logo, choose primary color, preview changes
7. **Billing and Usage:** API usage meter, current plan, invoices
8. **Super Admin Panel:** list of all tenants, status and plan

## 6. User Flows

**Flow 1: New tenant onboarding**
Sign up → Create organization → Choose subdomain → Set branding → Invite team → Dashboard

**Flow 2: Inviting a team member**
Dashboard → User Management → Invite user → Choose role → Send invite → User accepts and logs in

**Flow 3: Checking usage and billing**
Dashboard → Billing and Usage → View API usage → Upgrade plan (if needed)

## 7. Component Standards

- **Buttons:** primary (filled), secondary (outlined), danger (red). Same height and corner radius everywhere.
- **Forms:** label above the input, error message below it, required fields marked with `*`.
- **Tables:** search box, sortable columns and pagination for long lists.
- **Navigation:** left sidebar on desktop, collapsible menu on mobile.
- **Modals:** use only for quick confirmations such as deleting a user.

## 8. Accessibility Checklist

- [ ] Text contrast ratio of at least 4.5:1
- [ ] All buttons and inputs can be reached with the keyboard
- [ ] Images have alt text
- [ ] Errors are explained in words, not only shown with color
- [ ] Font size is never smaller than 14px

## 9. Tools

- **Figma / Canva AI:** design screens and prototypes before coding
- **React:** build the actual interface from the approved designs
- **VS Code and GitHub:** write code and share work through team branches

## 10. Team Rules

1. Follow this document when building any screen.
2. Reuse shared components instead of creating new styles.
3. Ask the team before changing colors, fonts or layouts.
4. Keep design files (Figma links or exported images) in the `docs/` folder or linked here.

## 11. Next Steps

- [ ] Team reviews and agrees on the color palette
- [ ] Create wireframes for the main screens in Figma
- [ ] Build a shared React component library (buttons, inputs, cards)
- [ ] Update this document as the design evolves
