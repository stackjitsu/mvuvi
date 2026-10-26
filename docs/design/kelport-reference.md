# Kelport reference and reporter UI alignment

Reviewed 2026-10-26: https://www.kelportteas.com/ and its public `css/style.css`.

## What the reference actually uses

- Deep ink `#0b2a1f`, reading text `#16201b`, muted text `#56625b`.
- White surfaces and mist `#f3f6f1`; structural lines `#cfd8cb`.
- Inter with a system-font fallback, strong headings and consistent container gutters.
- A large photographic marketing hero. This is not appropriate for Mvuvi's reporting forms.
- Zero-radius structural styling alongside 6px buttons; its buttons also have shadows.
- A gradient token exists in the CSS. Mvuvi will not adopt gradients or that button shadow treatment.

No Kelport photographs, logo, copy or CSS have been imported into the application.

## Mvuvi decisions

Keep the user-approved neutral canvas, local system typography and restrained sea-green accent.
Borrow the reference's hierarchy and consistent spacing, not its marketing composition.

Reporter creation, detail, classification, saved drafts and offline surfaces should use:

- Semantic Tailwind v4 utilities (`bg-surface`, `border-border`, `text-ink`).
- Flat bordered working sheets rather than floating rounded cards.
- Sentence-case section labels and consistent heading weights.
- At least 44px action targets and explicit keyboard focus for form controls.
- Neutral local-draft notices, reserving warning/error colors for actual warning/error states.
- Tabular numerals on coordinates and dates where appropriate.
- One real location form, not a decorative grid/pin masquerading as a map.

This is presentation-only. Preserve existing validation, draft persistence/account isolation,
GPS permission and confirmation, report ownership, private photos, AI result semantics and retry rules.
The standalone offline workspace remains separate from the authenticated shell so its cached-shell
and remembered-account boundaries are not changed.

The downloaded Stitch document is an upstream design reference. The later user-approved neutral
palette and these UI decisions take precedence over its saturated surface palette and verified/sync
wording where those would contradict the product contract.
