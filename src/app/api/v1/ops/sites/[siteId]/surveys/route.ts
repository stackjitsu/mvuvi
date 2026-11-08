import { createHash } from "node:crypto";
import {
  formatRecordNumber,
  isInternalId,
  matchesRecordNumber,
} from "@/lib/record-number";
import {
  observationListWhere,
  parseObservationLookupQuery,
} from "@/server/application/ops/observation-lookup-query";
import { prisma } from "@/db/client";
import { getRuntimePhotoStorage } from "@/server/application/reports/photo-storage";
import { detectPhotoMediaType } from "@/server/application/reports/photo-signature";
import {
  getReporterIdentity,
  ReporterAuthorizationError,
} from "@/server/auth/reporter-identity";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
type RouteContext = { params: Promise<{ siteId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const capabilities = await getCapabilities(siteId, actor.userId);
    if (
      !capabilities.some((capability) =>
        ["environment_operator", "environment_reviewer"].includes(capability),
      )
    ) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental access is required for this site.",
      );
    }
    // Validate after the site check so an unassigned caller learns nothing.
    const parsed = parseObservationLookupQuery(
      new URL(request.url).searchParams,
    );
    if (!parsed.ok) return error(400, parsed.error.code, parsed.error.message);
    const number = parsed.query.number;
    const rows = await prisma.environmentalSurvey.findMany({
      where: observationListWhere(siteId, parsed.query),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 50,
      select: {
        id: true,
        recordNumber: true,
        surveyReference: true,
        sha256: true,
        capturedAt: true,
        cameraLatitude: true,
        cameraLongitude: true,
        observationLatitude: true,
        observationLongitude: true,
        observationPositionStatus: true,
        observationAccuracyMeters: true,
        reviewStatus: true,
        reviewedAt: true,
        reviewSummary: true,
        createdAt: true,
        uploaderId: true,
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, result: true, createdAt: true },
        },
        referral: {
          select: {
            id: true,
            recordNumber: true,
            status: true,
            recipientCategory: true,
            summary: true,
            createdAt: true,
          },
        },
      },
    });
    // A typed year must match the record's own year; otherwise "not found".
    const surveys = number
      ? rows.filter((survey) =>
          number.kind === "referral"
            ? survey.referral !== null &&
              matchesRecordNumber(
                number,
                "referral",
                survey.referral.recordNumber,
                survey.referral.createdAt,
              )
            : matchesRecordNumber(
                number,
                "observation",
                survey.recordNumber,
                survey.createdAt,
              ),
        )
      : rows;
    return Response.json(
      {
        items: surveys.map((survey) => ({
          ...survey,
          officialNumber: formatRecordNumber(
            "observation",
            survey.recordNumber,
            survey.createdAt,
          ),
          // Typed field reference only; internal ids are never shown.
          fieldReference: isInternalId(survey.surveyReference)
            ? null
            : survey.surveyReference || null,
          referral: survey.referral && {
            ...survey.referral,
            officialNumber: formatRecordNumber(
              "referral",
              survey.referral.recordNumber,
              survey.referral.createdAt,
            ),
          },
        })),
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
      "SURVEY_LIST_FAILED",
      "Environmental records could not be loaded.",
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  let storageKey: string | null = null;
  try {
    const actor = await getReporterIdentity(request.headers);
    const { siteId } = await context.params;
    const capabilities = await getCapabilities(siteId, actor.userId);
    if (!capabilities.includes("environment_operator")) {
      return error(
        403,
        "SITE_ACCESS_REQUIRED",
        "Environmental operator access is required for this site.",
      );
    }

    const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
    if (!idempotencyKey || idempotencyKey.length > 128) {
      return error(
        400,
        "IDEMPOTENCY_KEY_REQUIRED",
        "A valid Idempotency-Key is required.",
      );
    }

    const form = await request.formData();
    const file = form.get("photo");
    if (
      !(file instanceof File) ||
      file.size < 1 ||
      file.size > MAX_IMAGE_BYTES
    ) {
      return error(
        400,
        "INVALID_IMAGE",
        "Choose an image no larger than 10 MiB.",
      );
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mediaType = detectPhotoMediaType(bytes);
    if (!mediaType)
      return error(
        400,
        "INVALID_IMAGE",
        "The file must be a valid JPEG, PNG, or WebP image.",
      );

    const requestedSurveyReference = readText(form, "surveyReference", 120);
    const capturedAt = readDate(form, "capturedAt");
    if (capturedAt === false)
      return error(
        400,
        "INVALID_CAPTURE_TIME",
        "Capture time must be a valid timestamp or left unknown.",
      );
    const cameraLatitude = readCoordinate(form, "cameraLatitude", -90, 90);
    const cameraLongitude = readCoordinate(form, "cameraLongitude", -180, 180);
    const observationLatitude = readCoordinate(
      form,
      "observationLatitude",
      -90,
      90,
    );
    const observationLongitude = readCoordinate(
      form,
      "observationLongitude",
      -180,
      180,
    );
    const accuracyMeters = readNonNegative(
      form,
      "observationAccuracyMeters",
      100000,
    );
    if (
      [
        cameraLatitude,
        cameraLongitude,
        observationLatitude,
        observationLongitude,
        accuracyMeters,
      ].includes(false)
    ) {
      return error(
        400,
        "INVALID_LOCATION",
        "Coordinates and accuracy must be valid numeric values.",
      );
    }
    if ((cameraLatitude === null) !== (cameraLongitude === null)) {
      return error(
        400,
        "INCOMPLETE_CAMERA_POSITION",
        "Provide both camera coordinates or leave both unknown.",
      );
    }
    if ((observationLatitude === null) !== (observationLongitude === null)) {
      return error(
        400,
        "INCOMPLETE_OBSERVATION_POSITION",
        "Provide both observation coordinates or leave both unknown.",
      );
    }
    const positionStatus =
      readText(form, "observationPositionStatus", 20) || "unknown";
    if (!["unknown", "estimated", "confirmed"].includes(positionStatus)) {
      return error(
        400,
        "INVALID_POSITION_STATUS",
        "Observation position status must be unknown, estimated, or confirmed.",
      );
    }
    if (observationLatitude === null && positionStatus !== "unknown") {
      return error(
        400,
        "POSITION_STATUS_MISMATCH",
        "A position without coordinates must remain unknown.",
      );
    }

    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const requestHash = createHash("sha256")
      .update(
        JSON.stringify({
          siteId,
          sha256,
          requestedSurveyReference,
          capturedAt: capturedAt ? capturedAt.toISOString() : null,
          cameraLatitude,
          cameraLongitude,
          observationLatitude,
          observationLongitude,
          positionStatus,
          accuracyMeters,
        }),
      )
      .digest("hex");
    const existing = await prisma.environmentalSurvey.findUnique({
      where: {
        uploaderId_idempotencyKey: { uploaderId: actor.userId, idempotencyKey },
      },
      select: {
        id: true,
        recordNumber: true,
        surveyReference: true,
        sha256: true,
        reviewStatus: true,
        createdAt: true,
        requestHash: true,
      },
    });
    if (existing) {
      if (existing.requestHash !== requestHash)
        return error(
          409,
          "IDEMPOTENCY_CONFLICT",
          "This key was already used for different image details.",
        );
      return Response.json(
        {
          id: existing.id,
          officialNumber: formatRecordNumber(
            "observation",
            existing.recordNumber,
            existing.createdAt,
          ),
          surveyReference: existing.surveyReference,
          sha256: existing.sha256,
          reviewStatus: existing.reviewStatus,
          createdAt: existing.createdAt,
          replay: true,
        },
        { headers: privateHeaders },
      );
    }

    // No typed reference: store none; the official number identifies it.
    const surveyReference = requestedSurveyReference || "";
    storageKey = await getRuntimePhotoStorage().write({ bytes, mediaType });
    const survey = await prisma.environmentalSurvey.create({
      data: {
        siteId,
        surveyReference,
        uploaderId: actor.userId,
        originalStorageKey: storageKey,
        idempotencyKey,
        requestHash,
        mediaType,
        sha256,
        capturedAt: capturedAt || null,
        cameraLatitude:
          typeof cameraLatitude === "number" ? cameraLatitude : null,
        cameraLongitude:
          typeof cameraLongitude === "number" ? cameraLongitude : null,
        observationLatitude:
          typeof observationLatitude === "number" ? observationLatitude : null,
        observationLongitude:
          typeof observationLongitude === "number"
            ? observationLongitude
            : null,
        observationPositionStatus: positionStatus,
        observationAccuracyMeters:
          typeof accuracyMeters === "number" ? accuracyMeters : null,
      },
      select: {
        id: true,
        recordNumber: true,
        surveyReference: true,
        sha256: true,
        reviewStatus: true,
        createdAt: true,
      },
    });
    return Response.json(
      {
        ...survey,
        officialNumber: formatRecordNumber(
          "observation",
          survey.recordNumber,
          survey.createdAt,
        ),
      },
      { status: 201, headers: privateHeaders },
    );
  } catch (cause) {
    if (storageKey)
      await getRuntimePhotoStorage()
        .delete(storageKey)
        .catch(() => undefined);
    if (cause instanceof ReporterAuthorizationError) {
      return Response.json(
        { error: { code: "AUTHENTICATION_REQUIRED", message: cause.message } },
        { status: cause.status, headers: privateHeaders },
      );
    }
    return error(
      500,
      "SURVEY_SAVE_FAILED",
      "The environmental image could not be saved.",
    );
  }
}

async function getCapabilities(
  siteId: string,
  userId: string,
): Promise<string[]> {
  const assignment = await prisma.siteAssignment.findUnique({
    where: { siteId_userId: { siteId, userId } },
    select: { capabilities: true },
  });
  return assignment?.capabilities ?? [];
}

function readText(
  form: FormData,
  key: string,
  maxLength: number,
): string | null {
  const value = form.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null;
}

function readDate(form: FormData, key: string): Date | null | false {
  const value = form.get(key);
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : false;
}

function readCoordinate(
  form: FormData,
  key: string,
  min: number,
  max: number,
): number | null | false {
  const value = form.get(key);
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max
    ? parsed
    : false;
}

function readNonNegative(
  form: FormData,
  key: string,
  max: number,
): number | null | false {
  const value = form.get(key);
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= max
    ? parsed
    : false;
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
