# Role-aware reporter home dashboard — component design pass

Status: design in progress — Batch 1 aligned to the role-aware workspaces introduced upstream (`92b1028`).
Authority context: `docs/design/DESIGN.md` (design system), `docs/design/dashboard-wireframes.md`, and the current role-aware implementation (`workspace-chooser.tsx`, `reporter-home-overview.tsx`, `field-operations-shell.tsx`).
Updated: 2026-11-06

## Dashboard purpose

**Question:** Which workspace am I in, and what can I do now?

The reporter home is now role-aware. `/dashboard` resolves the reporter's field-workspace access: a single permitted workspace redirects there, no field access redirects to `/fisher`, and a reporter with both BMU and environmental access sees a **workspace chooser**.

## Routing and shells (as implemented)

| Route | Shell | Content |
|---|---|---|
| `/dashboard` | `FieldOperationsShell` | `WorkspaceChooser` (multi-role) or redirect |
| `/fisher` | `ReporterShell` | `ReporterHomeOverview` (fishing dashboard) |
| `/environment` | `FieldOperationsShell` | `EnvironmentalWorkspace` (access-gated) |
| `/bmu` | `FieldOperationsShell` | BMU workspace (access-gated) |

## Component sequence

1. Field operations shell — **reviewed: aligned**
2. Workspace chooser — **reviewed: divergences noted**
3. Fisher home hero — **reviewed: divergences noted**
4. Environmental workspace — pending review
5. BMU workspace — pending review
6. Fisher landings/profile cards — pending review

## Batch 1 findings — alignment review

### 1. Shell (`FieldOperationsShell`) — aligned

- Paper header (`bg-surface`) on canvas body; Mvuvi mark links to `/dashboard`.
- Workspace nav is access-gated: BMU station, Coastal waste, My fishing records.
- Compact locale switcher + sign-out in the header.
- Consistent with DESIGN.md paper/ink hierarchy and 44px-class touch targets.

### 2. Workspace chooser — paper cards, with divergences

- Cards use paper surface (`bg-surface`), 1px border, icon tile, title, description, and an "Open workspace" affordance.
- **Divergence — shadows/hover lift:** `shadow-sm` plus `hover:-translate-y-0.5 hover:shadow-lg`. DESIGN.md excludes decorative shadows and hover floating; its rule is "No hover floating; hover state changes border to `#086b62`".
- **Divergence — uppercase eyebrow:** "Mvuvi coastal operations" is rendered uppercase; DESIGN.md requires sentence case for interface copy.
- Advisory note (sand/signal left border) is consistent with the signal palette and the "not official registration" boundary.

### 3. Fisher home hero — divergence to decide

- Ocean-deep (`#0a3c4b`) hero card, white text, `shadow-[0_18px_55px_rgba(10,60,75,0.17)]`, two actions:
  - Primary: "Check my landings and money" (seafoam fill)
  - Secondary: "Add a personal catch note" (outlined)
- DESIGN.md favors flat paper surfaces; heavy diffuse shadows are excluded except for modal sheets. The dark hero introduces a second visual language next to the paper shell.
- **Decision needed:** keep the ocean-deep hero as a documented fisher-brand exception, or restyle it to the paper/ink system.

### Open questions — Batch 1

- Should fisher, environment and BMU homes share one hero treatment?
- Do we bring chooser cards back to the flat paper rule (remove shadow/lift, use border-change hover)?
- Kiswahili labels for the new workspace copy (native review required).

## Next batches

- Batch 2: Environmental workspace components (assigned image review, referral preparation).
- Batch 3: BMU workspace components (landings, trip details, weights).
- Batch 4: Fisher landings/profile cards (linked landings, sale and trip costs).

## Acceptance for Batch 1 (design)

- Role-aware routing is reflected in the design, not the older single-screen home.
- Paper/ink hierarchy and access boundaries are explicit.
- Every divergence from DESIGN.md is recorded with a decision (keep as exception or restyle).
- No fake/synthetic data introduced at this layer.
