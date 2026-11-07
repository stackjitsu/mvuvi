export type LandingBatchPayload = {
  speciesName: string;
  netKg: number;
  grossKg?: number;
  tareKg?: number;
  measurementSource: "manual";
};

export type LandingPayload = {
  participantId: string;
  occurredAt: string;
  reportedLate: boolean;
  vesselType?: string;
  vesselLengthM?: number;
  registrationRef?: string;
  crewSize?: number;
  gearType?: string;
  gearCount?: number;
  fishingGround?: string;
  vesselOwnershipReference?: string;
  durationHours?: number;
  batches: LandingBatchPayload[];
};

export function parseLandingPayload(
  value: unknown,
  participantIdOverride?: string,
): LandingPayload | null {
  if (!isRecord(value) || !isValidDate(value.occurredAt)) return null;
  const participantId = participantIdOverride ?? value.participantId;
  if (typeof participantId !== "string" || !Array.isArray(value.batches))
    return null;
  if (value.batches.length < 1 || value.batches.length > 20) return null;
  const batches: LandingBatchPayload[] = [];
  for (const item of value.batches) {
    if (!isRecord(item) || typeof item.speciesName !== "string") return null;
    const speciesName = item.speciesName.trim();
    const netKg = finiteNonNegative(item.netKg);
    const grossKg =
      item.grossKg === undefined || item.grossKg === null
        ? undefined
        : finiteNonNegative(item.grossKg);
    const tareKg =
      item.tareKg === undefined || item.tareKg === null
        ? undefined
        : finiteNonNegative(item.tareKg);
    if (
      !speciesName ||
      speciesName.length > 120 ||
      netKg === null ||
      (item.measurementSource !== undefined &&
        item.measurementSource !== "manual")
    )
      return null;
    if (
      (item.grossKg !== undefined &&
        item.grossKg !== null &&
        grossKg === null) ||
      (item.tareKg !== undefined && item.tareKg !== null && tareKg === null)
    ) {
      return null;
    }
    if (
      typeof grossKg === "number" &&
      typeof tareKg === "number" &&
      (tareKg > grossKg || Math.abs(grossKg - tareKg - netKg) > 0.01)
    ) {
      return null;
    }
    batches.push({
      speciesName,
      netKg,
      ...(typeof grossKg === "number" ? { grossKg } : {}),
      ...(typeof tareKg === "number" ? { tareKg } : {}),
      measurementSource: "manual",
    });
  }
  const reportedLate = value.reportedLate === true;
  const optionalNumber = (key: string, min: number, max: number) => {
    const raw = value[key];
    if (raw === undefined || raw === null || raw === "") return undefined;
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
    participantId,
    occurredAt: value.occurredAt,
    reportedLate,
    vesselType: asOptional(vesselType),
    vesselLengthM: asOptional(vesselLengthM),
    registrationRef: asOptional(registrationRef),
    crewSize: asOptional(crewSize),
    gearType: asOptional(gearType),
    gearCount: asOptional(gearCount),
    fishingGround: asOptional(fishingGround),
    vesselOwnershipReference: asOptional(vesselOwnershipReference),
    durationHours: asOptional(durationHours),
    batches,
  };
}

export function landingPayloadSnapshot(payload: LandingPayload) {
  return {
    participantId: payload.participantId,
    occurredAt: payload.occurredAt,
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
    batches: payload.batches.map((batch) => ({
      speciesName: batch.speciesName,
      netKg: batch.netKg,
      grossKg: batch.grossKg ?? null,
      tareKg: batch.tareKg ?? null,
      measurementSource: batch.measurementSource,
    })),
  };
}

function asOptional<T>(value: T | undefined | null): T | undefined {
  return value === null ? undefined : value;
}

function finiteNonNegative(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
