import { createHash } from "node:crypto";
import { ApplicationApiError, validationError } from "./errors";
import { detectPhotoMediaType } from "./photo-signature";
import type { NormalizedReportInput, PhotoInput } from "./types";

export { detectPhotoMediaType } from "./photo-signature";

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_MULTIPART_BYTES = MAX_PHOTO_BYTES + 64 * 1024;
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const RFC3339_WITH_OFFSET =
  /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?([Zz]|[+-]\d{2}:\d{2})$/;

export type ValidatedSubmission = {
  report: NormalizedReportInput;
  photo: PhotoInput;
  idempotencyKey: string;
};

function failField(field: string, message: string): never {
  throw validationError({ [field]: [message] });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  allowed: string[],
): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

function isRealDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
): boolean {
  if (year < 1 || month < 1 || month > 12 || hour > 23 || minute > 59) {
    return false;
  }

  if (second > 59) return false;

  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day >= 1 && day <= daysInMonth[month - 1]!;
}

function parseObservedAt(value: unknown): Date {
  if (typeof value !== "string") {
    failField("observedAt", "Provide an RFC 3339 timestamp with an offset.");
  }

  const parts = RFC3339_WITH_OFFSET.exec(value);
  if (!parts) {
    failField("observedAt", "Provide an RFC 3339 timestamp with an offset.");
  }

  const [, year, month, day, hour, minute, second, , rawOffset] = parts;
  const offset = rawOffset?.toUpperCase();
  if (
    !isRealDate(
      Number(year),
      Number(month),
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
    ) ||
    (offset !== "Z" &&
      (Number(offset.slice(1, 3)) > 23 || Number(offset.slice(4, 6)) > 59)) ||
    offset === "-00:00"
  ) {
    failField(
      "observedAt",
      "Provide a valid RFC 3339 timestamp with an offset.",
    );
  }

  const normalizedValue = value.replace(/[Tt]/, "T").replace(/[Zz]$/, "Z");
  const milliseconds = Date.parse(normalizedValue);
  if (!Number.isFinite(milliseconds)) {
    failField(
      "observedAt",
      "Provide a valid RFC 3339 timestamp with an offset.",
    );
  }
  return new Date(milliseconds);
}

export function parseReportJson(value: unknown): NormalizedReportInput {
  if (!isRecord(value)) {
    failField("report", "The report part must contain a JSON object.");
  }
  if (!hasOnlyKeys(value, ["observedAt", "location", "description"])) {
    failField("report", "The report contains an unsupported field.");
  }

  const observedAt = parseObservedAt(value.observedAt);
  if (!isRecord(value.location)) {
    failField("location", "Provide confirmed latitude and longitude.");
  }
  if (
    !hasOnlyKeys(value.location, [
      "latitude",
      "longitude",
      "confirmed",
      "source",
      "accuracyMeters",
    ])
  ) {
    failField("location", "The location contains an unsupported field.");
  }

  const { latitude, longitude, confirmed } = value.location;
  const source =
    value.location.source === undefined
      ? "manual_entry"
      : value.location.source;
  const accuracyMeters =
    value.location.accuracyMeters === undefined
      ? null
      : value.location.accuracyMeters;
  if (source !== "manual_entry" && source !== "browser_geolocation") {
    failField("location.source", "Choose a supported location source.");
  }
  if (
    accuracyMeters !== null &&
    (typeof accuracyMeters !== "number" ||
      !Number.isFinite(accuracyMeters) ||
      accuracyMeters < 0)
  ) {
    failField(
      "location.accuracyMeters",
      "Location accuracy must be non-negative meters.",
    );
  }
  if (
    (source === "browser_geolocation" && accuracyMeters === null) ||
    (source === "manual_entry" && accuracyMeters !== null)
  ) {
    failField(
      "location.accuracyMeters",
      "Provide accuracy only for a GPS location.",
    );
  }
  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    failField("location.latitude", "Latitude must be between -90 and 90.");
  }
  if (
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    failField("location.longitude", "Longitude must be between -180 and 180.");
  }
  if (confirmed !== true) {
    failField("location.confirmed", "Confirm the reported coordinates.");
  }

  let description: string | null = null;
  if (value.description !== undefined) {
    if (typeof value.description !== "string") {
      failField("description", "Description must be text.");
    }
    if ([...value.description].length > 1_000) {
      failField("description", "Description must be at most 1,000 characters.");
    }
    description = value.description.trim() === "" ? null : value.description;
  }

  return {
    observedAt,
    latitude,
    longitude,
    locationSource: source,
    locationAccuracyMeters: accuracyMeters,
    description,
  };
}

export function parseIdempotencyKey(value: string | null): string {
  if (!value || !UUID_V4.test(value)) {
    failField("Idempotency-Key", "Provide a UUIDv4 idempotency key.");
  }
  return value.toLowerCase();
}

export type NormalizedReviewInput = {
  decision: "verified" | "rejected";
  humanClassification: string | null;
  reason: string;
};

export function parseReviewJson(value: unknown): NormalizedReviewInput {
  if (!isRecord(value)) {
    failField("review", "The review must contain a JSON object.");
  }
  if (!hasOnlyKeys(value, ["decision", "humanClassification", "reason"])) {
    failField("review", "The review contains an unsupported field.");
  }
  if (value.decision !== "verified" && value.decision !== "rejected") {
    failField("decision", "Choose verified or rejected.");
  }
  let humanClassification: string | null = null;
  if (
    value.humanClassification !== undefined &&
    value.humanClassification !== null
  ) {
    if (typeof value.humanClassification !== "string") {
      failField("humanClassification", "Classification must be text.");
    }
    const trimmed = value.humanClassification.trim();
    if ([...trimmed].length > 200) {
      failField(
        "humanClassification",
        "Classification must be at most 200 characters.",
      );
    }
    humanClassification = trimmed === "" ? null : trimmed;
  }
  if (typeof value.reason !== "string") {
    failField("reason", "Provide a decision reason.");
  }
  const reason = value.reason.trim();
  if ([...reason].length < 3) {
    failField("reason", "Decision reason must be at least 3 characters.");
  }
  if ([...reason].length > 1_000) {
    failField("reason", "Decision reason must be at most 1,000 characters.");
  }
  return { decision: value.decision, humanClassification, reason };
}

export function reviewRequestHash(
  input: NormalizedReviewInput,
  reportId: string,
): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        reportId,
        decision: input.decision,
        humanClassification: input.humanClassification,
        reason: input.reason,
      }),
      "utf8",
    )
    .digest("hex");
}

export async function parseMultipartSubmission(
  request: Request,
): Promise<Omit<ValidatedSubmission, "idempotencyKey">> {
  await enforceDeclaredBodyLimit(request);

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) {
    failField("form", "Submit a multipart/form-data request.");
  }

  let formData: FormData;
  try {
    const boundedRequest = await readBoundedMultipartRequest(request);
    formData = await boundedRequest.formData();
  } catch (error) {
    if (error instanceof ApplicationApiError) throw error;
    failField("form", "The multipart request could not be read.");
  }

  const entries = [...formData.entries()];
  const photoParts = formData.getAll("photo");
  const reportParts = formData.getAll("report");
  if (
    entries.length !== 2 ||
    photoParts.length !== 1 ||
    reportParts.length !== 1 ||
    entries.some(([name]) => name !== "photo" && name !== "report")
  ) {
    failField("form", "Include exactly one report part and one photo part.");
  }

  const reportPart = reportParts[0];
  if (typeof reportPart !== "string") {
    failField("report", "The report part must contain JSON text.");
  }

  let reportJson: unknown;
  try {
    reportJson = JSON.parse(reportPart);
  } catch {
    failField("report", "The report part must contain valid JSON.");
  }
  const report = parseReportJson(reportJson);

  const photoPart = photoParts[0];
  if (!(photoPart instanceof File)) {
    failField("photo", "Provide one photo file.");
  }
  if (photoPart.size > MAX_PHOTO_BYTES) {
    throw photoTooLarge();
  }
  const declaredMediaType = photoPart.type.toLowerCase();
  if (declaredMediaType && !ALLOWED_MEDIA_TYPES.has(declaredMediaType)) {
    throw new ApplicationApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Photo must be a JPEG, PNG, or WebP image.",
      { photo: ["Photo must be a JPEG, PNG, or WebP image."] },
    );
  }

  const bytes = new Uint8Array(await photoPart.arrayBuffer());
  const mediaType = detectPhotoMediaType(bytes);
  if (!mediaType || (declaredMediaType && declaredMediaType !== mediaType)) {
    throw new ApplicationApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Photo must be a JPEG, PNG, or WebP image with a matching file signature.",
      { photo: ["Photo must be a JPEG, PNG, or WebP image."] },
    );
  }

  return { report, photo: { bytes, mediaType } };
}

async function enforceDeclaredBodyLimit(request: Request): Promise<void> {
  const contentLength = request.headers.get("content-length");
  if (contentLength === null) return;
  if (!/^\d+$/.test(contentLength)) {
    failField("form", "Content-Length must be a non-negative integer.");
  }
  if (BigInt(contentLength) > BigInt(MAX_MULTIPART_BYTES)) {
    await request.body?.cancel().catch(() => undefined);
    throw photoTooLarge();
  }
}

async function readBoundedMultipartRequest(request: Request): Promise<Request> {
  const reader = request.body?.getReader();
  if (!reader) failField("form", "The multipart request body is missing.");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (totalBytes + value.byteLength > MAX_MULTIPART_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw photoTooLarge();
      }
      chunks.push(value);
      totalBytes += value.byteLength;
    }
  } catch (error) {
    if (error instanceof ApplicationApiError) throw error;
    await reader.cancel().catch(() => undefined);
    failField("form", "The multipart request could not be read.");
  } finally {
    reader.releaseLock();
  }

  const body = Buffer.concat(chunks, totalBytes);
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  try {
    return new Request(request.url, {
      method: request.method,
      headers,
      body,
    });
  } catch {
    failField("form", "The multipart request could not be read.");
  }
}

function photoTooLarge(): ApplicationApiError {
  return new ApplicationApiError(
    413,
    "PHOTO_TOO_LARGE",
    "Photo must be 10 MiB or smaller.",
    { photo: ["Photo must be 10 MiB or smaller."] },
  );
}

export function canonicalRequestHash(
  report: NormalizedReportInput,
  photo: PhotoInput,
  correctionOfId: string | null,
): string {
  const normalized = JSON.stringify({
    observedAt: report.observedAt.toISOString(),
    latitude: report.latitude,
    longitude: report.longitude,
    ...(report.locationSource === "browser_geolocation"
      ? {
          locationSource: report.locationSource,
          locationAccuracyMeters: report.locationAccuracyMeters,
        }
      : {}),
    description: report.description,
    correctionOfId,
    mediaType: photo.mediaType,
  });
  return createHash("sha256")
    .update(normalized, "utf8")
    .update("\0")
    .update(photo.bytes)
    .digest("hex");
}

export function photoSha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function isUuid(value: string): boolean {
  return UUID_V4.test(value);
}
