import { prisma } from "@/db/client";
import {
  isReferralAction,
  nextReferralStatus,
  type ReferralStatus,
} from "@/server/application/ops/referral-status";
import {
  DroneApiError,
  ENV_REVIEWER_CAPABILITIES,
  json,
  readJsonBody,
  requireIdempotencyKey,
  requireSiteCapability,
  withDroneActor,
} from "@/server/application/drone/http";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string; flightId: string }> };

// Records an operator-reported handoff step for a flight-cell referral, on
// the same trail as survey referrals. Mvuvi does not send the referral.
export async function POST(request: Request, context: RouteContext) {
  return withDroneActor(
    request,
    {
      code: "REFERRAL_EVENT_FAILED",
      message: "The referral step could not be recorded.",
    },
    async (actor) => {
      const { siteId, flightId } = await context.params;
      await requireSiteCapability(
        siteId,
        actor.userId,
        ENV_REVIEWER_CAPABILITIES,
        "Environmental reviewer access is required for this site.",
      );
      requireIdempotencyKey(request);
      const body = await readJsonBody(request);
      const record =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>)
          : {};
      if (!isReferralAction(record.action))
        throw new DroneApiError(
          400,
          "INVALID_REFERRAL_ACTION",
          "Choose sent_by_operator, acknowledged, actioned or returned.",
        );
      const action = record.action;
      const note = typeof record.note === "string" ? record.note.trim() : "";
      if (note.length > 1000)
        throw new DroneApiError(
          400,
          "INVALID_REFERRAL_NOTE",
          "The note must be no longer than 1000 characters.",
        );
      const cellKey = typeof record.cellKey === "string" ? record.cellKey : "";
      const referral = await prisma.environmentalReferral.findFirst({
        where: { flightId, hotspotCellKey: cellKey, flight: { siteId } },
        select: { id: true, status: true },
      });
      if (!referral)
        throw new DroneApiError(
          404,
          "REFERRAL_NOT_FOUND",
          "No prepared referral package exists for this cell.",
        );
      const fromStatus = referral.status as ReferralStatus;
      const toStatus = nextReferralStatus(fromStatus, action);
      if (!toStatus)
        throw new DroneApiError(
          409,
          "INVALID_REFERRAL_TRANSITION",
          `A referral that is ${fromStatus} cannot be marked ${action}.`,
        );
      const event = await prisma.$transaction(async (tx) => {
        const moved = await tx.environmentalReferral.updateMany({
          where: { id: referral.id, status: fromStatus },
          data: { status: toStatus },
        });
        if (moved.count !== 1) return null;
        return tx.environmentalReferralEvent.create({
          data: {
            referralId: referral.id,
            action,
            fromStatus,
            toStatus,
            note: note || null,
            actorId: actor.userId,
          },
          select: { id: true, action: true, toStatus: true, createdAt: true },
        });
      });
      if (!event)
        throw new DroneApiError(
          409,
          "REFERRAL_CHANGED",
          "The referral changed; refresh before recording a step.",
        );
      return json({ referralId: referral.id, status: toStatus, event }, 201);
    },
  );
}
