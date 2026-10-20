import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import { PrismaClassificationJobStore } from "@/server/application/reports/classification-jobs";
import { readMlWorkerConfig } from "@/server/ml-adapter/config";
import { getMlClassificationClient } from "@/server/ml-adapter/runtime";
import {
  processNextClassificationJob,
  runClassificationWorker,
} from "./classification-loop";

const controller = new AbortController();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    console.info(`classification.worker.shutdown signal=${signal}`);
    controller.abort();
  });
}

const workerConfig = readMlWorkerConfig();
let client;

try {
  client = getMlClassificationClient();
} catch (error) {
  console.error(
    "classification.worker.configuration_invalid",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
}

if (client) {
  const dependencies = {
    client,
    store: new PrismaClassificationJobStore(),
    photoStorage: getRuntimePhotoStorage(),
    config: workerConfig,
  };

  if (process.env.ML_WORKER_ONCE === "true") {
    let processed = 0;
    while (await processNextClassificationJob(dependencies)) {
      processed += 1;
    }
    console.info(`classification.worker.once_done processed=${processed}`);
  } else {
    await runClassificationWorker(dependencies, controller.signal);
  }
}
