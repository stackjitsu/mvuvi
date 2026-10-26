import {
  ReporterAuthorizationError,
  getReporterIdentity,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_RESPONSE_BYTES = 64 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request): Promise<Response> {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  try {
    await getReporterIdentity(request.headers);
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) {
      return Response.json(
        {
          error: {
            code:
              error.status === 401
                ? "AUTHENTICATION_REQUIRED"
                : "REPORTER_REQUIRED",
            message: error.message,
          },
        },
        { status: error.status, headers },
      );
    }
    return Response.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Could not verify the reporter session.",
        },
      },
      { status: 500, headers },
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
      headers,
    );
  }

  const image = form.get("image");
  if (!(image instanceof File)) {
    return clientError(
      422,
      "INVALID_REQUEST",
      "An image file is required.",
      headers,
    );
  }
  if (image.size === 0 || image.size > MAX_IMAGE_BYTES) {
    return clientError(
      image.size > MAX_IMAGE_BYTES ? 413 : 422,
      image.size > MAX_IMAGE_BYTES ? "IMAGE_TOO_LARGE" : "INVALID_IMAGE",
      image.size > MAX_IMAGE_BYTES
        ? "Choose an image no larger than 10 MiB."
        : "The image is empty.",
      headers,
    );
  }
  if (!ALLOWED_TYPES.has(image.type)) {
    return clientError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Choose a JPEG, PNG, or WebP image.",
      headers,
    );
  }

  const baseUrl = process.env.ML_SERVICE_URL?.replace(/\/+$/, "");
  if (!baseUrl) {
    return clientError(
      503,
      "SERVICE_UNAVAILABLE",
      "The fish-species demo service is not configured.",
      headers,
    );
  }

  const upstreamForm = new FormData();
  upstreamForm.append("contractVersion", "1");
  upstreamForm.append("topK", "3");
  upstreamForm.append("image", image, image.name || "fish-photo");
  const upstreamHeaders = new Headers({ Accept: "application/json" });
  const token = process.env.ML_SERVICE_TOKEN;
  if (token) upstreamHeaders.set("Authorization", `Bearer ${token}`);

  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/v1/species/classify`, {
      method: "POST",
      headers: upstreamHeaders,
      body: upstreamForm,
      signal: AbortSignal.timeout(180_000),
      cache: "no-store",
    });
  } catch {
    return clientError(
      503,
      "SERVICE_UNAVAILABLE",
      "The fish-species model could not be reached.",
      headers,
    );
  }

  const text = await upstream.text();
  if (text.length > MAX_RESPONSE_BYTES) {
    return clientError(
      502,
      "INVALID_RESPONSE",
      "The fish-species service returned an oversized response.",
      headers,
    );
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return clientError(
      502,
      "INVALID_RESPONSE",
      "The fish-species service returned invalid data.",
      headers,
    );
  }
  if (!upstream.ok) {
    return clientError(
      upstream.status >= 500 ? 503 : upstream.status,
      "SPECIES_CLASSIFICATION_FAILED",
      "The fish-species model could not classify this photo.",
      headers,
    );
  }
  if (!isSpeciesResponse(body)) {
    return clientError(
      502,
      "INVALID_RESPONSE",
      "The fish-species service response was incomplete.",
      headers,
    );
  }

  return Response.json(body, { status: 200, headers });
}

function clientError(
  status: number,
  code: string,
  message: string,
  headers: Headers,
): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

function isSpeciesResponse(value: unknown): boolean {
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
