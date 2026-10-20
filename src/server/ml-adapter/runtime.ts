import { HttpMlClassificationClient } from "./client";
import { readMlClientConfig } from "./config";
import type { MlClassificationClient } from "./contract";
import { MockMlClassificationClient, type MockOutcome } from "./mock";

let cached: { key: string; client: MlClassificationClient } | undefined;

export function createMlClassificationClient(
  env: NodeJS.ProcessEnv = process.env,
): MlClassificationClient {
  const config = readMlClientConfig(env);
  if (config.mode === "mock") {
    return new MockMlClassificationClient(
      (env.ML_MOCK_OUTCOME ?? "completed") as MockOutcome,
    );
  }
  return new HttpMlClassificationClient(config);
}

export function getMlClassificationClient(
  env: NodeJS.ProcessEnv = process.env,
): MlClassificationClient {
  const config = readMlClientConfig(env);
  const key = JSON.stringify(config);
  if (cached?.key === key) return cached.client;
  const client = createMlClassificationClient(env);
  cached = { key, client };
  return client;
}
