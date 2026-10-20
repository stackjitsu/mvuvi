import { MlServiceError } from "./errors";

export type MlMode = "live" | "mock";

export type MlClientConfig = {
  mode: MlMode;
  baseUrl: string;
  token: string | null;
  timeoutMs: number;
  modelId: string | null;
};

export type MlWorkerConfig = {
  pollIntervalMs: number;
  maxAttempts: number;
  retryBaseDelayMs: number;
  retryMaxDelayMs: number;
  /**
   * How long a `processing` claim stays trusted before the next worker treats
   * it as interrupted and requeues the job.
   */
  claimLeaseMs: number;
};

const DEFAULT_BASE_URL = "http://127.0.0.1:8000";
const DEFAULT_TIMEOUT_MS = 15_000;

export function readMlClientConfig(
  env: NodeJS.ProcessEnv = process.env,
): MlClientConfig {
  const mode = env.ML_MODE === "mock" ? "mock" : "live";
  const baseUrl = (env.ML_SERVICE_URL ?? DEFAULT_BASE_URL).trim();
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new MlServiceError(
      "CONFIGURATION_INVALID",
      "ML_SERVICE_URL must be an absolute http or https URL.",
      { retryable: false },
    );
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new MlServiceError(
      "CONFIGURATION_INVALID",
      "ML_SERVICE_URL must be an absolute http or https URL.",
      { retryable: false },
    );
  }

  const token = env.ML_SERVICE_TOKEN?.trim() || null;
  if (mode === "live" && !token && env.ML_ALLOW_ANONYMOUS !== "true") {
    throw new MlServiceError(
      "CONFIGURATION_INVALID",
      "ML_SERVICE_TOKEN is required for live ML calls. Set ML_ALLOW_ANONYMOUS=true only for isolated local testing.",
      { retryable: false },
    );
  }

  return {
    mode,
    baseUrl: parsed.toString().replace(/\/+$/, ""),
    token,
    timeoutMs: parseInteger(env.ML_REQUEST_TIMEOUT_MS, DEFAULT_TIMEOUT_MS, {
      min: 500,
      max: 120_000,
      name: "ML_REQUEST_TIMEOUT_MS",
    }),
    modelId: env.ML_MODEL_ID?.trim() || null,
  };
}

export function readMlWorkerConfig(
  env: NodeJS.ProcessEnv = process.env,
): MlWorkerConfig {
  return {
    pollIntervalMs: parseInteger(env.ML_WORKER_POLL_MS, 2_000, {
      min: 100,
      max: 60_000,
      name: "ML_WORKER_POLL_MS",
    }),
    maxAttempts: parseInteger(env.ML_MAX_ATTEMPTS, 3, {
      min: 1,
      max: 10,
      name: "ML_MAX_ATTEMPTS",
    }),
    retryBaseDelayMs: parseInteger(env.ML_RETRY_BASE_DELAY_MS, 5_000, {
      min: 100,
      max: 3_600_000,
      name: "ML_RETRY_BASE_DELAY_MS",
    }),
    retryMaxDelayMs: parseInteger(env.ML_RETRY_MAX_DELAY_MS, 300_000, {
      min: 100,
      max: 86_400_000,
      name: "ML_RETRY_MAX_DELAY_MS",
    }),
    claimLeaseMs: parseInteger(env.ML_CLAIM_LEASE_MS, 120_000, {
      min: 5_000,
      max: 1_800_000,
      name: "ML_CLAIM_LEASE_MS",
    }),
  };
}

function parseInteger(
  raw: string | undefined,
  fallback: number,
  options: { min: number; max: number; name: string },
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (
    !Number.isSafeInteger(value) ||
    value < options.min ||
    value > options.max
  ) {
    throw new MlServiceError(
      "CONFIGURATION_INVALID",
      `${options.name} must be an integer from ${options.min} to ${options.max}.`,
      { retryable: false },
    );
  }
  return value;
}
