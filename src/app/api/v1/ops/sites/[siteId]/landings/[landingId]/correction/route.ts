import { Prisma } from "@/generated/prisma/client";
import { formatRecordNumber } from "@/lib/record-number";
import { prisma } from "@/db/client";
import {
  landingPayloadSnapshot,
  parseLandingPayload,
} from "@/server/application/ops/landing-payload";
import {
  payloadLandingData,
  replaceCurrentBatches,
  snapshotLanding,
} from "@/server/application/ops/landing-review";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; landingId: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, landingId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("landing_attendant"))
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Landing attendant access is required for this site.",
      );

    const body: unknown = await request.json().catch(() => null);
    if (
      !isRecord(body) ||
      !Number.isInteger(body.revision) ||
      Number(body.revision) < 0
    )
      return error(
        400,
        "INVALID_REVISION",
        "A valid landing revision is required.",
      );
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 4 || reason.length > 1000)
      return error(
        400,
        "CORRECTION_REASON_REQUIRED",
        "Explain the correction in at least four characters.",
      );

    const landing = await prisma.landing.findFirst({
      where: { id: landingId, siteId },
      include: {
        batches: {
          where: { isCurrent: true },
          orderBy: { createdAt: "asc" },
        },
        reviewEvents: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    if (!landing)
      return error(
        404,
        "LANDING_NOT_FOUND",
        "The landing was not found at this site.",
      );
    if (landing.recorderId !== actor.userId)
      return error(
        403,
        "RECORDER_ONLY",
        "Only the original attendant may submit this correction.",
      );

    const payload = parseLandingPayload(body, landing.participantId);
    if (!payload)
      return error(
        400,
        "INVALID_LANDING",
        "Check the trip and species values; no changes were saved.",
      );
    if (payload.batches.length !== landing.batches.length)
      return error(
        400,
        "BATCH_COUNT_LOCKED",
        "Keep the same number of species rows so prior weighing and fisher records remain auditable.",
      );
    const afterSnapshot = landingPayloadSnapshot(
      payload,
    ) as Prisma.InputJsonObject;
    const previousEvent = landing.reviewEvents[0];
    const replayStatus =
      landing.status === "pending"
        ? "pending"
        : landing.status === "correction_requested"
          ? "correction_requested"
          : null;
    const replayAction =
      landing.status === "pending"
        ? "resubmitted_for_check"
        : landing.status === "correction_requested"
          ? "correction_requested"
          : null;
    if (
      replayStatus &&
      replayAction &&
      landing.revision === Number(body.revision) + 1 &&
      previousEvent?.actorId === actor.userId &&
      previousEvent.action === replayAction &&
      previousEvent.reason === reason &&
      canonicalJson(previousEvent.afterSnapshot) ===
        canonicalJson(afterSnapshot)
    ) {
      return Response.json(
        {
          id: landingId,
          reference: formatRecordNumber(
            "landing",
            landing.recordNumber,
            landing.createdAt,
          ),
          status: landing.status,
          revision: landing.revision,
          replay: true,
        },
        { headers: privateHeaders },
      );
    }
    if (
      !["returned", "verified"].includes(landing.status) ||
      landing.revision !== body.revision
    )
      return error(
        409,
        "LANDING_CHANGED",
        "This landing is not awaiting a correction or has changed.",
      );

    const beforeSnapshot = snapshotLanding(landing);
    const isReturn = landing.status === "returned";
    const fromStatus = landing.status;
    const toStatus = isReturn ? "pending" : "correction_requested";
    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.landing.updateMany({
        where: {
          id: landingId,
          siteId,
          recorderId: actor.userId,
          status: fromStatus,
          revision: body.revision as number,
        },
        data: {
          ...(isReturn ? payloadLandingData(payload) : {}),
          status: toStatus,
          ...(isReturn ? { verifierId: null } : {}),
          revision: { increment: 1 },
        },
      });
      if (changed.count !== 1) return false;
      if (isReturn)
        await replaceCurrentBatches(tx, landingId, payload, actor.userId);
      await tx.landingReviewEvent.create({
        data: {
          landingId,
          actorId: actor.userId,
          action: isReturn ? "resubmitted_for_check" : "correction_requested",
          fromStatus,
          toStatus,
          revision: landing.revision + 1,
          reason,
          beforeSnapshot,
          afterSnapshot,
        },
      });
      return true;
    });
    if (!updated)
      return error(
        409,
        "LANDING_CHANGED",
        "The landing changed before this correction could be saved.",
      );
    return Response.json(
      {
        id: landingId,
        reference: formatRecordNumber(
          "landing",
          landing.recordNumber,
          landing.createdAt,
        ),
        status: toStatus,
        revision: landing.revision + 1,
      },
      { headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError)
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    return error(
      500,
      "CORRECTION_SAVE_FAILED",
      "The correction was not saved. Your entered values remain available to retry.",
    );
  }
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (typeof value === "object" && value !== null)
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(",")}}`;
  return JSON.stringify(value) ?? "null";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function error(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: privateHeaders },
  );
}

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
