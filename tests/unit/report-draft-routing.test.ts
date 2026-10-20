import { describe, expect, it, vi } from "vitest";
import {
  canSaveLocalDraft,
  isDraftLoadedForRoute,
  nextDraftIdempotencyKey,
  reportDraftRouteKey,
} from "../../src/features/reports/report-draft-route";

describe("local draft form route and submission state", () => {
  it("does not treat draft A as loaded while the route requests draft B", () => {
    expect(
      isDraftLoadedForRoute(
        "draft-b",
        reportDraftRouteKey("draft-a"),
        "draft-a",
        "draft-a",
      ),
    ).toBe(false);
    expect(
      isDraftLoadedForRoute(
        "draft-b",
        reportDraftRouteKey("draft-b"),
        "draft-a",
        "draft-a",
      ),
    ).toBe(false);
    expect(
      isDraftLoadedForRoute(
        "draft-b",
        reportDraftRouteKey("draft-b"),
        "draft-b",
        "draft-b",
      ),
    ).toBe(true);

    expect(isDraftLoadedForRoute(undefined, "new", "draft-b", "draft-a")).toBe(
      false,
    );
    expect(isDraftLoadedForRoute(undefined, "new", "draft-b", "draft-b")).toBe(
      true,
    );
  });

  it("keeps save disabled after submission and generates a fresh key for a new draft", () => {
    expect(
      canSaveLocalDraft({
        busy: false,
        draftReady: true,
        draftRouteReady: true,
        submittedSuccessfully: true,
      }),
    ).toBe(false);

    const createKey = vi.fn(() => "new-request-key");
    expect(nextDraftIdempotencyKey(null, null, createKey)).toBe(
      "new-request-key",
    );
    expect(createKey).toHaveBeenCalledOnce();
    expect(
      nextDraftIdempotencyKey(null, "still-saved-request-key", createKey),
    ).toBe("still-saved-request-key");
  });
});
