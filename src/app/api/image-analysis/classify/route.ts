import { randomUUID } from "node:crypto";
import {
  ReporterAuthorizationError,
  getReporterIdentity,
} from "@/server/auth/reporter-identity";
import type { MlClassificationResponse } from "@/server/ml-adapter/contract";
import { isMlServiceError } from "@/server/ml-adapter/errors";
import { HttpMlClassificationClient } from "@/server/ml-adapter/client";
import { readMlClientConfig } from "@/server/ml-adapter/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_RESPONSE_BYTES = 64 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const PRIVATE_HEADERS = new Headers({
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
});

type SpeciesSuggestion = { label: string; score: number; rank: number };
type SpeciesResponse = { suggestions: SpeciesSuggestion[] };
type ModelResult<T> =
  | { status: "completed"; result: T }
  | { status: "failed"; error: { code: string; message: string } };

export async function POST(request: Request): Promise<Response> {
  try {
    await getReporterIdentity(request.headers);
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) {
      return clientError(
        error.status,
        error.status === 401 ? "AUTHENTICATION_REQUIRED" : "REPORTER_REQUIRED",
        error.message,
      );
    }
    return clientError(
      500,
      "INTERNAL_ERROR",
      "Could not verify the reporter session.",
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return clientError(
      400,
      "INVALID_REQUEST",
      "Send multipart form data with an image.",
    );
  }

  const photo = form.get("image");
  if (!(photo instanceof File)) {
    return clientError(422, "INVALID_IMAGE", "An image file is required.");
  }
  if (photo.size === 0 || photo.size > MAX_IMAGE_BYTES) {
    return clientError(
      photo.size > MAX_IMAGE_BYTES ? 413 : 422,
      photo.size > MAX_IMAGE_BYTES ? "IMAGE_TOO_LARGE" : "INVALID_IMAGE",
      photo.size > MAX_IMAGE_BYTES
        ? "Choose an image no larger than 10 MiB."
        : "The image is empty.",
    );
  }
  if (!ALLOWED_TYPES.has(photo.type)) {
    return clientError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Choose a JPEG, PNG, or WebP image.",
    );
  }

  const imageBytes = new Uint8Array(await photo.arrayBuffer());
  const requestId = randomUUID();
  const [waste, fish] = await Promise.allSettled([
    classifyWaste(imageBytes, photo.type, requestId),
    classifyFish(imageBytes, photo.type),
  ]);

  return Response.json(
    {
      requestId,
      waste: settleResult(
        waste,
        "The waste model could not process this photo.",
      ),
      fish: settleResult(
        fish,
        "The fish-species model could not process this photo.",
      ),
      persistence: "none",
    },
    { headers: PRIVATE_HEADERS },
  );
}

async function classifyWaste(
  imageBytes: Uint8Array,
  mediaType: string,
  requestId: string,
): Promise<MlClassificationResponse> {
  const client = new HttpMlClassificationClient(readLiveMlConfig());
  return client.classify({
    requestId,
    // This demo has no report. A synthetic correlation ID is supplied only
    // because the existing v1 ML contract requires reportId; it is not stored.
    reportId: randomUUID(),
    image: { bytes: imageBytes, mediaType },
  });
}

async function classifyFish(
  imageBytes: Uint8Array,
  mediaType: string,
): Promise<SpeciesResponse> {
  const config = readLiveMlConfig();
  const upstreamForm = new FormData();
  upstreamForm.append("contractVersion", "1");
  upstreamForm.append("topK", "3");
  const imageBuffer = new ArrayBuffer(imageBytes.byteLength);
  new Uint8Array(imageBuffer).set(imageBytes);
  upstreamForm.append(
    "image",
    new Blob([imageBuffer], { type: mediaType }),
    "demo-photo",
  );
  const headers = new Headers({ Accept: "application/json" });
  if (config.token) headers.set("Authorization", `Bearer ${config.token}`);

  const response = await fetch(`${config.baseUrl}/v1/species/classify`, {
    method: "POST",
    headers,
    body: upstreamForm,
    signal: AbortSignal.timeout(180_000),
    cache: "no-store",
  });
  const text = await response.text();
  if (text.length > MAX_RESPONSE_BYTES) {
    throw new Error("Fish model response exceeded the accepted size.");
  }
  if (!response.ok) throw new Error("Fish model service returned an error.");

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error("Fish model service returned invalid JSON.");
  }
  if (!isSpeciesResponse(body)) {
    throw new Error("Fish model service returned an invalid response.");
  }
  return body;
}

function settleResult<T>(
  result: PromiseSettledResult<T>,
  fallbackMessage: string,
): ModelResult<T> {
  if (result.status === "fulfilled") {
    return { status: "completed", result: result.value };
  }
  const error = result.reason;
  return {
    status: "failed",
    error: {
      code: isMlServiceError(error) ? error.code : "CLASSIFICATION_FAILED",
      message: fallbackMessage,
    },
  };
}

function isSpeciesResponse(value: unknown): value is SpeciesResponse {
  if (
    !isRecord(value) ||
    value.contractVersion !== "1" ||
    !Array.isArray(value.suggestions) ||
    value.suggestions.length < 1 ||
    value.suggestions.length > 3
  ) {
    return false;
  }
  return value.suggestions.every(
    (item) =>
      isRecord(item) &&
      typeof item.label === "string" &&
      item.label.length > 0 &&
      typeof item.score === "number" &&
      Number.isFinite(item.score) &&
      item.score >= 0 &&
      item.score <= 1 &&
      typeof item.rank === "number" &&
      Number.isInteger(item.rank) &&
      item.rank >= 1 &&
      item.rank <= 3,
  );
}

function readLiveMlConfig() {
  return readMlClientConfig({ ...process.env, ML_MODE: "live" });
}

function clientError(status: number, code: string, message: string): Response {
  return Response.json(
    { error: { code, message } },
    { status, headers: PRIVATE_HEADERS },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
