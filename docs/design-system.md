# TenantOS Design System

**Author:** sathyappriyacs
**Used by:** everyone designing or building TenantOS screens (Figma and React)

This file is the single source of truth for colors, fonts, spacing and components. If a screen needs something that is not listed here, ask the team before adding it.

---

## 1. Color palette

The team's palette is seven shades of blue, from dark to light.

| Name | Hex | Use |
|------|-----|-----|
| Navy | `#223A5E` | Headings, sidebar, button pressed state |
| Primary blue | `#355982` | Main buttons, links, active menu item |
| Mid blue | `#4D79A8` | Button hover, secondary buttons, icons |
| Sky blue | `#6E9ECC` | Accents, chart colors, badges |
| Light blue | `#9FC0E3` | Borders, disabled states, dividers |
| Pale blue | `#D0E1F2` | Selected rows, highlights, card tints |
| Ice white | `#F3F8FD` | Page background |

**Text rule:** use dark text (`#223A5E`) on the three lightest shades, and white text on the three darkest.

### Status colors

The blue palette has no success or error shades, so these four stay the same for every tenant.

| Meaning | Hex |
|---------|-----|
| Success | `#16A34A` |
| Warning | `#F59E0B` |
| Error | `#DC2626` |
| Info | `#0EA5E9` |

### White-label rule

Each tenant can change only three things: **logo**, **tenant name** and **primary color**. Layout, fonts, spacing and status colors never change.

## 2. Typography

- **Font family:** Inter (fallback: system sans-serif)

| Style | Size | Weight | Use |
|-------|------|--------|-----|
| Heading 1 | 32px | Bold | Page titles |
| Heading 2 | 24px | Semi-bold | Section titles |
| Heading 3 | 20px | Semi-bold | Card titles |
| Body | 16px | Regular | Normal text |
| Small | 14px | Regular | Hints, table text |

Never use text smaller than 14px.

## 3. Spacing and layout

- Use a **8px grid**: spacing values are 4, 8, 16, 24, 32, 48
- Desktop design frame: **1440 x 1024**
- Mobile design frame: **390 x 844**
- Page content width: max **1200px**, centered
- Corner radius: **8px** for cards and inputs, **6px** for buttons

## 4. Components

### Buttons

| Type | Background | Text | Use |
|------|-----------|------|-----|
| Primary | `#355982` | White | Main action on a page (one per screen) |
| Secondary | White, border `#4D79A8` | `#355982` | Other actions |
| Danger | `#DC2626` | White | Delete, suspend |
| Disabled | `#9FC0E3` | White | Not available |

Hover on primary: `#4D79A8`. Pressed: `#223A5E`.

### Inputs

- Label above the field, 14px, Navy
- Border `#9FC0E3`, focused border `#355982`
- Error: red border `#DC2626` and an error message below the field
- Required fields are marked with `*`

### Cards

- White background, 1px border `#D0E1F2`, 8px radius, 24px padding

### Tables

- Header row on `#D0E1F2`, Navy text
- Hovered row on `#F3F8FD`
- Search box and filters above, pagination below

### Navigation

- Left sidebar in Navy `#223A5E` with white text on desktop
- Active item highlighted with `#355982`
- Collapses into a menu on mobile

## 4b. Use the colors in React (CSS variables)

Put this at the top of the main CSS file so every component uses the same colors:

```css
:root {
  --color-navy: #223a5e;
  --color-primary: #355982;
  --color-mid: #4d79a8;
  --color-sky: #6e9ecc;
  --color-light: #9fc0e3;
  --color-pale: #d0e1f2;
  --color-bg: #f3f8fd;

  --color-success: #16a34a;
  --color-warning: #f59e0b;
  --color-error: #dc2626;
  --color-info: #0ea5e9;

  --font-main: "Inter", system-ui, sans-serif;
  --radius-card: 8px;
  --radius-button: 6px;
}
```

Then use them like this:

```css
.btn-primary {
  background: var(--color-primary);
  color: #fff;
  border-radius: var(--radius-button);
}
.btn-primary:hover {
  background: var(--color-mid);
}
```

For white-labeling, the app only needs to replace `--color-primary` (and the logo) when a tenant loads.

## 5. Accessibility checklist

- [ ] Text has enough contrast against its background (aim for at least 4.5:1)
- [ ] Never rely on color alone: add an icon or text for errors and statuses
- [ ] All buttons and inputs can be reached with the keyboard
- [ ] Images have alt text
- [ ] Font size is at least 14px

## 6. Figma setup for the team

1. Create **color styles** in Figma for all 11 colors above, named exactly as in this file.
2. Create **text styles** for Heading 1 to 3, Body and Small.
3. Build the button, input and card components once, then reuse them everywhere.
4. Name frames clearly, for example `Login`, `Dashboard`, `User-Management`.

## 7. Change log

| Date | Change | By |
|------|--------|----|
| 2026-12-08 | First version with the team palette | sathyappriyacs |
