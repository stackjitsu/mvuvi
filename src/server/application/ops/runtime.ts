import { createOpsApi } from "./http";
import {
  readOpsPipeline,
  type OpsPipelineDelegate,
  type OpsPipelineSnapshot,
} from "./pipeline";

async function readPipeline(limit?: number): Promise<OpsPipelineSnapshot> {
  const { prisma } = await import("@/db/client");
  return readOpsPipeline(prisma as unknown as OpsPipelineDelegate, { limit });
}

export const opsApi = createOpsApi({ readPipeline });
