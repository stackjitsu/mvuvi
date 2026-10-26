import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ApplicationApiError } from "../../src/server/application/reports/errors";
import {
  canonicalRequestHash,
  detectPhotoMediaType,
  MAX_MULTIPART_BYTES,
  MAX_PHOTO_BYTES,
  parseIdempotencyKey,
  parseMultipartSubmission,
  parseReportJson,
} from "../../src/server/application/reports/validation";
import {
  IDEMPOTENCY_KEY,
  JPEG_BYTES,
  validPhoto,
  validReportInput,
} from "./report-test-helpers";

const payload = {
  observedAt: "2026-10-17T13:20:30+03:00",
  location: { latitude: -6.1623, longitude: 39.1921, confirmed: true },
  description: "Plastic near the shore",
};

function multipartRequest(options?: {
  report?: string;
  photo?: File;
  extra?: [string, string];
}): Request {
  const form = new FormData();
  form.set("report", options?.report ?? JSON.stringify(payload));
  form.set(
    "photo",
    options?.photo ??
      new File([JPEG_BYTES], "waste.jpg", { type: "image/jpeg" }),
  );
  if (options?.extra) form.set(...options.extra);
  return new Request("https://mvuvi.test/api/v1/reports", {
    method: "POST",
    body: form,
  });
}

function streamedMultipartRequest(
  onCancel: () => void,
  onChunk: () => void,
  declaredLength?: number,
): Request {
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        onChunk();
        controller.enqueue(new Uint8Array(1024 * 1024));
      },
      cancel() {
        onCancel();
      },
    },
    { highWaterMark: 0 },
  );
  return new Request("https://mvuvi.test/api/v1/reports", {
    method: "POST",
    headers: {
      "content-type": "multipart/form-data; boundary=test-boundary",
      ...(declaredLength === undefined
        ? {}
        : { "content-length": String(declaredLength) }),
    },
    body,
    duplex: "half",
  } as RequestInit);
}

describe("report input validation", () => {
  it("normalizes offset timestamps to UTC and blank descriptions to null", () => {
    expect(
      parseReportJson({
        ...payload,
        description: " \t\n",
      }),
    ).toEqual({
      observedAt: new Date("2026-10-17T10:20:30.000Z"),
      latitude: -6.1623,
      longitude: 39.1921,
      locationSource: "manual_entry",
      locationAccuracyMeters: null,
      description: null,
    });
  });

  it("accepts GPS provenance with non-negative accuracy and defaults old clients to manual", () => {
    const manual = parseReportJson(payload);
    expect(manual.locationSource).toBe("manual_entry");
    expect(manual.locationAccuracyMeters).toBeNull();

    const gps = parseReportJson({
      ...payload,
      location: {
        ...payload.location,
        source: "browser_geolocation",
        accuracyMeters: 24.5,
      },
    });
    expect(gps).toMatchObject({
      locationSource: "browser_geolocation",
      locationAccuracyMeters: 24.5,
    });
  });

  it.each([
    [
      "unknown location source",
      { ...payload, location: { ...payload.location, source: "exif" } },
    ],
    [
      "GPS without accuracy",
      {
        ...payload,
        location: { ...payload.location, source: "browser_geolocation" },
      },
    ],
    [
      "negative accuracy",
      {
        ...payload,
        location: {
          ...payload.location,
          source: "browser_geolocation",
          accuracyMeters: -1,
        },
      },
    ],
    [
      "accuracy for manual location",
      { ...payload, location: { ...payload.location, accuracyMeters: 4 } },
    ],
  ])("rejects %s", (_label, value) => {
    expect(() => parseReportJson(value)).toThrowError(ApplicationApiError);
  });

  it.each([
    ["missing timezone", { ...payload, observedAt: "2026-10-17T10:20:30" }],
    [
      "invalid calendar day",
      { ...payload, observedAt: "2026-02-30T10:20:30Z" },
    ],
    [
      "unconfirmed coordinates",
      { ...payload, location: { ...payload.location, confirmed: false } },
    ],
    [
      "latitude out of range",
      { ...payload, location: { ...payload.location, latitude: 90.01 } },
    ],
    [
      "longitude out of range",
      { ...payload, location: { ...payload.location, longitude: 181 } },
    ],
    ["unknown property", { ...payload, reviewer: true }],
  ])("rejects %s with a field-specific validation error", (_label, value) => {
    expect(() => parseReportJson(value)).toThrowError(ApplicationApiError);
    try {
      parseReportJson(value);
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        fieldErrors: expect.any(Object),
      });
    }
  });

  it("counts Unicode code points and rejects descriptions longer than 1,000", () => {
    expect(
      parseReportJson({ ...payload, description: "🌊".repeat(1_000) })
        .description,
    ).toHaveLength(2_000);
    expect(() =>
      parseReportJson({ ...payload, description: "🌊".repeat(1_001) }),
    ).toThrowError(ApplicationApiError);
  });

  it("requires one JSON report part and one photo, detects signatures, and caps size", async () => {
    const parsed = await parseMultipartSubmission(multipartRequest());
    expect(parsed.report).toEqual(validReportInput);
    expect(parsed.photo).toEqual(validPhoto);
    expect(
      detectPhotoMediaType(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
    expect(
      detectPhotoMediaType(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
        ]),
      ),
    ).toBe("image/webp");

    await expect(
      parseMultipartSubmission(
        multipartRequest({ extra: ["photo", "duplicate"] }),
      ),
    ).rejects.toMatchObject({ status: 422, fieldErrors: expect.any(Object) });
    await expect(
      parseMultipartSubmission(
        multipartRequest({
          photo: new File([new Uint8Array(MAX_PHOTO_BYTES + 1)], "large.jpg", {
            type: "image/jpeg",
          }),
        }),
      ),
    ).rejects.toMatchObject({ status: 413, code: "PHOTO_TOO_LARGE" });
    await expect(
      parseMultipartSubmission(
        multipartRequest({
          photo: new File(["not an image"], "fake.jpg", { type: "image/jpeg" }),
        }),
      ),
    ).rejects.toMatchObject({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" });
  });

  it("rejects declared oversized multipart bodies before reading them", async () => {
    let canceled = false;
    let chunksRead = 0;
    const request = streamedMultipartRequest(
      () => (canceled = true),
      () => (chunksRead += 1),
      MAX_MULTIPART_BYTES + 1,
    );

    await expect(parseMultipartSubmission(request)).rejects.toMatchObject({
      status: 413,
      code: "PHOTO_TOO_LARGE",
      fieldErrors: { photo: expect.any(Array) },
    });
    expect(canceled).toBe(true);
    expect(chunksRead).toBe(0);
  });

  it("cancels an oversized streamed multipart body when Content-Length is absent", async () => {
    let canceled = false;
    let chunksRead = 0;
    const request = streamedMultipartRequest(
      () => (canceled = true),
      () => (chunksRead += 1),
    );
    expect(request.headers.has("content-length")).toBe(false);

    await expect(parseMultipartSubmission(request)).rejects.toMatchObject({
      status: 413,
      code: "PHOTO_TOO_LARGE",
    });
    expect(canceled).toBe(true);
    expect(chunksRead).toBeLessThanOrEqual(12);
  });

  it("does not trust a dishonest Content-Length below the streamed size", async () => {
    let canceled = false;
    const request = streamedMultipartRequest(
      () => (canceled = true),
      () => undefined,
      1,
    );

    await expect(parseMultipartSubmission(request)).rejects.toMatchObject({
      status: 413,
      code: "PHOTO_TOO_LARGE",
    });
    expect(canceled).toBe(true);
  });

  it("validates UUIDv4 keys and hashes normalized metadata together with photo bytes", () => {
    expect(parseIdempotencyKey(IDEMPOTENCY_KEY.toUpperCase())).toBe(
      IDEMPOTENCY_KEY,
    );
    expect(() => parseIdempotencyKey("not-a-uuid")).toThrowError(
      ApplicationApiError,
    );

    const equivalent = parseReportJson({
      ...payload,
      observedAt: "2026-10-17T10:20:30Z",
    });
    const legacyMetadata = JSON.stringify({
      observedAt: validReportInput.observedAt.toISOString(),
      latitude: validReportInput.latitude,
      longitude: validReportInput.longitude,
      description: validReportInput.description,
      correctionOfId: null,
      mediaType: validPhoto.mediaType,
    });
    const legacyHash = createHash("sha256")
      .update(legacyMetadata, "utf8")
      .update("\0")
      .update(validPhoto.bytes)
      .digest("hex");
    expect(canonicalRequestHash(validReportInput, validPhoto, null)).toBe(
      legacyHash,
    );
    expect(canonicalRequestHash(validReportInput, validPhoto, null)).toBe(
      canonicalRequestHash(equivalent, validPhoto, null),
    );
    expect(
      canonicalRequestHash(
        validReportInput,
        { ...validPhoto, bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x02]) },
        null,
      ),
    ).not.toBe(canonicalRequestHash(validReportInput, validPhoto, null));
    const gpsInput = {
      ...validReportInput,
      locationSource: "browser_geolocation" as const,
      locationAccuracyMeters: 12,
    };
    expect(canonicalRequestHash(gpsInput, validPhoto, null)).not.toBe(
      canonicalRequestHash(validReportInput, validPhoto, null),
    );
  });
});
