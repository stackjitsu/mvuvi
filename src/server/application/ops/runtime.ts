import { createOpsApi, type OpsPhoto } from "./http";
import {
  readOpsPipeline,
  type OpsPipelineDelegate,
  type OpsPipelineSnapshot,
} from "./pipeline";

async function readPipeline(limit?: number): Promise<OpsPipelineSnapshot> {
  const { prisma } = await import("@/db/client");
  return readOpsPipeline(prisma as unknown as OpsPipelineDelegate, { limit });
}

/**
 * Development-only photo access for the ops console. The reporter-facing photo
 * route stays session-scoped and ownership-checked; this route exists so the
 * console can show what the model actually saw. It is gated by the same local
 * console token.
 */
async function readPhoto(reportId: string): Promise<OpsPhoto | null> {
  const { prisma } = await import("@/db/client");
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { photoStorageKey: true, photoMediaType: true },
  });
  if (!report) return null;

  const { getRuntimePhotoStorage } =
    await import("@/server/application/reports/photo-storage");
  const stored = await getRuntimePhotoStorage().read(report.photoStorageKey);
  if (!stored) return null;
  if (stored.mediaType !== report.photoMediaType) return null;

  return { bytes: stored.bytes, mediaType: stored.mediaType };
}

export const opsApi = createOpsApi({ readPipeline, readPhoto });
