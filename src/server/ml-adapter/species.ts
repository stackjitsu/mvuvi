import { readMlClientConfig } from "./config";

const MAX_RESPONSE_BYTES = 64 * 1024;
// The first request after a restart loads the model, so allow a long wait.
const REQUEST_TIMEOUT_MS = 180_000;

export type SpeciesOutcome =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; status: number; code: string; message: string };

function failure(
  status: number,
  code: string,
  message: string,
): SpeciesOutcome {
  return { ok: false, status, code, message };
}

// Sends one fish photo to the separate species service and returns its
// suggestions. The photo is forwarded as is and never stored here.
export async function classifySpeciesPhoto(
  image: File,
): Promise<SpeciesOutcome> {
  let config;
  try {
    config = readMlClientConfig();
  } catch {
    return failure(
      503,
      "SERVICE_UNAVAILABLE",
      "The fish-species service is not configured.",
    );
  }

  const upstreamForm = new FormData();
  upstreamForm.append("contractVersion", "1");
  upstreamForm.append("topK", "3");
  upstreamForm.append("image", image, image.name || "fish-photo");
  const headers = new Headers({ Accept: "application/json" });
  if (config.token) headers.set("Authorization", `Bearer ${config.token}`);

  let upstream: Response;
  try {
    upstream = await fetch(`${config.baseUrl}/v1/species/classify`, {
      method: "POST",
      headers,
      body: upstreamForm,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    return failure(
      503,
      "SERVICE_UNAVAILABLE",
      "The fish-species model could not be reached.",
    );
  }

  const text = await upstream.text();
  if (text.length > MAX_RESPONSE_BYTES)
    return failure(
      502,
      "INVALID_RESPONSE",
      "The fish-species service returned an oversized response.",
    );
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return failure(
      502,
      "INVALID_RESPONSE",
      "The fish-species service returned invalid data.",
    );
  }
  if (!upstream.ok)
    return failure(
      upstream.status >= 500 ? 503 : upstream.status,
      "SPECIES_CLASSIFICATION_FAILED",
      "The fish-species model could not classify this photo.",
    );
  if (!isSpeciesResponse(body))
    return failure(
      502,
      "INVALID_RESPONSE",
      "The fish-species service response was incomplete.",
    );
  return { ok: true, body };
}

function isSpeciesResponse(value: unknown): value is Record<string, unknown> {
  if (
    !isRecord(value) ||
    value.contractVersion !== "1" ||
    !Array.isArray(value.suggestions)
  )
    return false;
  if (value.suggestions.length < 1 || value.suggestions.length > 3)
    return false;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
