import type {
  MlClassificationClient,
  MlClassificationRequest,
  MlClassificationResponse,
} from "./contract";
import { ML_CONTRACT_VERSION, parseClassificationResponse } from "./contract";
import {
  MlServiceError,
  errorCodeFromService,
  errorMessageFromService,
  retryableFromService,
} from "./errors";

export type HttpMlClientOptions = {
  baseUrl: string;
  token: string | null;
  timeoutMs: number;
  modelId?: string | null;
  fetchImpl?: typeof fetch;
};

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

export class HttpMlClassificationClient implements MlClassificationClient {
  readonly mode = "live" as const;
  private readonly endpoint: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly token: string | null;
  private readonly modelId: string | null;

  constructor(options: HttpMlClientOptions) {
    const base = options.baseUrl.replace(/\/+$/, "");
    this.endpoint = `${base}/v1/classify`;
    this.token = options.token;
    this.timeoutMs = options.timeoutMs;
    this.modelId = options.modelId ?? null;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async classify(
    request: MlClassificationRequest,
  ): Promise<MlClassificationResponse> {
    const form = new FormData();
    form.append("requestId", request.requestId);
    form.append("reportId", request.reportId);
    form.append("contractVersion", ML_CONTRACT_VERSION);
    const modelId = request.modelId ?? this.modelId;
    if (modelId) form.append("modelId", modelId);
    form.append(
      "image",
      new Blob([new Uint8Array(request.image.bytes)], {
        type: request.image.mediaType,
      }),
      "report-image",
    );

    const headers = new Headers({
      Accept: "application/json",
      "X-Mvuvi-Contract-Version": ML_CONTRACT_VERSION,
    });
    if (this.token) headers.set("Authorization", `Bearer ${this.token}`);

    let response: Response;
    try {
      response = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers,
        body: form,
        signal: AbortSignal.timeout(this.timeoutMs),
        cache: "no-store",
      });
    } catch (error) {
      if (isAbortError(error)) {
        throw new MlServiceError(
          "REQUEST_TIMEOUT",
          `The ML service did not respond within ${this.timeoutMs} ms.`,
          { retryable: true, cause: error },
        );
      }
      throw new MlServiceError(
        "SERVICE_UNAVAILABLE",
        "The ML service could not be reached.",
        { retryable: true, cause: error },
      );
    }

    const text = await readBoundedText(response);
    const body = parseJson(text);

    if (!response.ok) {
      const code =
        errorCodeFromService(body) ?? defaultCodeForStatus(response.status);
      const retryable =
        retryableFromService(body) ?? isRetryableStatus(response.status);
      throw new MlServiceError(
        code,
        errorMessageFromService(body) ??
          `The ML service returned HTTP ${response.status}.`,
        { retryable, httpStatus: response.status },
      );
    }

    let parsed: MlClassificationResponse;
    try {
      parsed = parseClassificationResponse(body);
    } catch (error) {
      throw new MlServiceError(
        "INVALID_RESPONSE",
        error instanceof Error ? error.message : "The ML response was invalid.",
        { retryable: true, httpStatus: response.status, cause: error },
      );
    }

    if (
      parsed.requestId !== request.requestId ||
      parsed.reportId !== request.reportId
    ) {
      throw new MlServiceError(
        "INVALID_RESPONSE",
        "The ML response does not match the request identifiers.",
        { retryable: false, httpStatus: response.status },
      );
    }

    return parsed;
  }
}

async function readBoundedText(response: Response): Promise<string> {
  const text = await response.text();
  if (text.length > MAX_RESPONSE_BYTES) {
    throw new MlServiceError(
      "INVALID_RESPONSE",
      "The ML response exceeded the maximum accepted size.",
      { retryable: false, httpStatus: response.status },
    );
  }
  return text;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    ((error as { name?: unknown }).name === "TimeoutError" ||
      (error as { name?: unknown }).name === "AbortError")
  );
}

function defaultCodeForStatus(
  status: number,
): "SERVICE_OVERLOADED" | "INTERNAL_ERROR" {
  return status === 429 || status === 503
    ? "SERVICE_OVERLOADED"
    : "INTERNAL_ERROR";
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}
