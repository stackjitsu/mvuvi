import { createHash } from "node:crypto";
import { prisma } from "@/db/client";
import { POST as classifySpecies } from "@/app/api/species/classify/route";
import { detectPhotoMediaType } from "@/server/application/reports/photo-signature";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";
import { readMlClientConfig } from "@/server/ml-adapter/config";

type Context = { params: Promise<{ siteId: string; batchId: string }> };
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
export const runtime = "nodejs";

async function access(
  request: Request,
  context: Context,
  write: boolean,
): Promise<
  { error: Response } | { actor: { userId: string }; batchId: string }
> {
  const actor = await getReporterIdentity(request.headers);
  const { siteId, batchId } = await context.params;
  const assignment = await prisma.siteAssignment.findUnique({
    where: { siteId_userId: { siteId, userId: actor.userId } },
    select: { capabilities: true },
  });
  const permitted = write
    ? assignment?.capabilities.includes("landing_attendant")
    : assignment?.capabilities.some((c) =>
        ["landing_attendant", "landing_checker"].includes(c),
      );
  if (!permitted)
    return {
      error: fail(
        403,
        "SITE_ACCESS_REQUIRED",
        "Assigned station access is required.",
      ),
    } as const;
  const batch = await prisma.landingBatch.findFirst({
    where: { id: batchId, isCurrent: true, landing: { siteId } },
    select: {
      id: true,
      landing: { select: { status: true, recorderId: true } },
    },
  });
  if (!batch)
    return {
      error: fail(
        404,
        "BATCH_NOT_FOUND",
        "The selected batch was not found at this site.",
      ),
    } as const;
  if (
    write &&
    (batch.landing.status !== "pending" ||
      batch.landing.recorderId !== actor.userId)
  )
    return {
      error: fail(
        409,
        "BATCH_LOCKED",
        "Only the original attendant may analyse or select for a pending batch.",
      ),
    } as const;
  return { actor, batchId } as const;
}

export async function GET(request: Request, context: Context) {
  try {
    const scoped = await access(request, context, false);
    if ("error" in scoped) return scoped.error;
    const item = await prisma.speciesAnalysis.findFirst({
      where: { batchId: scoped.batchId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        result: true,
        selectedName: true,
        selectionMode: true,
        selectedById: true,
        selectedAt: true,
        createdAt: true,
      },
    });
    return Response.json({ item }, { headers });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const scoped = await access(request, context, true);
    if ("error" in scoped) return scoped.error;
    const key = request.headers.get("Idempotency-Key")?.trim();
    if (!key || key.length > 128)
      return fail(
        400,
        "IDEMPOTENCY_KEY_REQUIRED",
        "An idempotency key is required.",
      );
    const copy = request.clone();
    const form = await request.formData();
    const image = form.get("image");
    if (
      !(image instanceof File) ||
      image.size < 1 ||
      image.size > 10 * 1024 * 1024
    )
      return fail(
        400,
        "INVALID_IMAGE",
        "Choose one JPEG, PNG or WebP fish image under 10 MiB.",
      );
    const bytes = new Uint8Array(await image.arrayBuffer());
    const mediaType = detectPhotoMediaType(bytes);
    if (!mediaType || image.type !== mediaType)
      return fail(
        400,
        "INVALID_IMAGE",
        "Choose a supported image with matching file content.",
      );
    const imageSha256 = createHash("sha256").update(bytes).digest("hex");
    const where = {
      batchId_requestKey: { batchId: scoped.batchId, requestKey: key },
    };
    const previous = await prisma.speciesAnalysis.findUnique({ where });
    if (previous)
      return previous.imageSha256 === imageSha256
        ? Response.json({ item: previous, replay: true }, { headers })
        : fail(
            409,
            "IDEMPOTENCY_CONFLICT",
            "This request key was used with another image.",
          );
    const config = readMlClientConfig();
    if (config.mode !== "live")
      return fail(
        503,
        "LIVE_MODEL_NOT_CONFIGURED",
        "Live species analysis is unavailable; manual entry remains available.",
      );
    const response = await classifySpecies(copy);
    if (!response.ok)
      return fail(
        503,
        "MODEL_UNAVAILABLE",
        "Species analysis failed; manual entry remains available.",
      );
    const result: unknown = await response.json();
    if (!validSpeciesResult(result))
      return fail(
        502,
        "INVALID_MODEL_RESULT",
        "The model response is incomplete.",
      );
    try {
      const item = await prisma.speciesAnalysis.create({
        data: {
          batchId: scoped.batchId,
          requestedById: scoped.actor.userId,
          requestKey: key,
          imageSha256,
          result: JSON.parse(JSON.stringify(result)),
        },
      });
      return Response.json({ item, replay: false }, { status: 201, headers });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        const replay = await prisma.speciesAnalysis.findUnique({ where });
        if (replay?.imageSha256 === imageSha256)
          return Response.json({ item: replay, replay: true }, { headers });
        return fail(
          409,
          "IDEMPOTENCY_CONFLICT",
          "This request key was used with another image.",
        );
      }
      throw error;
    }
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const scoped = await access(request, context, true);
    if ("error" in scoped) return scoped.error;
    const body: unknown = await request.json().catch(() => null);
    if (
      !isRecord(body) ||
      typeof body.analysisId !== "string" ||
      typeof body.selectedName !== "string" ||
      !body.selectedName.trim() ||
      body.selectedName.trim().length > 120 ||
      (body.selectionMode !== "candidate" && body.selectionMode !== "manual")
    )
      return fail(
        400,
        "INVALID_SELECTION",
        "Select a candidate or enter a species name.",
      );
    const analysis = await prisma.speciesAnalysis.findFirst({
      where: { id: body.analysisId, batchId: scoped.batchId },
      select: { result: true, selectedAt: true },
    });
    if (!analysis || !validSpeciesResult(analysis.result))
      return fail(
        404,
        "ANALYSIS_NOT_FOUND",
        "The suggestion was not found for this batch.",
      );
    if (
      body.selectionMode === "candidate" &&
      !analysis.result.suggestions.some(
        (item) => item.label === body.selectedName,
      )
    )
      return fail(
        400,
        "INVALID_SELECTION",
        "The selected name is not a model candidate.",
      );
    const updated = await prisma.speciesAnalysis.updateMany({
      where: {
        id: body.analysisId,
        batchId: scoped.batchId,
        selectedAt: null,
        batch: {
          isCurrent: true,
          landing: { status: "pending", recorderId: scoped.actor.userId },
        },
      },
      data: {
        selectedName: body.selectedName.trim(),
        selectionMode: body.selectionMode,
        selectedById: scoped.actor.userId,
        selectedAt: new Date(),
      },
    });
    if (updated.count !== 1)
      return fail(
        409,
        "SELECTION_LOCKED",
        "Selection is already recorded or the landing has changed.",
      );
    return Response.json({ saved: true }, { headers });
  } catch (error) {
    return failure(error);
  }
}

type SpeciesResult = {
  contractVersion: "1";
  scoreSemantics: "uncalibrated_classifier_score";
  model: { id: string; version: string };
  suggestions: { label: string; score: number; rank: number }[];
};
function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function validSpeciesResult(value: unknown): value is SpeciesResult {
  return (
    isRecord(value) &&
    value.contractVersion === "1" &&
    value.scoreSemantics === "uncalibrated_classifier_score" &&
    isRecord(value.model) &&
    typeof value.model.id === "string" &&
    !!value.model.id &&
    typeof value.model.version === "string" &&
    !!value.model.version &&
    Array.isArray(value.suggestions) &&
    value.suggestions.length > 0 &&
    value.suggestions.length <= 3 &&
    value.suggestions.every(
      (x: unknown) =>
        isRecord(x) &&
        typeof x.label === "string" &&
        x.label.length > 0 &&
        x.label.length <= 120 &&
        typeof x.score === "number" &&
        Number.isFinite(x.score) &&
        x.score >= 0 &&
        x.score <= 1 &&
        Number.isInteger(x.rank),
    )
  );
}
function fail(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers });
}
function failure(error: unknown) {
  if (error instanceof ReporterAuthorizationError)
    return fail(error.status, "AUTHENTICATION_REQUIRED", error.message);
  return fail(
    503,
    "SPECIES_ANALYSIS_UNAVAILABLE",
    "Species analysis is unavailable. Manual records remain available.",
  );
}
