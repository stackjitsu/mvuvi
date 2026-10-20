import type {
  MlClassificationClient,
  MlClassificationRequest,
  MlClassificationResponse,
  MlDetection,
  MlLabelScore,
} from "./contract";
import { MlServiceError } from "./errors";

export type MockOutcome =
  | "completed"
  | "needs_review"
  | "no_match"
  | "invalid_input"
  | "timeout"
  | "transient"
  | "permanent";

const MOCK_OUTCOMES: ReadonlySet<string> = new Set<MockOutcome>([
  "completed",
  "needs_review",
  "no_match",
  "invalid_input",
  "timeout",
  "transient",
  "permanent",
]);

const MOCK_MODEL = {
  id: "mock-mvuvi-beta",
  name: "Deterministic mock ML model",
  version: "mock-1",
  trainedAt: null,
  task: "detect",
  classes: ["waste"],
  imageSize: 640,
  checksumSha256: "0".repeat(64),
  metrics: null,
} as const;

/**
 * Deterministic stand-in for the external service. The outcome is selected by
 * ML_MOCK_OUTCOME so MVUVI-04/05 application acceptance can exercise every
 * contract branch without a model server.
 */
export class MockMlClassificationClient implements MlClassificationClient {
  readonly mode = "mock" as const;
  private readonly outcome: MockOutcome;

  constructor(outcome: MockOutcome = "completed") {
    if (!MOCK_OUTCOMES.has(outcome)) {
      throw new MlServiceError(
        "CONFIGURATION_INVALID",
        `ML_MOCK_OUTCOME must be one of: ${[...MOCK_OUTCOMES].join(", ")}.`,
        { retryable: false },
      );
    }
    this.outcome = outcome;
  }

  async classify(
    request: MlClassificationRequest,
  ): Promise<MlClassificationResponse> {
    if (this.outcome === "invalid_input") {
      throw new MlServiceError("INVALID_IMAGE", "Mock: invalid image.", {
        retryable: false,
        httpStatus: 422,
      });
    }
    if (this.outcome === "timeout") {
      throw new MlServiceError("REQUEST_TIMEOUT", "Mock: request timed out.", {
        retryable: true,
      });
    }
    if (this.outcome === "transient") {
      throw new MlServiceError(
        "SERVICE_UNAVAILABLE",
        "Mock: transient service failure.",
        { retryable: true, httpStatus: 503 },
      );
    }
    if (this.outcome === "permanent") {
      throw new MlServiceError(
        "MODEL_LOAD_FAILED",
        "Mock: permanent model failure.",
        { retryable: false, httpStatus: 503 },
      );
    }

    const score =
      this.outcome === "needs_review"
        ? 0.41
        : this.outcome === "no_match"
          ? 0
          : 0.86;
    const labels: MlLabelScore[] =
      this.outcome === "no_match"
        ? []
        : [
            {
              label: "waste",
              score,
              scoreSemantics: "max_detection_confidence",
              detectionCount: this.outcome === "needs_review" ? 1 : 3,
            },
          ];
    const detections: MlDetection[] =
      labels.length === 0
        ? []
        : [
            {
              label: "waste",
              score,
              box: { x1: 0.1, y1: 0.2, x2: 0.5, y2: 0.8 },
            },
          ];

    return {
      contractVersion: "1",
      requestId: request.requestId,
      reportId: request.reportId,
      outcome: this.outcome,
      labels,
      detections,
      model: { ...MOCK_MODEL, classes: [...MOCK_MODEL.classes] },
      processedAt: new Date().toISOString(),
      durationMs: 1,
    };
  }
}
