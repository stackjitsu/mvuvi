---
name: Coastal Fieldwork Utility
colors:
  surface: "#e5fff8"
  surface-dim: "#bce2d9"
  surface-bright: "#e5fff8"
  surface-container-lowest: "#ffffff"
  surface-container-low: "#d5fcf2"
  surface-container: "#cff6ed"
  surface-container-high: "#caf0e7"
  surface-container-highest: "#c4eae1"
  on-surface: "#00201b"
  on-surface-variant: "#3e4947"
  inverse-surface: "#113630"
  inverse-on-surface: "#d2f9f0"
  outline: "#6e7977"
  outline-variant: "#bec9c6"
  surface-tint: "#066a61"
  primary: "#00514a"
  on-primary: "#ffffff"
  primary-container: "#086b62"
  on-primary-container: "#98e8dd"
  inverse-primary: "#85d5c9"
  secondary: "#8d4f05"
  on-secondary: "#ffffff"
  secondary-container: "#feac60"
  on-secondary-container: "#754000"
  tertiary: "#862325"
  on-tertiary: "#ffffff"
  tertiary-container: "#a63a3a"
  on-tertiary-container: "#ffcecb"
  error: "#ba1a1a"
  on-error: "#ffffff"
  error-container: "#ffdad6"
  on-error-container: "#93000a"
  primary-fixed: "#a1f1e5"
  primary-fixed-dim: "#85d5c9"
  on-primary-fixed: "#00201d"
  on-primary-fixed-variant: "#005049"
  secondary-fixed: "#ffdcc1"
  secondary-fixed-dim: "#ffb878"
  on-secondary-fixed: "#2e1500"
  on-secondary-fixed-variant: "#6c3a00"
  tertiary-fixed: "#ffdad7"
  tertiary-fixed-dim: "#ffb3af"
  on-tertiary-fixed: "#410005"
  on-tertiary-fixed-variant: "#852225"
  background: "#e5fff8"
  on-background: "#00201b"
  surface-variant: "#c4eae1"
typography:
  headline-xl:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 32px
    fontWeight: "700"
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 26px
    fontWeight: "700"
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 24px
    fontWeight: "600"
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 21px
    fontWeight: "600"
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 19px
    fontWeight: "600"
    lineHeight: 26px
  headline-sm:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 17px
    fontWeight: "600"
    lineHeight: 24px
  body-lg:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 16px
    fontWeight: "400"
    lineHeight: 24px
  body-md:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 15px
    fontWeight: "400"
    lineHeight: 22px
  body-sm:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 13px
    fontWeight: "400"
    lineHeight: 18px
  label-lg:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 15px
    fontWeight: "600"
    lineHeight: 20px
  label-md:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 13px
    fontWeight: "600"
    lineHeight: 18px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
    fontSize: 11px
    fontWeight: "600"
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-tablet: 1.5rem
  margin-desktop: 2.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

The design system establishes a durable, quiet, and highly functional workspace built for maritime waste monitoring, environmental logging, and community field verification along coastal waters. The visual tone is grounded, calm, and unmistakably utilitarian—distinctly rejecting generic corporate SaaS tropes, excessive polish, and artificial synthetic styling.

Rooted in high-sunlight outdoor readability and immediate operational clarity, the design favors flat, tactile paper-like surfaces, restrained tinting, high ink contrast, and robust ergonomics. Every interaction respects offline-first realities and field conditions where wet hands, glare, and rapid data capture predominate.

Key stylistic tenets:

- **Utilitarian Field Tool:** Direct visual hierarchy, zero ornamental animations, no decorative emoji, no gradients, and strictly functional color accents.
- **Bilingual Primacy:** Native parity between English and Kiswahili across all views, ensuring labels fit varied linguistic lengths without truncation or layout breakage.
- **Physical Legibility:** Sturdy layout structures, generous touch targets, and clear structural separators that simulate physical field logbooks.

## Colors

The palette is drawn directly from littoral work environments—brackish water, salt-sprayed wood, pale sand, and oxidation. It enforces rigorous contrast requirements (WCAG AAA for text whenever feasible) to counter outdoor daylight glare.

### Palette Architecture

- **Primary (`#087986`):** Sea-green used for primary actions, selected indicators, and key milestones.
- **Strong Primary (`#075d6a`):** Deep brand shade for interactive states (hover, active) and high-priority glyphs.
- **Soft Primary Tint (`#d7ebe5`):** Calm contextual wash for active rows, badge backdrops, and active toggle markers.
- **Canvas Base (`#f3f6f3`):** Warm off-white canvas base providing an organic, low-strain background tone.
- **Paper Surface (`#ffffff`):** Pure white container surfaces for cards, forms, and actionable sheets.
- **Muted Surface (`#e7efeb`):** Subtle tinted fill for table headers, inactive card regions, and secondary toolbars.
- **Text & Ink:**
  - **Deep Marine Ink (`#173b35`):** Primary reading ink for headlines, body copy, and iconography.
  - **Muted Ink (`#526963`):** Secondary metadata, helper notes, timestamps, and placeholder labels.
- **State & Signals:**
  - **Warning / Sand-Orange (`#bd762f`):** Hazard alerts, unverified submissions, and urgent review flags.
  - **Danger / Muted Red (`#a83c3c`):** Critical alerts, hazardous marine debris flags, and destructive actions.
- **Structural Outlines & Focus:**
  - **Quiet Grey-Green Border (`#cbd8d3`):** Deliberate, crisp boundaries for inputs, dividers, and card outlines.
  - **Focus Teal (`#0c8175`):** 2px offset solid outline for complete keyboard and assistive navigation clarity.

## Typography

To guarantee instant local caching, zero-network latency, and immediate rendering in low-bandwidth shoreline settings, the typography uses the native operating system sans-serif font stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`).

### Rules & Hierarchy

- **Sentence-Case Standard:** All interface copy, buttons, labels, and status badges use sentence-case (e.g., "Ripoti mpya" / "New report"). Never use all-caps, which strains quick readability in sunlight.
- **Bilingual Accommodation:** Kiswahili phrases typically require 15% to 30% more horizontal length than English counterparts. Typography sizes are calibrated to ensure titles and labels do not break unpredictably on narrow viewports.
- **Tabular Numerics:** For coordinates (GPS), tonnage weights, and incident counts, font features must apply `font-variant-numeric: tabular-nums` to maintain aligned tabular readability.

## Layout & Spacing

The layout adheres to a structured, responsive grid that respects practical field boundaries on mobile PWA views while scaling to a balanced operational dashboard on larger displays.

### Form Factors & Grid Strategy

- **Mobile (up to 640px):** Single-column layout. Margin is set to `1rem` (16px) with an inner element gap of `1rem`. Action anchors and submit trays are fixed to the base with safe-area insets.
- **Tablet (641px – 1024px):** 6-column fluid grid. Margin is `1.5rem` (24px) with `1rem` (16px) gutters. Forms transition into structured two-column pairings.
- **Desktop (1025px and above):** 12-column fixed-max layout centered at `1120px` max-width. Margin expands to `2.5rem` (40px) with `1.5rem` (24px) gutters, preventing expansive or loose scanning distances.

### Density & Touch Targets

A strict minimum interactive footprint of `44px × 44px` is maintained across all buttons, segmented controls, inputs, and list rows to support reliable field usage.

## Elevation & Depth

Depth in this design system is established entirely through physical tone changes and structural boundaries rather than artificial optical elevation. Heavy blurs, drop shadows, and glowing overlays are completely excluded.

### Layering Model

1. **Canvas Layer (`#f3f6f3`):** The foundational substrate representing the physical ambient environment.
2. **Surface Paper (`#ffffff`):** Dedicated actionable cards and working sheets sit flat against the canvas, delineated by a solid 1px quiet grey-green border (`#cbd8d3`).
3. **Muted Inset (`#e7efeb`):** Recessed containers, form control wells, and secondary grouped sections sit flush within paper containers.
4. **Modal Sheets & Overlays:** PWA bottom sheets and dialogs use a pure white surface with a prominent top structural border (`#cbd8d3`) and a crisp, low-diffuse structural shadow (`0 2px 8px rgba(23, 59, 53, 0.08)`), framed against an accessible darkened veil (`rgba(23, 59, 53, 0.4)`).

## Shapes

The shape language uses soft, grounded geometries (`roundedness: 1`). Corner radii are modest and restrained to reflect physical notebooks, printed charts, and structural marine signage.

- **Base Radius (`0.25rem` / 4px):** Applied to badges, table cells, and compact utility elements.
- **Control Radius (`0.5rem` / 8px):** Applied to inputs, buttons, and compact controls.
- **Card Radius (`1rem` / 16px):** Applied to content cards, workspace surfaces, modal sheets, and primary callouts.
- **Full Radius (Pill):** Reserved exclusively for status indicators, counter badges, and the dedicated bilingual language switcher pill to indicate an isolated switch component.

## Components

### Buttons

- **Primary:** Background `#087986` (brand), text `#ffffff`, border none. Hover/active shifts to `#075d6a` (brand-strong). Minimum height 44px, padding 0 20px, font weight 600.
- **Inverse contexts:** Ocean-deep (`#0a3c4b`) is reserved for inverse surfaces and workspace heroes; it is not the primary action color on paper surfaces.
- **Secondary / Outlined:** Background `#ffffff`, text `#173b35`, border 1px solid `#cbd8d3`. Active background `#e7efeb`.
- **Destructive:** Background `#ffffff`, text `#a83c3c`, border 1px solid `#a83c3c`. Active background `#a83c3c` with `#ffffff` text.
- **Focus State:** 2px solid `#0c8175` with 2px offset.

### Bilingual Toggle (EN / SW)

- Fixed or top-app-bar persistent component.
- Segmented container with `#e7efeb` fill, 1px border `#cbd8d3`, 4px padding.
- Active language pill has `#086b62` background, `#ffffff` text, font weight 600, smooth 150ms opacity transition. Inactive segment has `#526963` text, hover `#173b35`.

### Form Fields & Inputs

- Height 48px to comfortably exceed touch standards.
- Background `#ffffff`, border 1px solid `#cbd8d3`, text `#173b35`, placeholder `#526963`.
- Focus state switches border to `#0c8175` with an accompanying outline.
- Labels are placed strictly above fields in sentence case using `label-md` in `#173b35`.

### Chips & Status Badges

- Sentence-case text, 4px corner radius, padding `4px 10px`.
- **Normal / Verified:** Background `#d7ebe5`, text `#05534d`.
- **Pending / In Review:** Background `#fdf2e9`, text `#bd762f`, border 1px solid `#f0d5be`.
- **Hazard / Critical:** Background `#fbebeb`, text `#a83c3c`, border 1px solid `#f3c8c8`.

### Cards & Work Items

- Background `#ffffff`, border 1px solid `#cbd8d3`, border-radius 8px, padding 16px.
- No hover floating; hover state changes border to `#086b62` for clickable items.

### Inverse Workspace Hero

- Used once per workspace home (`/fisher`, `/environment`, `/bmu`) as the single brand-emphasis surface.
- Background `#0a3c4b` (ocean-deep), primary text `#ffffff`, supporting text `#d2f9f0`.
- Flat surface: no diffuse drop shadow; the hero sits directly on the canvas.
- Holds one primary action and at most one secondary action; the primary action uses the inverse (seafoam/white) treatment.
- The workspace chooser does not use a hero — it is navigation, not a destination.

### Lists & Incident Rows

- Minimum row height 56px.
- Separated by 1px solid `#cbd8d3` dividing lines.
- Tapping triggers instantaneous active highlight in `#e7efeb`.
- Left-aligned primary incident type, right-aligned status chip and timestamp.

### Checkboxes & Radios

- Box size 20px × 20px embedded in a 44px × 44px hit-box container.
- Unchecked: 1.5px solid `#526963` on `#ffffff`. Checked: `#086b62` fill with white checkmark.

### Offline Sync Status Bar

- Fixed utility strip above or below the navigation view.
- Background `#e7efeb`, border-bottom 1px solid `#cbd8d3`, text `#173b35`, height 36px.
- Displays unambiguous synchronization state (e.g., "Imesawazishwa / Synced" or "Ripoti 3 zinasubiri mtandao / 3 reports queued offline").
