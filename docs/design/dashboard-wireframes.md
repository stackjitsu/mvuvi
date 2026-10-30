# Mvuvi dashboard wireframes

Status: visual refinement in progress after review of a 1920px reporter-home screenshot. The first pass was too narrow, over-decorated, and sparse; the dashboard is being rebuilt around real personal records, clear actions, and direct official marine guidance. No synthetic values are presented as live data.
Updated: 2026-10-29

These wireframes define the information hierarchy before visual implementation. They deliberately
use real product concepts and honest empty states. No invented counts, charts, hotspots, response
records or reviewer decisions should be added to make a screen look complete.

## Shared staff shell

The operations, analytics, hotspot and response views share one staff workspace rather than four
separate applications.

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ Mvuvi   Staff workspace                         Account · language · help    │
├──────────────────┬──────────────────────────────────────────────────────────┤
│ Operations        │                                                          │
│ Analytics         │  PAGE TITLE                         One primary action   │
│ Hotspots          │  Short scope/freshness sentence                         │
│ Response          │                                                          │
│                   │  ┌──────────────────────┐ ┌──────────────────────────┐  │
│ Settings          │  │ Main finding / queue  │ │ Secondary evidence       │  │
│ Sign out          │  │                      │ │                          │  │
│                   │  └──────────────────────┘ └──────────────────────────┘  │
│                   │                                                          │
│                   │  ┌────────────────────────────────────────────────────┐  │
│                   │  │ Primary list/table/detail work area                │  │
│                   │  └────────────────────────────────────────────────────┘  │
└──────────────────┴──────────────────────────────────────────────────────────┘
```

On mobile the sidebar becomes a labelled menu or bottom navigation with no more than five top-level
items. The active module is indicated by text and a restrained surface change, not a neon pill.

## Current reviewer landing — first pass

`/review` is a reviewer-protected landing page. It combines a preview of actual oldest-first reports from the private queue with current-month counts returned by the existing privacy-thresholded issue-grid API. The queue preview is not a total count; aggregate values are not unique-person counts or confirmation of incidents. Below-threshold cells are suppressed, and an empty result is not presented as proof of no activity. Work-area links lead to the full queue, aggregate map, and explicitly local response simulation.

The marine-weather panel contains official KMD links only. KMD machine access and reuse terms are not established, so Mvuvi displays no copied forecast values or safety alerts. The issue-map route loads available aggregate layers over a bounded 12-month range; species-sighting observations remain visibly separate from verified waste reports.

## 1. Reporter dashboard

**Question:** What can I do now, and where can I find official coastal guidance?

The signed-in home should make the waste-report action unmistakable, place official marine-forecast links within one step, and make personal observation/catch logs and saved drafts easy to resume. Report history remains real, private user data. Until a forecast data source and use terms are approved, the screen links directly to KMD rather than inventing weather values or presenting a non-official model as an official alert.

```text
┌──────────────────────────────────────┐
│ Mvuvi                         Menu    │
│ My reports                            │
│ See what was submitted and what the   │
│ automated classifier returned.        │
│                                      │
│ [Record an observation]               │
│                                      │
│ Drafts on this device                 │
│ ┌──────────────────────────────────┐ │
│ │ 1 saved draft                    │ │
│ │ Continue editing                 │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Submitted reports                    │
│ ┌──────────────────────────────────┐ │
│ │ Photo · Submitted                │ │
│ │ AI processing / result-ready     │ │
│ │ Observed date              →     │ │
│ ├──────────────────────────────────┤ │
│ │ Photo · Submitted                │ │
│ │ AI suggestion: waste             │ │
│ │ Observed date              →     │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Account · Sign out                   │
└──────────────────────────────────────┘
```

Desktop expands the list into a two-column view: report list on the left and the selected report
summary on the right. The report detail keeps three states distinct:

```text
Submitted report
AI suggestion: waste · confidence score · model version
Human verification: not part of the current automated-first flow
```

## 2. Staff operations

**Question:** What needs attention in the classification pipeline?

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ Operations                                           Updated: time          │
│ Classification work that needs attention              [Refresh]            │
│                                                                             │
│ Queue status                                                                 │
│ queued       processing       result-ready       failed                     │
│    0             0                 0               0                        │
│                                                                             │
│ Recent exceptions                                                            │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ Report/job     State       Attempt       Error / next action             │ │
│ │ …              failed      2             SERVICE_UNAVAILABLE              │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│ Model service                                                              │
│ Default model · version · latency · availability                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

Zeros and missing data are shown honestly. A disabled or unconfigured console explains how it can
be enabled; it does not leave a large blank canvas.

## 3. Staff analytics

**Question:** What pattern is changing over the selected period?

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ Analytics                                      Date range · report status    │
│ Automated reporting signals over time                                      │
│                                                                             │
│ ┌────────────────────────────────────┐ ┌────────────────────────────────┐ │
│ │ Reports by day                     │ │ Automated outcomes             │ │
│ │                                    │ │ completed / needs-review /     │ │
│ │            chart                   │ │ no-match / failed              │ │
│ └────────────────────────────────────┘ └────────────────────────────────┘ │
│                                                                             │
│ Classification model                                                        │
│ model version · processed images · latency · failure rate                  │
│                                                                             │
│ No human verification is implied by these signals.                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

Analytics must distinguish submitted reports from AI outcomes and must not present AI suggestions
as confirmed environmental findings.

## 4. Staff hotspots

**Question:** Where are automated waste signals clustering, and how certain is that signal?

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ Potential hotspots                         Period · signal threshold         │
│ Automated clusters from recent reports; not confirmed incidents             │
│                                                                             │
│ ┌────────────────────────────────────┐ ┌────────────────────────────────┐ │
│ │ Aggregated map / grid              │ │ Selected cluster                │ │
│ │                                    │ │ 12 reports                      │ │
│ │  [coarse areas only]               │ │ 8 AI-positive                   │ │
│ │                                    │ │ Last observed: date             │ │
│ └────────────────────────────────────┘ │ Confidence: automated signal  │ │
│                                        └────────────────────────────────┘ │
│                                                                             │
│ No eligible clusters yet: show the rule and the minimum data needed.        │
└─────────────────────────────────────────────────────────────────────────────┘
```

This is a future backend feature. The initial UI must use an explicit empty state rather than fake
map data. Public exact coordinates are never shown.

## 5. Staff response

**Question:** Which authorized automated signal has a next action?

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│ Response signals                                      Organization: …       │
│ Automated signals available to this authorized partner                      │
│                                                                             │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ Signal        Area        Last observed      Status       Next action    │ │
│ │ No signals yet — response routing is not configured for this workspace. │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│ Signals are not human-verified incidents. Access and actions are audited.   │
└─────────────────────────────────────────────────────────────────────────────┘
```

This module remains unavailable until organization permissions, signal routing and response data
contracts exist.

## Responsive rules

- 390px: one column, primary action near the title, no horizontal table overflow.
- 768px: two columns only where both blocks have real content; otherwise one column.
- 1440px: shared 230px navigation rail and a fluid content canvas with one consistent gutter.
- Every screen has one `h1`, one dominant question and at most one primary action.
- Empty, loading, zero and error states are designed as first-class states.
- Use icons only with visible labels or accessible names; do not use emoji.
- Use color for status and data, never as the only signal.

## Deliberately deferred

- Public hotspot map; the existing map is reviewer-only and thresholded.
- Live/place-specific weather ingestion, safety alerts, and fisheries/institutional integrations.
- Real reward payouts; the existing rewards view is a demo.
- Any additional chart whose source API and privacy rules are not defined.
