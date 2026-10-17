# 06: Integrate the live ML service

**What to build:** The Mvuvi backend adapter processes a waste report through the separately developed ML service using the jointly agreed versioned contract, while preserving the same asynchronous reporter experience as the mock-backed application.

**Blocked by:** 04 — Process classification asynchronously with mock ML results; 05 — Deliver the bilingual installable PWA in the hosted sandbox; joint approval of `docs/contracts/ml-classification-v1.md` and provision of authorized service access by the separate ML team.

**Status:** ready-for-agent

- [ ] The ML team and Mvuvi integration owner agree the supported labels, image transfer format, score/confidence semantics, uncertainty policy, model-version metadata, authentication, response mode, and error vocabulary.
- [ ] The adapter communicates using the agreed versioned HTTPS contract without exposing credentials to the browser.
- [ ] Real success, uncertain, unsupported-input, timeout, transient-error, and permanent-error behavior is verified against the service.
- [ ] Reports remain durable and retryable when the live service is unavailable.
- [ ] Live results retain model/version/attempt metadata and remain visibly labeled as AI suggestions.
- [ ] Live integration acceptance evidence is recorded separately from mock-based application acceptance.
