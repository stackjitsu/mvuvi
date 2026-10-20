import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ML_CONTRACT_VERSION,
  parseClassificationResponse,
  type MlClassificationResponse,
} from "../../src/server/ml-adapter/contract";
import {
  errorCodeFromService,
  isMlServiceError,
  retryableFromService,
} from "../../src/server/ml-adapter/errors";
import { MockMlClassificationClient } from "../../src/server/ml-adapter/mock";

const root = resolve(import.meta.dirname, "../..");
const contract = readFileSync(
  resolve(root, "docs/contracts/ml-classification-v1.md"),
  "utf8",
);

function fixture(name: string): unknown {
  return JSON.parse(
    readFileSync(
      resolve(root, `tests/fixtures/ml-classification/${name}.json`),
      "utf8",
    ),
  );
}

const request = {
  requestId: "0f4f4a52-5b5e-4f1f-9d5e-2b6a9c1e7a11",
  reportId: "4d1f8a4e-7f3c-4a8e-9b2e-1c0d5e6f7a22",
  image: { bytes: new Uint8Array([0xff, 0xd8, 0xff]), mediaType: "image/jpeg" },
};

describe("ML classification v1 contract", () => {
  it("publishes the concrete request, result, and error boundary", () => {
    for (const required of [
      "POST /v1/classify",
      "multipart/form-data",
      "Authorization: Bearer",
      "contractVersion",
      "requestId",
      "reportId",
      "scoreSemantics",
      "max_detection_confidence",
      "completed",
      "needs_review",
      "no_match",
      "model.version",
      "retryable",
      "AUTHENTICATION_REQUIRED",
      "INVALID_IMAGE",
      "IMAGE_TOO_LARGE",
      "MODEL_LOAD_FAILED",
      "SERVICE_OVERLOADED",
      "INTERNAL_ERROR",
    ]) {
      expect(contract).toContain(required);
    }
  });

  it("accepts completed, needs_review, and no_match fixtures", () => {
    const outcomes = new Set<string>();
    for (const name of ["completed", "needs-review", "no-match"]) {
      const parsed: MlClassificationResponse = parseClassificationResponse(
        fixture(name),
      );
      expect(parsed.contractVersion).toBe(ML_CONTRACT_VERSION);
      expect(
        parsed.labels.every(
          (label) => label.scoreSemantics === "max_detection_confidence",
        ),
      ).toBe(true);
      outcomes.add(parsed.outcome);
    }
    expect(outcomes).toEqual(
      new Set(["completed", "needs_review", "no_match"]),
    );
  });

  it("rejects results that do not document score semantics", () => {
    const completed = fixture("completed") as Record<string, unknown>;
    const labels = completed.labels as Array<Record<string, unknown>>;
    expect(() =>
      parseClassificationResponse({
        ...completed,
        labels: [{ ...labels[0], scoreSemantics: undefined }],
      }),
    ).toThrow();
  });

  it("classifies error fixtures as retryable or permanent", () => {
    expect(errorCodeFromService(fixture("invalid-image"))).toBe(
      "INVALID_IMAGE",
    );
    expect(retryableFromService(fixture("invalid-image"))).toBe(false);
    expect(errorCodeFromService(fixture("transient-error"))).toBe(
      "SERVICE_OVERLOADED",
    );
    expect(retryableFromService(fixture("transient-error"))).toBe(true);
    expect(errorCodeFromService(fixture("permanent-error"))).toBe(
      "MODEL_LOAD_FAILED",
    );
    expect(retryableFromService(fixture("permanent-error"))).toBe(false);
  });

  it("provides deterministic mock outcomes for application acceptance", async () => {
    await expect(
      new MockMlClassificationClient("completed").classify(request),
    ).resolves.toMatchObject({
      outcome: "completed",
      labels: [{ label: "waste" }],
    });
    await expect(
      new MockMlClassificationClient("needs_review").classify(request),
    ).resolves.toMatchObject({ outcome: "needs_review" });
    await expect(
      new MockMlClassificationClient("no_match").classify(request),
    ).resolves.toMatchObject({ outcome: "no_match", labels: [] });

    for (const [outcome, code, retryable] of [
      ["invalid_input", "INVALID_IMAGE", false],
      ["timeout", "REQUEST_TIMEOUT", true],
      ["transient", "SERVICE_UNAVAILABLE", true],
      ["permanent", "MODEL_LOAD_FAILED", false],
    ] as const) {
      const error = await new MockMlClassificationClient(outcome)
        .classify(request)
        .catch((caught: unknown) => caught);
      expect(isMlServiceError(error)).toBe(true);
      expect(error).toMatchObject({ code, retryable });
    }
  });
});
