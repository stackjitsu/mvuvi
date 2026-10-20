import { describe, expect, it } from "vitest";
import { MockMlClassificationClient } from "../../src/server/ml-adapter/mock";
import type { MlClassificationRequest } from "../../src/server/ml-adapter/contract";

const request: MlClassificationRequest = {
  requestId: "job-1",
  reportId: "report-1",
  image: {
    bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x01]),
    mediaType: "image/jpeg",
  },
};

describe("mock ML client", () => {
  it.each([
    ["completed", 0.86, 1],
    ["needs_review", 0.41, 1],
    ["no_match", null, 0],
  ] as const)(
    "returns the %s outcome deterministically",
    async (outcome, score, labelCount) => {
      const result = await new MockMlClassificationClient(outcome).classify(
        request,
      );

      expect(result.outcome).toBe(outcome);
      expect(result.labels).toHaveLength(labelCount);
      if (score === null) {
        expect(result.detections).toEqual([]);
      } else {
        expect(result.labels[0]?.score).toBe(score);
      }
      expect(result.requestId).toBe(request.requestId);
      expect(result.reportId).toBe(request.reportId);
    },
  );

  it.each([
    ["invalid_input", "INVALID_IMAGE", false, 422],
    ["timeout", "REQUEST_TIMEOUT", true, null],
    ["transient", "SERVICE_UNAVAILABLE", true, 503],
    ["permanent", "MODEL_LOAD_FAILED", false, 503],
  ] as const)(
    "maps %s to the expected service error",
    async (outcome, code, retryable, httpStatus) => {
      await expect(
        new MockMlClassificationClient(outcome).classify(request),
      ).rejects.toMatchObject({ code, retryable, httpStatus });
    },
  );

  it("rejects an unknown mock outcome at construction", () => {
    expect(
      () => new MockMlClassificationClient("not-an-outcome" as never),
    ).toThrow(/ML_MOCK_OUTCOME/);
  });
});
