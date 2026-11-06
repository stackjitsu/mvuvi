import { prisma } from "@/db/client";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ siteId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!hasLandingAccess(assignment?.capabilities))
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "BMU landing-station access is required.",
      );

    const participants = await prisma.landingParticipant.findMany({
      where: { siteId },
      orderBy: [{ displayName: "asc" }, { id: "asc" }],
      take: 500,
      select: {
        id: true,
        displayName: true,
        externalReference: true,
        membershipState: true,
        bmuMemberReference: true,
        kefsFisherReference: true,
        fishingLicenceReference: true,
        fishingLicenceState: true,
        fishingLicenceValidUntil: true,
        profileSource: true,
        defaultVesselType: true,
        defaultVesselLengthM: true,
        defaultVesselRegistrationRef: true,
        defaultVesselOwnershipReference: true,
        defaultGearType: true,
        defaultGearCount: true,
        userId: true,
      },
    });
    return Response.json(
      {
        items: participants.map(({ userId, ...participant }) => ({
          ...participant,
          fishingLicenceValidUntil:
            participant.fishingLicenceValidUntil?.toISOString().slice(0, 10) ??
            null,
          defaultVesselLengthM:
            participant.defaultVesselLengthM === null
              ? null
              : Number(participant.defaultVesselLengthM),
          linkedToAccount: userId !== null,
        })),
      },
      { headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) return authError(cause);
    return error(
      500,
      "PARTICIPANTS_UNAVAILABLE",
      "BMU participants could not be loaded.",
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const assignment = await prisma.siteAssignment.findUnique({
      where: { siteId_userId: { siteId, userId: actor.userId } },
      select: { capabilities: true },
    });
    if (!assignment?.capabilities.includes("landing_attendant"))
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Landing attendant access is required to add a participant.",
      );

    const body: unknown = await request.json().catch(() => null);
    const parsed = parseParticipant(body);
    if (!parsed)
      return error(
        400,
        "INVALID_PARTICIPANT",
        "Check the participant, BMU/KeFS references, licence and vessel details.",
      );

    const user = parsed.accountEmail
      ? await prisma.user.findUnique({
          where: { email: parsed.accountEmail },
          select: { id: true },
        })
      : null;
    if (parsed.accountEmail && !user)
      return error(
        404,
        "FISHER_ACCOUNT_NOT_FOUND",
        "No Mvuvi account matches that email. Leave it blank for an assisted/offline participant.",
      );
    if (user) {
      const existingLink = await prisma.landingParticipant.findUnique({
        where: { siteId_userId: { siteId, userId: user.id } },
        select: { id: true },
      });
      if (existingLink)
        return error(
          409,
          "PARTICIPANT_ALREADY_LINKED",
          "This fisher already has a participant record at this site.",
        );
    }
    if (parsed.externalReference) {
      const existingReference = await prisma.landingParticipant.findFirst({
        where: { siteId, externalReference: parsed.externalReference },
        select: { id: true },
      });
      if (existingReference)
        return error(
          409,
          "PARTICIPANT_REFERENCE_EXISTS",
          "That external reference is already in use at this site.",
        );
    }

    const participant = await prisma.landingParticipant.create({
      data: {
        siteId,
        userId: user?.id ?? null,
        displayName: parsed.displayName,
        externalReference: parsed.externalReference,
        membershipState: "unverified",
        bmuMemberReference: parsed.bmuMemberReference,
        kefsFisherReference: parsed.kefsFisherReference,
        fishingLicenceReference: parsed.fishingLicenceReference,
        fishingLicenceState: "unknown",
        fishingLicenceValidUntil: parsed.fishingLicenceValidUntil,
        profileSource: "bmu_station_entry_unverified",
        defaultVesselType: parsed.defaultVesselType,
        defaultVesselLengthM: parsed.defaultVesselLengthM,
        defaultVesselRegistrationRef: parsed.defaultVesselRegistrationRef,
        defaultVesselOwnershipReference: parsed.defaultVesselOwnershipReference,
        defaultGearType: parsed.defaultGearType,
        defaultGearCount: parsed.defaultGearCount,
      },
      select: {
        id: true,
        displayName: true,
        externalReference: true,
        membershipState: true,
        bmuMemberReference: true,
        kefsFisherReference: true,
        fishingLicenceReference: true,
        fishingLicenceState: true,
        fishingLicenceValidUntil: true,
        profileSource: true,
        defaultVesselType: true,
        defaultVesselLengthM: true,
        defaultVesselRegistrationRef: true,
        defaultVesselOwnershipReference: true,
        defaultGearType: true,
        defaultGearCount: true,
        userId: true,
      },
    });
    const { userId: linkedUserId, ...participantData } = participant;
    return Response.json(
      {
        participant: {
          ...participantData,
          fishingLicenceValidUntil:
            participant.fishingLicenceValidUntil?.toISOString().slice(0, 10) ??
            null,
          defaultVesselLengthM:
            participant.defaultVesselLengthM === null
              ? null
              : Number(participant.defaultVesselLengthM),
          linkedToAccount: linkedUserId !== null,
        },
      },
      { status: 201, headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) return authError(cause);
    return error(
      500,
      "PARTICIPANT_SAVE_FAILED",
      "The participant could not be saved.",
    );
  }
}

function parseParticipant(value: unknown) {
  if (!isRecord(value)) return null;
  const text = (key: string, max: number, required = false) => {
    const raw = value[key];
    if (raw === undefined || raw === null || raw === "")
      return required ? false : null;
    if (typeof raw !== "string" || raw.trim().length > max) return false;
    return raw.trim();
  };
  const displayName = text("displayName", 160, true);
  const accountEmail = text("accountEmail", 254);
  const externalReference = text("externalReference", 120);
  const bmuMemberReference = text("bmuMemberReference", 120);
  const kefsFisherReference = text("kefsFisherReference", 120);
  const fishingLicenceReference = text("fishingLicenceReference", 120);
  const defaultVesselType = text("defaultVesselType", 100);
  const defaultVesselRegistrationRef = text(
    "defaultVesselRegistrationRef",
    120,
  );
  const defaultVesselOwnershipReference = text(
    "defaultVesselOwnershipReference",
    120,
  );
  const defaultGearType = text("defaultGearType", 120);
  const textFields = [
    displayName,
    accountEmail,
    externalReference,
    bmuMemberReference,
    kefsFisherReference,
    fishingLicenceReference,
    defaultVesselType,
    defaultVesselRegistrationRef,
    defaultVesselOwnershipReference,
    defaultGearType,
  ];
  if (textFields.includes(false) || typeof displayName !== "string")
    return null;
  const clean = (item: string | null | false): string | null =>
    item === false ? null : item;

  const length = parseOptionalNumber(value.defaultVesselLengthM, 0, 100);
  const gearCount = parseOptionalNumber(value.defaultGearCount, 0, 10000, true);
  if (length === false || gearCount === false) return null;
  const validUntilValue = value.fishingLicenceValidUntil;
  const fishingLicenceValidUntil =
    validUntilValue === undefined ||
    validUntilValue === null ||
    validUntilValue === ""
      ? null
      : typeof validUntilValue === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(validUntilValue)
        ? new Date(`${validUntilValue}T00:00:00.000Z`)
        : false;
  if (
    fishingLicenceValidUntil === false ||
    (fishingLicenceValidUntil &&
      Number.isNaN(fishingLicenceValidUntil.getTime())) ||
    (typeof validUntilValue === "string" &&
      fishingLicenceValidUntil instanceof Date &&
      fishingLicenceValidUntil.toISOString().slice(0, 10) !== validUntilValue)
  )
    return null;
  return {
    displayName,
    accountEmail: clean(accountEmail)?.toLowerCase() ?? null,
    externalReference: clean(externalReference),
    bmuMemberReference: clean(bmuMemberReference),
    kefsFisherReference: clean(kefsFisherReference),
    fishingLicenceReference: clean(fishingLicenceReference),
    fishingLicenceValidUntil,
    defaultVesselType: clean(defaultVesselType),
    defaultVesselLengthM: length,
    defaultVesselRegistrationRef: clean(defaultVesselRegistrationRef),
    defaultVesselOwnershipReference: clean(defaultVesselOwnershipReference),
    defaultGearType: clean(defaultGearType),
    defaultGearCount: gearCount,
  };
}

function parseOptionalNumber(
  value: unknown,
  min: number,
  max: number,
  integer = false,
): number | null | false {
  if (value === undefined || value === null || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  if (
    !Number.isFinite(parsed) ||
    parsed < min ||
    parsed > max ||
    (integer && !Number.isInteger(parsed))
  )
    return false;
  return parsed;
}

function hasLandingAccess(capabilities: string[] | undefined) {
  return (
    capabilities?.some((capability) =>
      ["landing_attendant", "landing_checker"].includes(capability),
    ) ?? false
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function authError(cause: ReporterAuthorizationError) {
  return Response.json(
    { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
    { status: cause.status, headers: privateHeaders },
  );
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
