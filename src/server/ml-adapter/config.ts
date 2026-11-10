import { MlServiceError } from "./errors";

export type MlMode = "live" | "mock";

export type MlClientConfig = {
  mode: MlMode;
  baseUrl: string;
  token: string | null;
  timeoutMs: number;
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
