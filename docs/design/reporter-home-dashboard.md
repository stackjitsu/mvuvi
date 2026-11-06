# Role-aware reporter home dashboard — component design pass

Status: design pass complete — Batch 1 (shell / chooser / hero), Batch 2 (environmental workspace), Batch 3 (BMU workspace) and Batch 4 (fisher landings/profile cards) aligned; system-wide decisions resolved.
Authority context: `docs/design/DESIGN.md` (design system), `docs/design/dashboard-wireframes.md`, and the current role-aware implementation (`workspace-chooser.tsx`, `reporter-home-overview.tsx`, `field-operations-shell.tsx`, `environmental-workspace.tsx`, `bmu-workspace.tsx`, `fisher-landings-card.tsx`, `fisher-profile-card.tsx`).
Updated: 2026-11-06

## Dashboard purpose

**Question:** Which workspace am I in, and what can I do now?

The reporter home is role-aware. `/dashboard` resolves the reporter's field-workspace access: a single permitted workspace redirects there, no field access redirects to `/fisher`, and a reporter with both BMU and environmental access sees a **workspace chooser**.

## Routing and shells (as implemented)

| Route          | Shell                  | Content                                     |
| -------------- | ---------------------- | ------------------------------------------- |
| `/dashboard`   | `FieldOperationsShell` | `WorkspaceChooser` (multi-role) or redirect |
| `/fisher`      | `ReporterShell`        | `ReporterHomeOverview` (fishing dashboard)  |
| `/environment` | `FieldOperationsShell` | `EnvironmentalWorkspace` (access-gated)     |
| `/bmu`         | `FieldOperationsShell` | BMU workspace (access-gated)                |

## Component sequence

1. Field operations shell — **reviewed: aligned**
2. Workspace chooser — **reviewed: aligned (flat paper rule)**
3. Inverse workspace hero — **reviewed: aligned (documented in DESIGN.md)**
4. Environmental workspace — **reviewed: fixes applied**
5. BMU workspace — **reviewed: fixes applied**
6. Fisher landings/profile cards — **reviewed: fixes applied**

## Batch 1 — shell, chooser, inverse hero

### Shell (`FieldOperationsShell`) — aligned

- Paper header (`bg-surface`) on canvas body; Mvuvi mark links to `/dashboard`.
- Workspace nav is access-gated: BMU station, Coastal waste, My fishing records.
- Compact locale switcher + sign-out in the header.
- Consistent with DESIGN.md paper/ink hierarchy and 44px-class touch targets.

### Workspace chooser — resolved

- Flat paper cards (`bg-surface`, 1px border); no decorative shadow and no hover lift.
- Hover changes the border to brand, per the DESIGN.md rule.
- Eyebrow copy is sentence case (uppercase styling removed).
- Advisory note (sand/signal left border) keeps the "not official registration" boundary.

### Inverse workspace hero — resolved

- The ocean-deep hero is now a documented component — **Inverse Workspace Hero** in `DESIGN.md`.
- Used once per workspace home (`/fisher`, `/environment`, `/bmu`): ocean-deep `#0a3c4b`, white/seafoam text, flat (no diffuse shadow), one primary and at most one secondary action.
- Fisher hero shadow removed so all three workspaces match; the chooser deliberately has no hero.

## Batch 2 — Environmental workspace (`/environment`)

**Question:** Which assigned image needs evidence review, and what referral should I prepare?

### Components

1. **Inverse hero** — "Coastal waste workspace" / "Coastal evidence review" plus a scope sentence (original image upload, authorised review, no live drone connection, referral does not send).
2. **Assigned-site selector** — labelled select on paper surface, 48px height.
3. **Import original image form** (`environment_operator` only) — file, survey reference, capture time, camera GPS, observed waste position, save action.
4. **Notice** — `aria-live="polite"` on `brand-soft`.
5. **Environmental evidence list** — paper survey cards: private photo, survey reference, SHA-256, capture and position details, review status; referral-prepared notice with download; prepare-referral form and human-review controls for `environment_reviewer`.

### Findings

- ✅ Hero, cards and forms follow the paper/ink hierarchy; capability gates (operator vs reviewer) are explicit.
- ✅ Empty states are first-class paper cards; the private photo route rechecks site capability.
- ✅ Loading and error states now use paper/alert surfaces (previously bare text).
- ✅ Referral-prepared warning now uses `signal`/`sand` tokens (previously raw Tailwind amber).
- ✅ Action controls raised from 40px (`min-h-10`) to 44px (`min-h-11`).
- ✅ Primary actions now use the design-system brand sea-green (`bg-brand`, hover `bg-brand-strong`) instead of ocean-deep. Ocean-deep remains reserved for inverse surfaces and workspace heroes.
- ✅ Card radius: 16px (`rounded-2xl`) documented as the workspace card standard in DESIGN.md; 8px remains for controls and compact elements.

### Resolved decisions (system-wide)

- Primary action color: **brand sea-green `#087986`** with `#075d6a` hover, matching the shared `Button` primary variant and DESIGN.md.
- Card radius: **16px (`rounded-2xl`)** for content cards and workspace surfaces; 8px for inputs/buttons; 4px for badges.
- Kiswahili copy review for the new workspace strings remains open (native review required).

## Batch 3 — BMU workspace (`/bmu`)

**Question:** Which landing did this station record, and what still needs verification?

### Components

1. **Inverse hero** — "BMU operations" / "BMU landing station" plus a scope sentence (trip context and weights recorded once, a different authorised checker verifies, no financial receipts).
2. **Assigned BMU site selector** — labelled select on paper surface, 48px.
3. **Station stats** — three paper stat cards: fisher participants, pending verification, recent landing records.
4. **Add fisher participant** (`canRecord`) — disclosure on paper surface; reference and licence fields remain explicitly unverified.
5. **Record a landing** (`canRecord`) — participant select, reference panel, trip fields (date, vessel, gear, fishing ground, duration), late-entry checkbox, species/weight batches, save-for-checking action.
6. **Site landings list** — paper landing cards with participant, time, status pill, vessel/gear/ground metadata, species batch list, and "Verify this landing" for authorised checkers.

### Findings

- ✅ Inverse hero, paper cards, stat cards and status pill follow the design system; capability gates (record vs verify) are explicit; late-entry provenance and the "no financial receipts" boundary are visible.
- ✅ Loading and error states now use paper/alert surfaces (previously bare text).
- ✅ Error/notice messages now use `danger` / `brand-soft` tokens (previously raw Tailwind amber).
- ✅ All form fields and action controls raised to 44px (`min-h-11`); the shared `Field` input was 40px, so every trip and species input improved.
- ✅ Primary actions migrated to brand sea-green (`bg-brand` / `bg-brand-strong`).
- ✅ Card radius documented as 16px for workspace surfaces (8px controls, 4px badges).

## Batch 4 — Fisher landings and profile cards (`/fisher`)

**Question:** What did my BMU link to me, and what money have I actually received?

### Components

1. **Landings header** — eyebrow "Your fishing account" / h2 "My BMU landings and money" plus a scope sentence.
2. **Finance metrics** — four paper metric cards: checked catch weight, sale money received, costs recorded, net-so-far (with "not enough data yet" honesty).
3. **Incomplete-data warning** — catches needing sale or cost details; net is not shown for them.
4. **Landing disclosures** — paper cards: site, date, late-entry marker, total kg, species, status pill, trip details, per-catch finance editor (sale status, amount, costs, costs-complete confirmation), save action.
5. **Profile card** — private BMU/KeFS/licence/vessel/gear details in a disclosure; self-reported source note; save action.

### Findings

- ✅ Paper cards, status pills, metric cards, disclosures and honesty rules (no zero for unknown, net only when complete) align with the design system and product boundaries.
- ✅ Loading and error states now use paper/alert surfaces.
- ✅ Error notices now use the `danger` tone instead of success `brand-soft`.
- ✅ Raw Tailwind amber warning now uses `signal` / `sand` tokens.
- ✅ Raw `red-700` / `emerald-800` net-result colors now use `danger` / `brand-strong` tokens.
- ✅ All inputs and action controls raised to 44px (`min-h-11`).
- ✅ Decorative `shadow-sm` removed from the profile card.
- ✅ Primary actions migrated to brand sea-green (`bg-brand` / `bg-brand-strong`).
- ✅ Card radius documented as 16px for workspace surfaces (8px controls, 4px badges).

## System-wide follow-ups

- ✅ Elevation sweep: decorative shadows removed from product surfaces — landing hero, demo hub hero, auth card, coastal brief card and select, reviewer hero CTA, and the mobile bottom navigation. The sign-out modal now uses the documented structural shadow (`0 2px 8px rgba(23,59,53,0.08)`) with no backdrop blur.
- ✅ Kiswahili coverage audit: 200 `t()` keys across the new workspaces, 0 missing from `englishMessages`, 0 untranslated (only `kg`, which is intentionally identical). Remaining raw strings are the brand name "Mvuvi" and the technical "SHA-256:" prefix. Native copy review still recommended.

## Design pass status

All four batches are complete, both system-wide decisions are resolved (brand primary actions, 16px workspace card radius), and the elevation and Kiswahili coverage sweeps are done. Remaining work is native Kiswahili copy review.

## Acceptance (design)

- Role-aware routing is reflected in the design, not the older single-screen home.
- Paper/ink hierarchy and access boundaries are explicit.
- Every divergence from DESIGN.md is recorded with a decision (keep as exception or restyle).
- No fake/synthetic data introduced at this layer.
