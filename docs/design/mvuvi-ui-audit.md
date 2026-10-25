# Mvuvi UI audit and redesign direction

Status: proposed direction; implementation has not started.
Date: 2026-10-25

## Scope

This audit covers the current reporter sign-in, offline workspace and staff/ops entry
surfaces. It does not change authentication, report behavior, API contracts, service-worker
policy, ML behavior or data access.

The application is a mobile-first community waste-reporting PWA. The user should understand
three things quickly:

1. Mvuvi helps them record a real waste observation.
2. A local draft is not yet a submitted report.
3. An AI suggestion is not a human or environmental verification.

## Current evidence

The installed taste inspector was run against the live local app at:

- `/sign-in`
- `/offline`
- `/ops`

It rendered 1440px, 768px and 390px views. Temporary screenshots were inspected locally
and then removed from the checkout. The earlier browser acceptance screenshots remain the
behavioral evidence; they are not visual-design approval.

### Findings

- **Generic identity:** the UI is primarily Arial, pale slate backgrounds, rounded white
  cards and teal buttons. It reads as a starter form rather than a coastal reporting tool.
- **Weak first-screen composition:** sign-in is a centered card surrounded by a large empty
  field; offline and disabled-ops screens leave most of the desktop viewport empty.
- **Resting elevation is overused:** multiple cards use shadows where a quiet surface tone or
  border would be clearer and calmer.
- **Micro-label noise:** ops uses tiny uppercase/tracked labels and status pills. This reduces
  readability and conflicts with the product's bilingual, mobile-first audience.
- **App semantics are incomplete:** the offline surface has no `h1` according to the inspector;
  the ops surface has no heading hierarchy visible to the app inspector.
- **Staff surface has no useful state:** `/ops` currently communicates only that the console is
  disabled. It should eventually be the shell for operations, analytics, hotspots and response
  modules, with honest empty states rather than a blank canvas.
- **Mobile is structurally acceptable but not intentionally composed:** the sign-in form fits,
  but the hierarchy and language switcher need clearer grouping and stronger product identity.

## Direction

Use a **light framed-sheet workspace** with a coastal field palette, not a dark dashboard kit
and not a generic landing-page hero.

The direction is:

- Warm off-white ground and paper-like work surface.
- Deep marine ink for text and navigation.
- One sea-green/teal action color used sparingly for primary actions and active data.
- A restrained sand/reef accent for warnings or environmental signals, never as decoration.
- Quiet borders and tone steps instead of shadows on resting panels.
- System sans typography for reliable offline/mobile rendering; no remote font dependency in
  the first redesign pass.
- Sentence-case labels, no eyebrow caps, no decorative gradients, no emoji icons and no
  unexplained metric tiles.

The product-specific idea is:

> A Mvuvi screen should feel like a field notebook that turns one observation into a clear,
> private next step.

For reporter screens, the dominant object is the report/photo and its state. For staff screens,
the dominant object is the next operational decision: a failed job, an automated signal or a
work queue—not decorative KPIs.

## Shared token proposal

Use Tailwind v4 CSS tokens in `src/app/globals.css`; components should consume semantic tokens,
not raw hex values.

```css
--color-canvas: #f3f5f2;
--color-surface: #ffffff;
--color-surface-muted: #e8eeea;
--color-ink: #18312d;
--color-ink-muted: #526963;
--color-primary: #086b62;
--color-primary-strong: #05534d;
--color-primary-soft: #d7ebe5;
--color-signal: #c27a32;
--color-danger: #b63c3c;
--color-border: #cbd8d3;
--color-focus: #0c8175;
```

These are a starting proposal, not a license to replace the existing UI in this audit task.
Contrast must be checked for every foreground/background pair. Body text remains at least 16px
on mobile; controls remain at least 44px high with 8px spacing between touch targets.

## Reporter workspace

### Navigation

Desktop uses a simple wordmark and a small number of labelled destinations. Mobile uses a
compact top bar or bottom navigation with no more than five labelled destinations. The same
navigation order must survive deep links.

### Screen questions

- Sign-in: **Can I enter my private reporter space?**
- Register: **Can I create my reporter account and understand verification?**
- Offline: **What can I safely recover on this device?**
- Reporter dashboard: **What happened to my reports?**
- New report: **Can I capture and save this observation without losing it?**
- Report detail: **What is the current submission and AI-suggestion state?**

The report form should use one dominant primary action at a time. Draft, submitted and AI
states must remain visually and verbally separate.

## Unified staff workspace

Use one staff shell with protected modules rather than four unrelated dashboards:

```text
/staff/operations
/staff/analytics
/staff/hotspots
/staff/response
```

The current development token is not a production auth design. The future shell needs role-based
backend authorization. Analytics and hotspot views must use aggregated signals; they must not expose
raw reporter identities or exact public coordinates. Institutional response is not implemented and
must have an honest unavailable/empty state until its data contract exists.

### Staff screen questions

- Operations: **What needs attention in the classification pipeline?**
- Analytics: **What pattern is changing over the selected period?**
- Hotspots: **Where are automated waste signals clustering, and how certain is that signal?**
- Response: **Which authorized signal has a next action?**

No invented counts, charts, hotspots or response records should be added merely to make the screen
look full.

## Implementation order

1. Review and approve this direction.
2. Add semantic Tailwind tokens and a small shared primitive layer.
3. Redesign sign-in/register and the reporter shell.
4. Redesign offline and report states.
5. Redesign reporter dashboard/detail surfaces.
6. Create the unified staff shell and improve the operations view.
7. Add only provider-neutral map/location presentation; do not choose a tile provider.
8. Run browser/accessibility/visual review at 390, 768 and 1440 widths in English and Kiswahili.

Each implementation task must preserve the existing route behavior and run the relevant browser
and configured checks. No backend or auth changes are part of the visual redesign unless a separate
approved task is created.

## Explicit non-goals

- No React Native migration.
- No Tailwind version migration.
- No new map provider.
- No hotspot algorithm or public map in the visual redesign.
- No human-review requirement; uncertain AI outputs remain clearly labelled as automated signals.
- No fabricated production metrics, testimonials, photos, accounts or response records.
