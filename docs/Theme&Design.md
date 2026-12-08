# TenantOS — Theme & Design System Specification

**Project:** TenantOS (Multi-Tenant B2B SaaS Platform)  
**Visual Direction:** Blue Monochromatic Palette with Dynamic White-Label Overrides  
**Frontend Stack:** React (Vite), Tailwind CSS, Lucide React, Recharts, Google Fonts  

---

## 1. Design Philosophy & Visual Direction

TenantOS uses a clean, enterprise-grade **Blue Monochromatic Palette** designed for clarity, high readability, and multi-organization scalability. Because TenantOS serves multiple companies from a single codebase, the UI separates **structural platform surfaces** (navigation, canvas, borders, status badges) from **tenant-configurable brand tokens** (organization logo, display name, and primary accent color).

### Core Application Principles
- **Bright, Spacious Canvas:** Use **Ice White (`#F3F8FD`)** as the primary page background to prevent visual fatigue on data-heavy SaaS dashboards.
- **Strong Structural Anchor:** Use **Deep Navy (`#223A5E`)** for the persistent left navigation sidebar, primary headings, and high-contrast text on light surfaces.
- **Layered Surface Hierarchy:** Use **Pale Blue (`#D0E1F2`)** and **Soft Blue (`#9FC0E3`)** for KPI cards, borders, dividers, and subtle tags without heavy drop shadows.
- **Clear Interactive Hierarchy:** Reserve **Mid Blue (`#4D79A8`)** and **Sky Blue (`#6E9ECC`)** for primary buttons, active links, hover states, and data visualization series.
- **Accessibility & Security Integrity:** Tenant white-label overrides may customize workspace logos and primary brand colors, but must never reduce text contrast or alter security/status indicators.

---

## 2. Confirmed Blue Monochromatic Color Palette

All screens across the landing page, authentication flows, tenant workspace, and platform admin views must strictly adhere to these seven exact hex values:

| Color Role | Hex Value | RGB | Primary UI Usage |
| :--- | :--- | :--- | :--- |
| **Deep Navy** | `#223A5E` | `rgb(34, 58, 94)` | Sidebar background, primary brand anchor, page headings, primary body text on light backgrounds |
| **Deep Blue** | `#355982` | `rgb(53, 89, 130)` | Secondary surfaces, active/selected sidebar navigation pill, dark-surface hover states |
| **Mid Blue** | `#4D79A8` | `rgb(77, 121, 168)` | Primary CTA buttons, active links, key icons, primary chart bars/lines |
| **Sky Blue** | `#6E9ECC` | `rgb(110, 158, 204)` | Button hover states, secondary buttons, focus rings, visual accents |
| **Soft Blue** | `#9FC0E3` | `rgb(159, 192, 227)` | Subtle highlights, permission tags, secondary chart fills, selected table rows |
| **Pale Blue** | `#D0E1F2` | `rgb(208, 225, 242)` | KPI stat card backgrounds, card borders, horizontal dividers, low-emphasis panels |
| **Ice White** | `#F3F8FD` | `rgb(243, 248, 253)` | Main application canvas background, clean content surfaces, light text on Deep Navy |

---

## 3. CSS Custom Properties & White-Label Token Contract

To support real-time white-labeling without rebuilding CSS, define these root variables in `client/src/index.css`. When a tenant subdomain loads (e.g., `acme.localhost:5173` or `globex.localhost:5173`), `ThemeContext` overrides `--color-primary` and `--color-primary-hover` dynamically while falling back to the default TenantOS Blue palette.

```css
:root {
  /* Default TenantOS Blue Monochromatic Palette */
  --color-navy: #223A5E;
  --color-deep-blue: #355982;
  --color-mid-blue: #4D79A8;
  --color-sky-blue: #6E9ECC;
  --color-soft-blue: #9FC0E3;
  --color-pale-blue: #D0E1F2;
  --color-ice-white: #F3F8FD;

  /* Dynamic White-Label Tokens (Overridden per Tenant via ThemeContext) */
  --color-primary: #223A5E;
  --color-primary-hover: #355982;
  --color-accent: #4D79A8;
  --color-accent-hover: #6E9ECC;
  --brand-name: "TenantOS";
  --brand-logo: "";

  /* Semantic Surface & Text Tokens */
  --bg-canvas: #F3F8FD;
  --bg-card: #FFFFFF;
  --bg-kpi: #D0E1F2;
  --border-subtle: #D0E1F2;
  --text-primary: #223A5E;
  --text-secondary: #355982;
  --text-on-dark: #F3F8FD;
}