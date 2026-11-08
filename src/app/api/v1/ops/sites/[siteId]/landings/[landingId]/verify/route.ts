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
type Decision =
  "verify" | "return" | "approve_correction" | "reject_correction";

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, landingId } = await context.params;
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
    const decision = (body.decision ?? "verify") as Decision;
    if (
      !["verify", "return", "approve_correction", "reject_correction"].includes(
        decision,
      )
    )
      return error(400, "INVALID_DECISION", "Choose a valid checking action.");
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (
      ["return", "reject_correction"].includes(decision) &&
      (reason.length < 4 || reason.length > 1000)
    )
      return error(
        400,
        "REASON_REQUIRED",
        "Explain why this record is being returned or the correction rejected.",
      );
    if (reason.length > 1000)
      return error(
        400,
        "INVALID_REASON",
        "The checker note must be no longer than 1000 characters.",
      );

    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("landing_checker"))
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Landing checker access is required for this site.",
      );

    const landing = await prisma.landing.findFirst({
      where: { id: landingId, siteId },
      include: {
        participant: { select: { id: true } },
        batches: {
          where: { isCurrent: true },
          orderBy: { createdAt: "asc" },
        },
        reviewEvents: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });
    if (!landing)
      return error(
        404,
        "LANDING_NOT_FOUND",
        "The landing was not found at this site.",
      );
    if (landing.recorderId === actor.userId)
      return error(
        403,
        "SEPARATION_REQUIRED",
        "A different authorised staff member must check this landing.",
      );
    const actionForDecision: Record<Decision, string> = {
      verify: "verified",
      return: "returned_for_correction",
      approve_correction: "correction_approved",
      reject_correction: "correction_rejected",
    };
    const previousEvent = landing.reviewEvents[0];
    if (
      landing.revision === Number(body.revision) + 1 &&
      previousEvent?.actorId === actor.userId &&
      previousEvent.action === actionForDecision[decision] &&
      (previousEvent.reason ?? "") === reason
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
    if (landing.revision !== body.revision)
      return error(
        409,
        "LANDING_CHANGED",
        "The landing changed; refresh the queue before acting.",
      );

    const currentSnapshot = snapshotLanding(landing);
    if (decision === "verify" || decision === "return") {
      if (landing.status !== "pending")
        return error(
          409,
          "LANDING_NOT_PENDING",
          "Only a pending landing can be verified or returned.",
        );
      const toStatus = decision === "verify" ? "verified" : "returned";
      const changed = await prisma.$transaction(async (tx) => {
        const result = await tx.landing.updateMany({
          where: {
            id: landingId,
            siteId,
            status: "pending",
            revision: body.revision as number,
            recorderId: { not: actor.userId },
          },
          data: {
            status: toStatus,
            verifierId: decision === "verify" ? actor.userId : null,
            revision: { increment: 1 },
          },
        });
        if (result.count !== 1) return false;
        await tx.landingReviewEvent.create({
          data: {
            landingId,
            actorId: actor.userId,
            action:
              decision === "verify" ? "verified" : "returned_for_correction",
            fromStatus: "pending",
            toStatus,
            revision: landing.revision + 1,
            reason: reason || null,
            beforeSnapshot: currentSnapshot,
            afterSnapshot:
              decision === "verify" ? currentSnapshot : Prisma.JsonNull,
          },
        });
        return true;
      });
      if (!changed)
        return error(
          409,
          "LANDING_CHANGED",
          "The landing changed or is no longer awaiting checking.",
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
    }

    if (landing.status !== "correction_requested")
      return error(
        409,
        "CORRECTION_NOT_PENDING",
        "There is no correction awaiting this checker.",
      );
    const correctionEvent = landing.reviewEvents.find(
      (event) => event.action === "correction_requested",
    );
    if (!correctionEvent?.afterSnapshot)
      return error(
        409,
        "CORRECTION_MISSING",
        "The submitted correction details are unavailable; the original record remains unchanged.",
      );

    const isApproval = decision === "approve_correction";
    const proposed = isApproval
      ? parseLandingPayload(
          correctionEvent.afterSnapshot,
          landing.participantId,
        )
      : null;
    if (isApproval && !proposed)
      return error(
        409,
        "CORRECTION_INVALID",
        "The proposed correction is invalid; the original record remains unchanged.",
      );
    if (proposed && proposed.batches.length !== landing.batches.length)
      return error(
        409,
        "BATCH_COUNT_LOCKED",
        "The correction no longer matches the auditable species rows.",
      );

    const finalStatus = "verified";
    const changed = await prisma.$transaction(async (tx) => {
      const result = await tx.landing.updateMany({
        where: {
          id: landingId,
          siteId,
          status: "correction_requested",
          revision: body.revision as number,
          recorderId: { not: actor.userId },
        },
        data: {
          status: finalStatus,
          ...(isApproval && proposed ? payloadLandingData(proposed) : {}),
          ...(isApproval ? { verifierId: actor.userId } : {}),
          revision: { increment: 1 },
        },
      });
      if (result.count !== 1) return false;
      if (isApproval && proposed)
        await replaceCurrentBatches(
          tx,
          landingId,
          proposed,
          landing.recorderId,
        );
      await tx.landingReviewEvent.create({
        data: {
          landingId,
          actorId: actor.userId,
          action: isApproval ? "correction_approved" : "correction_rejected",
          fromStatus: "correction_requested",
          toStatus: finalStatus,
          revision: landing.revision + 1,
          reason: reason || null,
          beforeSnapshot: currentSnapshot,
          afterSnapshot: (isApproval && proposed
            ? landingPayloadSnapshot(proposed)
            : currentSnapshot) as Prisma.InputJsonObject,
        },
      });
      return true;
    });
    if (!changed)
      return error(
        409,
        "LANDING_CHANGED",
        "The correction changed before this decision could be saved.",
      );
    return Response.json(
      {
        id: landingId,
        reference: formatRecordNumber(
          "landing",
          landing.recordNumber,
          landing.createdAt,
        ),
        status: finalStatus,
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
      "VERIFICATION_FAILED",
      "The checking action could not be saved. Refresh the queue and retry.",
    );
  }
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
