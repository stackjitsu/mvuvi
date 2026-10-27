import { createHash } from "node:crypto";
import { ApplicationApiError, validationError } from "../reports/errors";
import { detectPhotoMediaType } from "../reports/photo-signature";
import type { PhotoInput, ReportLocationSource } from "../reports/types";
import {
  MAX_MULTIPART_BYTES,
  MAX_PHOTO_BYTES,
  parseIdempotencyKey,
} from "../reports/validation";
import {
  FIELD_OBSERVATION_KINDS,
  type FieldObservationKind,
  type NormalizedCatchInput,
  type NormalizedObservationInput,
  type ObservedSeverity,
} from "./types";

export { parseIdempotencyKey };

const ALLOWED_MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_JSON_BYTES = 64 * 1024;
const RFC3339_WITH_OFFSET =
  /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?([Zz]|[+-]\d{2}:\d{2})$/;
const SEVERITIES = new Set<ObservedSeverity>(["low", "medium", "high"]);

export type ValidatedObservationSubmission = {
  observation: NormalizedObservationInput;
  photo: PhotoInput | null;
  idempotencyKey: string;
};

export type ValidatedCatchSubmission = {
  catchRecord: NormalizedCatchInput;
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

function parseTimestamp(value: unknown, field: string): Date {
  if (typeof value !== "string") {
    failField(field, "Provide an RFC 3339 timestamp with an offset.");
  }
  const parts = RFC3339_WITH_OFFSET.exec(value);
  if (!parts) {
    failField(field, "Provide an RFC 3339 timestamp with an offset.");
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
    failField(field, "Provide a valid RFC 3339 timestamp with an offset.");
  }
  const milliseconds = Date.parse(
    value.replace(/[Tt]/, "T").replace(/[Zz]$/, "Z"),
  );
  if (!Number.isFinite(milliseconds)) {
    failField(field, "Provide a valid RFC 3339 timestamp with an offset.");
  }
  return new Date(milliseconds);
}

type ParsedLocation = {
  latitude: number;
  longitude: number;
  locationSource: ReportLocationSource;
  locationAccuracyMeters: number | null;
};

function parseLocation(
  value: unknown,
  required: boolean,
): ParsedLocation | null {
  if (value === undefined || value === null) {
    if (required)
      failField("location", "Provide confirmed latitude and longitude.");
    return null;
  }
  if (!isRecord(value)) {
    failField("location", "Provide confirmed latitude and longitude.");
  }
  if (
    !hasOnlyKeys(value, [
      "latitude",
      "longitude",
      "confirmed",
      "source",
      "accuracyMeters",
    ])
  ) {
    failField("location", "The location contains an unsupported field.");
  }
  const { latitude, longitude, confirmed } = value;
  const source = value.source === undefined ? "manual_entry" : value.source;
  const accuracyMeters =
    value.accuracyMeters === undefined ? null : value.accuracyMeters;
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
  return {
    latitude,
    longitude,
    locationSource: source,
    locationAccuracyMeters: accuracyMeters,
  };
}

function optionalText(
  value: unknown,
  field: string,
  maximum: number,
  required = false,
): string | null {
  if (value === undefined || value === null) {
    if (required) failField(field, "This field is required.");
    return null;
  }
  if (typeof value !== "string") failField(field, "This field must be text.");
  const trimmed = value.trim();
  if (required && trimmed === "") failField(field, "This field is required.");
  if ([...trimmed].length > maximum) {
    failField(field, `This field must be at most ${maximum} characters.`);
  }
  return trimmed === "" ? null : trimmed;
}

export function parseObservationJson(
  value: unknown,
): NormalizedObservationInput {
  if (!isRecord(value)) {
    failField(
      "observation",
      "The observation part must contain a JSON object.",
    );
  }
  if (
    !hasOnlyKeys(value, [
      "kind",
      "observedAt",
      "location",
      "description",
      "speciesName",
      "severity",
    ])
  ) {
    failField("observation", "The observation contains an unsupported field.");
  }
  if (
    typeof value.kind !== "string" ||
    !FIELD_OBSERVATION_KINDS.includes(value.kind as FieldObservationKind)
  ) {
    failField("kind", "Choose a supported observation type.");
  }
  const kind = value.kind as FieldObservationKind;
  const observedAt = parseTimestamp(value.observedAt, "observedAt");
  const location = parseLocation(value.location, true);
  const description = optionalText(value.description, "description", 1_000);
  const speciesName = optionalText(value.speciesName, "speciesName", 120);
  const severityValue =
    value.severity === undefined || value.severity === null
      ? null
      : value.severity;
  if (
    severityValue !== null &&
    (typeof severityValue !== "string" ||
      !SEVERITIES.has(severityValue as ObservedSeverity))
  ) {
    failField("severity", "Choose a supported severity.");
  }
  const severity =
    severityValue === null ? null : (severityValue as ObservedSeverity);

  if (kind === "species_sighting" && !speciesName) {
    failField("speciesName", "Enter the observed species.");
  }
  if (kind !== "species_sighting" && speciesName) {
    failField(
      "speciesName",
      "Species name only applies to a species sighting.",
    );
  }
  if (kind !== "pollution" && kind !== "hazard" && severity) {
    failField("severity", "Severity only applies to pollution or a hazard.");
  }

  return {
    kind,
    observedAt,
    latitude: location!.latitude,
    longitude: location!.longitude,
    locationSource: location!.locationSource,
    locationAccuracyMeters: location!.locationAccuracyMeters,
    description,
    speciesName,
    severity,
  };
}

export async function parseMultipartObservation(
  request: Request,
): Promise<Omit<ValidatedObservationSubmission, "idempotencyKey">> {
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
  const observationParts = formData.getAll("observation");
  const photoParts = formData.getAll("photo");
  if (
    (entries.length !== 1 && entries.length !== 2) ||
    observationParts.length !== 1 ||
    photoParts.length > 1 ||
    entries.some(([name]) => name !== "observation" && name !== "photo")
  ) {
    failField(
      "form",
      "Include exactly one observation part and at most one photo part.",
    );
  }

  const observationPart = observationParts[0];
  if (typeof observationPart !== "string") {
    failField("observation", "The observation part must contain JSON text.");
  }
  let observationJson: unknown;
  try {
    observationJson = JSON.parse(observationPart);
  } catch {
    failField("observation", "The observation part must contain valid JSON.");
  }
  const observation = parseObservationJson(observationJson);

  if (photoParts.length === 0) {
    return { observation, photo: null };
  }
  const photoPart = photoParts[0];
  if (!(photoPart instanceof File)) {
    failField("photo", "Provide one photo file.");
  }
  if (photoPart.size > MAX_PHOTO_BYTES) throw photoTooLarge();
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
  return { observation, photo: { bytes, mediaType } };
}

export function parseCatchJson(value: unknown): NormalizedCatchInput {
  if (!isRecord(value)) {
    failField("catch", "The catch record must contain a JSON object.");
  }
  if (
    !hasOnlyKeys(value, [
      "occurredAt",
      "speciesName",
      "quantity",
      "unit",
      "totalValueCents",
      "currency",
      "fishingArea",
      "notes",
      "location",
    ])
  ) {
    failField("catch", "The catch record contains an unsupported field.");
  }
  const occurredAt = parseTimestamp(value.occurredAt, "occurredAt");
  const speciesName = optionalText(
    value.speciesName,
    "speciesName",
    120,
    true,
  )!;
  const unit = optionalText(value.unit, "unit", 20, true)!;
  if (
    typeof value.quantity !== "number" ||
    !Number.isFinite(value.quantity) ||
    value.quantity <= 0 ||
    value.quantity > 1_000_000_000 ||
    Math.abs(value.quantity * 1_000 - Math.round(value.quantity * 1_000)) > 1e-6
  ) {
    failField("quantity", "Quantity must be positive with at most 3 decimals.");
  }
  const totalValueCents =
    value.totalValueCents === undefined || value.totalValueCents === null
      ? null
      : value.totalValueCents;
  if (
    totalValueCents !== null &&
    (typeof totalValueCents !== "number" ||
      !Number.isSafeInteger(totalValueCents) ||
      totalValueCents < 0 ||
      totalValueCents > 1_000_000_000_000)
  ) {
    failField(
      "totalValueCents",
      "Total value must be a non-negative integer amount in cents.",
    );
  }
  const currency =
    value.currency === undefined
      ? "KES"
      : optionalText(value.currency, "currency", 3, true)!.toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    failField("currency", "Use a three-letter currency code such as KES.");
  }
  const fishingArea = optionalText(value.fishingArea, "fishingArea", 120);
  const notes = optionalText(value.notes, "notes", 1_000);
  const location = parseLocation(value.location, false);

  return {
    occurredAt,
    speciesName,
    quantity: value.quantity,
    unit,
    totalValueCents,
    currency,
    fishingArea,
    notes,
    latitude: location?.latitude ?? null,
    longitude: location?.longitude ?? null,
    locationSource: location?.locationSource ?? null,
    locationAccuracyMeters: location?.locationAccuracyMeters ?? null,
  };
}

export async function parseCatchSubmission(
  request: Request,
): Promise<Omit<ValidatedCatchSubmission, "idempotencyKey">> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    failField("form", "Submit an application/json request.");
  }
  const text = await readBoundedJsonBody(request);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    failField("catch", "The request body must contain valid JSON.");
  }
  return { catchRecord: parseCatchJson(value) };
}

export function observationRequestHash(
  observation: NormalizedObservationInput,
  photo: PhotoInput | null,
): string {
  const hash = createHash("sha256");
  hash.update(
    JSON.stringify({
      kind: observation.kind,
      observedAt: observation.observedAt.toISOString(),
      latitude: observation.latitude,
      longitude: observation.longitude,
      locationSource: observation.locationSource,
      locationAccuracyMeters: observation.locationAccuracyMeters,
      description: observation.description,
      speciesName: observation.speciesName,
      severity: observation.severity,
      mediaType: photo?.mediaType ?? null,
    }),
    "utf8",
  );
  if (photo) {
    hash.update("\0").update(photo.bytes);
  }
  return hash.digest("hex");
}

export function catchRequestHash(record: NormalizedCatchInput): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        occurredAt: record.occurredAt.toISOString(),
        speciesName: record.speciesName,
        quantity: record.quantity,
        unit: record.unit,
        totalValueCents: record.totalValueCents,
        currency: record.currency,
        fishingArea: record.fishingArea,
        notes: record.notes,
        latitude: record.latitude,
        longitude: record.longitude,
        locationSource: record.locationSource,
        locationAccuracyMeters: record.locationAccuracyMeters,
      }),
      "utf8",
    )
    .digest("hex");
}

export function photoDigest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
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

async function readBoundedJsonBody(request: Request): Promise<string> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength)) {
      failField("form", "Content-Length must be a non-negative integer.");
    }
    if (Number(declaredLength) > MAX_JSON_BYTES) {
      await request.body?.cancel().catch(() => undefined);
      throw new ApplicationApiError(
        413,
        "REQUEST_TOO_LARGE",
        "The request body must be 64 KiB or smaller.",
      );
    }
  }
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > MAX_JSON_BYTES) {
    throw new ApplicationApiError(
      413,
      "REQUEST_TOO_LARGE",
      "The request body must be 64 KiB or smaller.",
    );
  }
  return new TextDecoder().decode(bytes);
}

function photoTooLarge(): ApplicationApiError {
  return new ApplicationApiError(
    413,
    "PHOTO_TOO_LARGE",
    "Photo must be 10 MiB or smaller.",
    { photo: ["Photo must be 10 MiB or smaller."] },
  );
}
