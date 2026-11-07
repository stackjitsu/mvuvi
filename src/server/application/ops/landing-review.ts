import { Prisma } from "@/generated/prisma/client";
import type { LandingPayload } from "./landing-payload";

type LandingSnapshotSource = {
  participantId: string;
  occurredAt: Date;
  reportedLate: boolean;
  vesselType: string | null;
  vesselLengthM: { toNumber(): number } | number | null;
  registrationRef: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
  fishingGround: string | null;
  vesselOwnershipReference: string | null;
  durationHours: { toNumber(): number } | number | null;
  batches: Array<{
    speciesName: string;
    grossKg: { toNumber(): number } | number | null;
    tareKg: { toNumber(): number } | number | null;
    netKg: { toNumber(): number } | number;
    measurementSource: string;
    eventId: string | null;
    eventPayloadHash: string | null;
  }>;
};

export function snapshotLanding(
  landing: LandingSnapshotSource,
): Prisma.InputJsonObject {
  const numberValue = (value: { toNumber(): number } | number | null) =>
    value === null
      ? null
      : typeof value === "number"
        ? value
        : value.toNumber();
  return {
    participantId: landing.participantId,
    occurredAt: landing.occurredAt.toISOString(),
    reportedLate: landing.reportedLate,
    vesselType: landing.vesselType,
    vesselLengthM: numberValue(landing.vesselLengthM),
    registrationRef: landing.registrationRef,
    crewSize: landing.crewSize,
    gearType: landing.gearType,
    gearCount: landing.gearCount,
    fishingGround: landing.fishingGround,
    vesselOwnershipReference: landing.vesselOwnershipReference,
    durationHours: numberValue(landing.durationHours),
    batches: landing.batches.map((batch) => ({
      speciesName: batch.speciesName,
      grossKg: numberValue(batch.grossKg),
      tareKg: numberValue(batch.tareKg),
      netKg: numberValue(batch.netKg),
      measurementSource: batch.measurementSource,
      eventId: batch.eventId,
      eventPayloadHash: batch.eventPayloadHash,
    })),
  };
}

export function payloadLandingData(payload: LandingPayload) {
  return {
    occurredAt: new Date(payload.occurredAt),
    reportedLate: payload.reportedLate,
    vesselType: payload.vesselType ?? null,
    vesselLengthM: payload.vesselLengthM ?? null,
    registrationRef: payload.registrationRef ?? null,
    crewSize: payload.crewSize ?? null,
    gearType: payload.gearType ?? null,
    gearCount: payload.gearCount ?? null,
    fishingGround: payload.fishingGround ?? null,
    vesselOwnershipReference: payload.vesselOwnershipReference ?? null,
    durationHours: payload.durationHours ?? null,
  };
}

export async function replaceCurrentBatches(
  tx: Prisma.TransactionClient,
  landingId: string,
  payload: LandingPayload,
  actorId: string,
) {
  await tx.landingBatch.updateMany({
    where: { landingId, isCurrent: true },
    data: { isCurrent: false },
  });
  await tx.landingBatch.createMany({
    data: payload.batches.map((batch) => ({
      landingId,
      speciesName: batch.speciesName,
      grossKg: batch.grossKg ?? null,
      tareKg: batch.tareKg ?? null,
      netKg: batch.netKg,
      measurementSource: batch.measurementSource,
      recordedById: actorId,
    })),
  });
}
