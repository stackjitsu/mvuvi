import { createHash } from "node:crypto";
import { formatRecordNumber, matchesRecordNumber } from "@/lib/record-number";
import {
  encodeLandingCursor,
  landingListWhere,
  parseLandingListQuery,
} from "@/server/application/ops/landing-list-query";
import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ siteId: string }> };

type BatchInput = {
  speciesName: string;
  netKg: number;
  grossKg?: number;
  tareKg?: number;
  measurementSource: "manual" | "simulated";
  eventId?: string;
  eventPayloadHash?: string;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    const capabilities = assignment?.capabilities ?? [];
    if (
      !capabilities.some((capability) =>
        ["landing_attendant", "landing_checker"].includes(capability),
      )
    ) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "BMU landing-station access is required for this site.",
      );
    }
    // Validate after the site check so an unassigned caller learns nothing.
    const parsed = parseLandingListQuery(new URL(request.url).searchParams);
    if (!parsed.ok) return error(400, parsed.error.code, parsed.error.message);
    const query = parsed.query;
    const rows = await prisma.landing.findMany({
      where: landingListWhere(siteId, query),
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: query.limit + 1,
      include: {
        participant: {
          select: {
            id: true,
            displayName: true,
            externalReference: true,
            membershipState: true,
            bmuMemberReference: true,
            kefsFisherReference: true,
            fishingLicenceReference: true,
            userId: true,
          },
        },
        batches: {
          where: { isCurrent: true },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            speciesName: true,
            grossKg: true,
            tareKg: true,
            netKg: true,
            measurementSource: true,
            createdAt: true,
          },
        },
        reviewEvents: {
          orderBy: { createdAt: "desc" },
          take: 20,
          include: { actor: { select: { name: true } } },
        },
      },
    });
    const hasMore = rows.length > query.limit;
    const page = hasMore ? rows.slice(0, query.limit) : rows;
    const number = query.number;
    // A typed year must match the record's own year; otherwise "not found".
    const landings = number
      ? page.filter((landing) =>
          matchesRecordNumber(
            number,
            "landing",
            landing.recordNumber,
            landing.createdAt,
          ),
        )
      : page;
    const last = page.at(-1);
    return Response.json(
      {
        items: landings.map((landing) => ({
          id: landing.id,
          participant: {
            id: landing.participant.id,
            displayName: landing.participant.displayName,
            externalReference: landing.participant.externalReference,
            membershipState: landing.participant.membershipState,
            bmuMemberReference: landing.participant.bmuMemberReference,
            kefsFisherReference: landing.participant.kefsFisherReference,
            fishingLicenceReference:
              landing.participant.fishingLicenceReference,
            linkedToAccount: landing.participant.userId !== null,
          },
          occurredAt: landing.occurredAt.toISOString(),
          recordedAt: landing.recordedAt.toISOString(),
          reportedLate: landing.reportedLate,
          vesselType: landing.vesselType,
          vesselLengthM:
            landing.vesselLengthM === null
              ? null
              : Number(landing.vesselLengthM),
          registrationRef: landing.registrationRef,
          crewSize: landing.crewSize,
          gearType: landing.gearType,
          gearCount: landing.gearCount,
          fishingGround: landing.fishingGround,
          vesselOwnershipReference: landing.vesselOwnershipReference,
          durationHours:
            landing.durationHours === null
              ? null
              : Number(landing.durationHours),
          reference: formatRecordNumber(
            "landing",
            landing.recordNumber,
            landing.createdAt,
          ),
          status: landing.status,
          revision: landing.revision,
          canVerify:
            capabilities.includes("landing_checker") &&
            landing.recorderId !== actor.userId &&
            ["pending", "correction_requested"].includes(landing.status),
          canAnalyseSpecies:
            capabilities.includes("landing_attendant") &&
            landing.recorderId === actor.userId &&
            landing.status === "pending",
          canCorrect:
            capabilities.includes("landing_attendant") &&
            landing.recorderId === actor.userId &&
            ["returned", "verified"].includes(landing.status),
          reviewEvents: landing.reviewEvents.map((event) => ({
            action: event.action,
            fromStatus: event.fromStatus,
            toStatus: event.toStatus,
            revision: event.revision,
            reason: event.reason,
            actorName: event.actor.name,
            createdAt: event.createdAt.toISOString(),
            beforeSnapshot: event.beforeSnapshot,
            afterSnapshot: event.afterSnapshot,
          })),
          batches: landing.batches.map((batch) => ({
            ...batch,
            grossKg: batch.grossKg === null ? null : Number(batch.grossKg),
            tareKg: batch.tareKg === null ? null : Number(batch.tareKg),
            netKg: Number(batch.netKg),
            createdAt: batch.createdAt.toISOString(),
          })),
        })),
        hasMore,
        nextCursor: hasMore && last ? encodeLandingCursor(last) : null,
        capabilities,
      },
      { headers: privateHeaders },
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
      "LANDINGS_UNAVAILABLE",
      "BMU landings could not be loaded.",
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
    if (!idempotencyKey || idempotencyKey.length > 128) {
      return error(
        400,
        "IDEMPOTENCY_KEY_REQUIRED",
        "A valid Idempotency-Key is required.",
      );
    }

    const payload: unknown = await request.json().catch(() => null);
    const parsed = parseLanding(payload);
    if (!parsed)
      return error(
        400,
        "INVALID_LANDING",
        "Check the landing details and try again.",
      );
    if (
      process.env.NODE_ENV === "production" &&
      parsed.batches.some((batch) => batch.measurementSource === "simulated")
    ) {
      return error(
        403,
        "LOCAL_SIMULATOR_DISABLED",
        "Local simulated readings are disabled in production.",
      );
    }

    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("landing_attendant")) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Landing attendant access is required for this site.",
      );
    }

    const participant = await prisma.landingParticipant.findFirst({
      where: { id: parsed.participantId, siteId },
      select: { id: true },
    });
    if (!participant)
      return error(
        404,
        "PARTICIPANT_NOT_FOUND",
        "The participant is not assigned to this site.",
      );

    const canonical = JSON.stringify(parsed);
    const requestHash = createHash("sha256").update(canonical).digest("hex");
    const previous = await prisma.landing.findUnique({
      where: {
        recorderId_idempotencyKey: { recorderId: actor.userId, idempotencyKey },
      },
      include: { batches: true },
    });
    if (previous) {
      if (previous.requestHash !== requestHash) {
        return error(
          409,
          "IDEMPOTENCY_CONFLICT",
          "This key was already used for different landing details.",
        );
      }
      return Response.json(
        {
          id: previous.id,
          reference: formatRecordNumber(
            "landing",
            previous.recordNumber,
            previous.createdAt,
          ),
          status: previous.status,
          replay: true,
        },
        { headers: privateHeaders },
      );
    }

    const landing = await prisma.landing.create({
      data: {
        siteId,
        participantId: participant.id,
        occurredAt: new Date(parsed.occurredAt),
        reportedLate: parsed.reportedLate,
        vesselType: parsed.vesselType,
        vesselLengthM: parsed.vesselLengthM,
        registrationRef: parsed.registrationRef,
        crewSize: parsed.crewSize,
        gearType: parsed.gearType,
        gearCount: parsed.gearCount,
        fishingGround: parsed.fishingGround,
        vesselOwnershipReference: parsed.vesselOwnershipReference,
        durationHours: parsed.durationHours,
        recorderId: actor.userId,
        idempotencyKey,
        requestHash,
        batches: {
          create: parsed.batches.map((batch) => ({
            speciesName: batch.speciesName,
            grossKg: batch.grossKg,
            tareKg: batch.tareKg,
            netKg: batch.netKg,
            measurementSource: batch.measurementSource,
            eventId: batch.eventId,
            eventPayloadHash: batch.eventPayloadHash,
            recordedById: actor.userId,
          })),
        },
      },
      select: { id: true, status: true, recordNumber: true, createdAt: true },
    });
    return Response.json(
      {
        id: landing.id,
        reference: formatRecordNumber(
          "landing",
          landing.recordNumber,
          landing.createdAt,
        ),
        status: landing.status,
      },
      { status: 201, headers: privateHeaders },
    );
  } catch (error) {
    if (error instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: error.message } },
        { status: error.status, headers: privateHeaders },
      );
    }
    return errorResponse();
  }
}

function parseLanding(value: unknown) {
  if (!isRecord(value) || !isValidDate(value.occurredAt)) return null;
  if (typeof value.participantId !== "string" || !Array.isArray(value.batches))
    return null;
  if (value.batches.length < 1 || value.batches.length > 20) return null;
  const batches: BatchInput[] = [];
  for (const item of value.batches) {
    if (!isRecord(item) || typeof item.speciesName !== "string") return null;
    const speciesName = item.speciesName.trim();
    const measurementSource =
      item.measurementSource === undefined ? "manual" : item.measurementSource;
    const eventId = item.eventId;
    const netKg = finiteNonNegative(item.netKg);
    const grossKg =
      item.grossKg === undefined ? undefined : finiteNonNegative(item.grossKg);
    const tareKg =
      item.tareKg === undefined ? undefined : finiteNonNegative(item.tareKg);
    if (
      !speciesName ||
      speciesName.length > 120 ||
      netKg === null ||
      (measurementSource !== "manual" && measurementSource !== "simulated")
    )
      return null;
    if (
      (item.grossKg !== undefined && grossKg === null) ||
      (item.tareKg !== undefined && tareKg === null)
    ) {
      return null;
    }
    if (measurementSource === "simulated") {
      if (
        typeof eventId !== "string" ||
        eventId.length < 8 ||
        eventId.length > 128 ||
        typeof grossKg !== "number" ||
        typeof tareKg !== "number" ||
        grossKg <= tareKg ||
        grossKg > 1000 ||
        !isRoundedKg(grossKg) ||
        !isRoundedKg(tareKg) ||
        !isRoundedKg(netKg) ||
        Math.abs(grossKg - tareKg - netKg) > 0.001
      ) {
        return null;
      }
    } else if (eventId !== undefined) {
      return null;
    }
    if (
      typeof grossKg === "number" &&
      typeof tareKg === "number" &&
      (tareKg > grossKg || Math.abs(grossKg - tareKg - netKg) > 0.01)
    ) {
      return null;
    }
    const eventPayloadHash =
      measurementSource === "simulated"
        ? createHash("sha256")
            .update(
              JSON.stringify({
                eventId,
                unit: "kg",
                stable: true,
                readingBasis: "gross_with_separate_tare",
                grossKg,
                tareKg,
                netKg,
              }),
            )
            .digest("hex")
        : undefined;
    batches.push({
      speciesName,
      netKg,
      grossKg: typeof grossKg === "number" ? grossKg : undefined,
      tareKg: typeof tareKg === "number" ? tareKg : undefined,
      measurementSource,
      eventId: typeof eventId === "string" ? eventId : undefined,
      eventPayloadHash,
    });
  }
  const reportedLate = value.reportedLate === true;
  const optionalNumber = (key: string, min: number, max: number) => {
    const raw = value[key];
    if (raw === undefined || raw === null) return undefined;
    if (
      typeof raw !== "number" ||
      !Number.isFinite(raw) ||
      raw < min ||
      raw > max
    )
      return null;
    return raw;
  };
  const vesselLengthM = optionalNumber("vesselLengthM", 0, 100);
  const crewSize = optionalNumber("crewSize", 0, 1000);
  const gearCount = optionalNumber("gearCount", 0, 10000);
  const durationHours = optionalNumber("durationHours", 0, 1000);
  if ([vesselLengthM, crewSize, gearCount, durationHours].includes(null))
    return null;
  const optionalText = (key: string, max: number) => {
    const raw = value[key];
    if (raw === undefined || raw === null || raw === "") return undefined;
    if (typeof raw !== "string" || raw.length > max) return null;
    return raw.trim();
  };
  const vesselType = optionalText("vesselType", 100);
  const registrationRef = optionalText("registrationRef", 160);
  const gearType = optionalText("gearType", 120);
  const fishingGround = optionalText("fishingGround", 160);
  const vesselOwnershipReference = optionalText(
    "vesselOwnershipReference",
    160,
  );
  if (
    [
      vesselType,
      registrationRef,
      gearType,
      fishingGround,
      vesselOwnershipReference,
    ].includes(null)
  )
    return null;
  return {
    participantId: value.participantId,
    occurredAt: value.occurredAt,
    reportedLate,
    vesselType,
    vesselLengthM,
    registrationRef,
    crewSize,
    gearType,
    gearCount,
    fishingGround,
    vesselOwnershipReference,
    durationHours,
    batches,
  };
}

function finiteNonNegative(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

function isRoundedKg(value: number) {
  return Math.abs(value - Math.round(value * 1000) / 1000) < 0.000001;
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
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

function errorResponse() {
  return error(500, "LANDING_SAVE_FAILED", "The landing could not be saved.");
}

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
