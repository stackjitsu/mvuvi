# Mvuvi Fuzz and Property-Test Targets

The project adapter will select a native property/fuzz tool after the application scaffold is chosen. Each target must state its invariant, bounded resource/time budget, seed corpus, and reproducible failure evidence.

Prioritize:

- Report metadata and classification-response parsing, including missing, malformed, oversized, and unexpected fields.
- Image upload validation and content-type/size boundary handling.
- Idempotency-key and retry sequences: replay does not duplicate a report or classification job.
- Classification and review state transitions: invalid transitions do not collapse AI and human state.
- Offline synchronization sequences: reconnect/retry preserves the draft/report and does not create duplicates.
- Role and ownership authorization combinations for report/photo access.

For a failing run, retain the minimized input and add it as a regression case. Fuzz-smoke is required for changed fuzzable boundaries or state transitions; fuzz-full is required before release or after high-risk boundary changes.
