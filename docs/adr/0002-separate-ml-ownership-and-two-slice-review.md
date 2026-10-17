# 0002: Separate ML Ownership and Two-Slice Review

**Status:** Accepted

## Context

The ML stack is under separate development. Mvuvi must demonstrate useful reporting without making report submission depend on classification availability. Human verification is a distinct capability from model inference.

## Decision

- The separate ML team owns datasets, training, model evaluation, model versions, and the inference service.
- Mvuvi owns its adapter, durable job lifecycle, mock fixtures, and application acceptance.
- Slice 1 ends with an AI suggestion, uncertainty/needs-review state, or visible failure/retry state.
- Slice 2 adds human classification and auditable verified/rejected decisions.
- Live ML integration is accepted independently from application behavior against mocks.

## Consequences

- The ML contract must be agreed jointly; label taxonomy, score meaning, image transfer, authentication, and request processing mode remain open until confirmed.
- AI results and human decisions must remain independently attributable and visible in application state.
