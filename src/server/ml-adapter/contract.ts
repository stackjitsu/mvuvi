export const ML_CONTRACT_VERSION = "1" as const;

export type MlOutcome = "completed" | "needs_review" | "no_match";

export type MlLabelScore = {
  label: string;
  score: number;
  scoreSemantics: "max_detection_confidence";
  detectionCount: number;
};

export type MlDetection = {
  label: string;
  score: number;
  box: { x1: number; y1: number; x2: number; y2: number };
};

export type MlModelMetadata = {
  id: string;
  name: string;
  version: string;
  trainedAt: string | null;
  task: string;
  classes: string[];
  imageSize: number;
  checksumSha256: string;
  metrics: {
    mAP50: number | null;
    mAP50to95: number | null;
    precision: number | null;
    recall: number | null;
  } | null;
};

export type MlClassificationResponse = {
  contractVersion: "1";
  requestId: string;
  reportId: string;
  outcome: MlOutcome;
  labels: MlLabelScore[];
  detections: MlDetection[];
  model: MlModelMetadata;
  processedAt: string;
  durationMs: number;
};

export type MlClassificationRequest = {
  requestId: string;
  reportId: string;
  image: {
    bytes: Uint8Array;
    mediaType: string;
  };
  modelId?: string;
};

export interface MlClassificationClient {
  readonly mode: "live" | "mock";
  classify(request: MlClassificationRequest): Promise<MlClassificationResponse>;
}

export type ParsedClassification = MlClassificationResponse;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isScore(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= 1;
}

function isLabelScore(value: unknown): value is MlLabelScore {
  return (
    isRecord(value) &&
    typeof value.label === "string" &&
    value.label.length > 0 &&
    isScore(value.score) &&
    value.scoreSemantics === "max_detection_confidence" &&
    Number.isInteger(value.detectionCount) &&
    (value.detectionCount as number) >= 1
  );
}

function isDetection(value: unknown): value is MlDetection {
  if (
    !isRecord(value) ||
    typeof value.label !== "string" ||
    value.label.length === 0 ||
    !isScore(value.score) ||
    !isRecord(value.box)
  ) {
    return false;
  }
  const box = value.box;
  return (
    isScore(box.x1) && isScore(box.y1) && isScore(box.x2) && isScore(box.y2)
  );
}

function isMetrics(value: unknown): boolean {
  if (value === null) return true;
  if (!isRecord(value)) return false;
  return ["mAP50", "mAP50to95", "precision", "recall"].every(
    (key) => value[key] === null || isFiniteNumber(value[key]),
  );
}

function isModelMetadata(value: unknown): value is MlModelMetadata {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.name === "string" &&
    typeof value.version === "string" &&
    value.version.length > 0 &&
    (value.trainedAt === null || typeof value.trainedAt === "string") &&
    typeof value.task === "string" &&
    Array.isArray(value.classes) &&
    value.classes.every((entry) => typeof entry === "string") &&
    Number.isInteger(value.imageSize) &&
    (value.imageSize as number) > 0 &&
    typeof value.checksumSha256 === "string" &&
    /^[0-9a-f]{64}$/i.test(value.checksumSha256) &&
    isMetrics(value.metrics)
  );
}

export function parseClassificationResponse(
  value: unknown,
): MlClassificationResponse {
  if (!isRecord(value)) {
    throw new Error("Response body is not an object.");
  }
  if (value.contractVersion !== ML_CONTRACT_VERSION) {
    throw new Error("Response contract version is not 1.");
  }
  if (
    typeof value.requestId !== "string" ||
    typeof value.reportId !== "string" ||
    (value.outcome !== "completed" &&
      value.outcome !== "needs_review" &&
      value.outcome !== "no_match") ||
    !Array.isArray(value.labels) ||
    !value.labels.every(isLabelScore) ||
    !Array.isArray(value.detections) ||
    !value.detections.every(isDetection) ||
    !isModelMetadata(value.model) ||
    typeof value.processedAt !== "string" ||
    Number.isNaN(Date.parse(value.processedAt)) ||
    !Number.isInteger(value.durationMs) ||
    (value.durationMs as number) < 0
  ) {
    throw new Error("Response body does not match the v1 contract.");
  }
  return value as MlClassificationResponse;
}
