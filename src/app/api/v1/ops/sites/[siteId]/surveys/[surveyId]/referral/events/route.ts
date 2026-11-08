import { prisma } from "@/db/client";
import {
  isReferralAction,
  nextReferralStatus,
  type ReferralStatus,
} from "@/server/application/ops/referral-status";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string; surveyId: string }> };

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

// Records an operator-reported handoff step. Mvuvi does not send the referral.
export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId, surveyId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("environment_reviewer"))
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental reviewer access is required for this site.",
      );

    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body) || !isReferralAction(body.action))
      return error(
        400,
        "INVALID_REFERRAL_ACTION",
        "Choose sent_by_operator, acknowledged, actioned or returned.",
      );
    const note = typeof body.note === "string" ? body.note.trim() : "";
    if (note.length > 1000)
      return error(
        400,
        "INVALID_REFERRAL_NOTE",
        "The note must be no longer than 1000 characters.",
      );

    const referral = await prisma.environmentalReferral.findFirst({
      where: { surveyId, survey: { siteId } },
      select: { id: true, status: true },
    });
    if (!referral)
      return error(
        404,
        "REFERRAL_NOT_FOUND",
        "No prepared referral package exists for this observation.",
      );

    const fromStatus = referral.status as ReferralStatus;
    const toStatus = nextReferralStatus(fromStatus, body.action);
    if (!toStatus)
      return error(
        409,
        "INVALID_REFERRAL_TRANSITION",
        `A referral that is ${fromStatus} cannot be marked ${body.action}.`,
      );

    // Guarded update: only one request can move the referral from fromStatus.
    const event = await prisma.$transaction(async (tx) => {
      const moved = await tx.environmentalReferral.updateMany({
        where: { id: referral.id, status: fromStatus },
        data: { status: toStatus },
      });
      if (moved.count !== 1) return null;
      return tx.environmentalReferralEvent.create({
        data: {
          referralId: referral.id,
          action: body.action as string,
          fromStatus,
          toStatus,
          note: note || null,
          actorId: actor.userId,
        },
        select: { id: true, action: true, toStatus: true, createdAt: true },
      });
    });
    if (!event)
      return error(
        409,
        "REFERRAL_CHANGED",
        "The referral changed; refresh before recording a step.",
      );

    return Response.json(
      { referralId: referral.id, status: toStatus, event },
      { status: 201, headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    }
    return error(
      500,
      "REFERRAL_EVENT_FAILED",
      "The referral step could not be recorded.",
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
