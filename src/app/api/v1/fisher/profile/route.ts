import { prisma } from "@/db/client";
import {
  retiredSelfServiceResponse,
  selfServiceRetired,
} from "@/server/application/shared/retired-self-service";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const fisher = await getReporterIdentity(request.headers);
    const [user, profile] = await Promise.all([
      prisma.user.findUnique({
        where: { id: fisher.userId },
        select: { name: true },
      }),
      prisma.fisherProfile.findUnique({ where: { userId: fisher.userId } }),
    ]);
    return Response.json(
      { name: user?.name ?? "", profile },
      { headers: privateHeaders },
    );
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) return authError(cause);
    return error(
      500,
      "PROFILE_LOAD_FAILED",
      "Your fisher details could not be loaded.",
    );
  }
}

export async function PUT(request: Request) {
  if (selfServiceRetired()) return retiredSelfServiceResponse();
  try {
    const fisher = await getReporterIdentity(request.headers);
    const body: unknown = await request.json().catch(() => null);
    const parsed = parseProfile(body);
    if (!parsed)
      return error(
        400,
        "INVALID_PROFILE",
        "Check the fisher, BMU, licence, and vessel details.",
      );
    const profile = await prisma.fisherProfile.upsert({
      where: { userId: fisher.userId },
      create: { userId: fisher.userId, ...parsed, source: "self_reported" },
      update: { ...parsed, source: "self_reported" },
    });
    return Response.json({ profile }, { headers: privateHeaders });
  } catch (cause) {
    if (cause instanceof ReporterAuthorizationError) return authError(cause);
    return error(
      500,
      "PROFILE_SAVE_FAILED",
      "Your fisher details could not be saved.",
    );
  }
}

function parseProfile(value: unknown) {
  if (!isRecord(value)) return null;
  const text = (key: string, max: number): string | null | false => {
    const raw = value[key];
    if (raw === undefined || raw === null || raw === "") return null;
    if (typeof raw !== "string" || raw.trim().length > max) return false;
    return raw.trim();
  };
  const bmuName = text("bmuName", 120);
  const bmuMemberReference = text("bmuMemberReference", 120);
  const kefsFisherReference = text("kefsFisherReference", 120);
  const fishingLicenceReference = text("fishingLicenceReference", 120);
  const vesselRegistrationReference = text("vesselRegistrationReference", 120);
  const vesselType = text("vesselType", 100);
  const vesselOwnershipReference = text("vesselOwnershipReference", 120);
  const defaultGearType = text("defaultGearType", 120);
  if (
    [
      bmuName,
      bmuMemberReference,
      kefsFisherReference,
      fishingLicenceReference,
      vesselRegistrationReference,
      vesselType,
      vesselOwnershipReference,
      defaultGearType,
    ].includes(false)
  )
    return null;
  const vesselLengthM =
    value.vesselLengthM === "" ||
    value.vesselLengthM === null ||
    value.vesselLengthM === undefined
      ? null
      : Number(value.vesselLengthM);
  const defaultGearCount =
    value.defaultGearCount === "" ||
    value.defaultGearCount === null ||
    value.defaultGearCount === undefined
      ? null
      : Number(value.defaultGearCount);
  if (
    vesselLengthM !== null &&
    (!Number.isFinite(vesselLengthM) ||
      vesselLengthM <= 0 ||
      vesselLengthM > 100)
  )
    return null;
  if (
    defaultGearCount !== null &&
    (!Number.isInteger(defaultGearCount) ||
      defaultGearCount < 0 ||
      defaultGearCount > 10000)
  )
    return null;
  const validUntilValue = value.fishingLicenceValidUntil;
  const fishingLicenceValidUntil =
    validUntilValue === "" ||
    validUntilValue === null ||
    validUntilValue === undefined
      ? null
      : typeof validUntilValue === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(validUntilValue)
        ? new Date(`${validUntilValue}T00:00:00.000Z`)
        : false;
  if (
    fishingLicenceValidUntil === false ||
    (fishingLicenceValidUntil &&
      Number.isNaN(fishingLicenceValidUntil.getTime()))
  )
    return null;
  const cleanText = (item: string | null | false): string | null =>
    item === false ? null : item;
  return {
    bmuName: cleanText(bmuName),
    bmuMemberReference: cleanText(bmuMemberReference),
    kefsFisherReference: cleanText(kefsFisherReference),
    fishingLicenceReference: cleanText(fishingLicenceReference),
    fishingLicenceValidUntil,
    vesselRegistrationReference: cleanText(vesselRegistrationReference),
    vesselType: cleanText(vesselType),
    vesselLengthM,
    vesselOwnershipReference: cleanText(vesselOwnershipReference),
    defaultGearType: cleanText(defaultGearType),
    defaultGearCount,
  };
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
