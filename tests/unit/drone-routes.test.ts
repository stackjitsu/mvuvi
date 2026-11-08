import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  syntheticDroneJpeg,
  syntheticNadirPhoto,
} from "../helpers/synthetic-drone-jpeg";

// Route handlers for drone surveys with a mocked database and storage.
// Every image is a SYNTHETIC byte array.

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  flightFindFirst: vi.fn(),
  flightUpdateMany: vi.fn(),
  imageFindUnique: vi.fn(),
  imageCreate: vi.fn(),
  tileCreateMany: vi.fn(),
  tileFindMany: vi.fn(),
  tileFindFirst: vi.fn(),
  countFindUnique: vi.fn(),
  countFindMany: vi.fn(),
  countCreate: vi.fn(),
  referralFindUnique: vi.fn(),
  referralCreate: vi.fn(),
  surveyFindFirst: vi.fn(),
  imageFindMany: vi.fn(),
  queryRaw: vi.fn(),
  write: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("@/db/client", () => {
  const client = {
    siteAssignment: { findUnique: m.assignment },
    droneFlight: {
      findFirst: m.flightFindFirst,
      updateMany: m.flightUpdateMany,
    },
    droneImage: {
      findUnique: m.imageFindUnique,
      create: m.imageCreate,
      findMany: m.imageFindMany,
    },
    droneTile: {
      createMany: m.tileCreateMany,
      findMany: m.tileFindMany,
      findFirst: m.tileFindFirst,
    },
    tileCount: {
      findUnique: m.countFindUnique,
      findMany: m.countFindMany,
      create: m.countCreate,
    },
    environmentalReferral: {
      findUnique: m.referralFindUnique,
      create: m.referralCreate,
    },
    environmentalSurvey: { findFirst: m.surveyFindFirst },
    $queryRaw: m.queryRaw,
  };
  return {
    prisma: {
      ...client,
      $transaction: async (fn: (tx: typeof client) => unknown) => fn(client),
    },
  };
});
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
vi.mock("@/server/application/reports/photo-storage", () => ({
  getRuntimePhotoStorage: () => ({ write: m.write, delete: m.remove }),
}));

import { POST as uploadImage } from "@/app/api/v1/ops/sites/[siteId]/drone/flights/[flightId]/images/route";
import { POST as submitCount } from "@/app/api/v1/ops/sites/[siteId]/drone/tiles/[tileId]/counts/route";
import { POST as prepareFlightReferral } from "@/app/api/v1/ops/sites/[siteId]/drone/flights/[flightId]/referral/route";
import { POST as prepareSurveyReferral } from "@/app/api/v1/ops/sites/[siteId]/surveys/[surveyId]/referral/route";

const preset = {
  id: "preset-dji-phantom-4-pro",
  label: "Phantom",
  sensorWidthMm: 13.2,
  sensorHeightMm: 8.8,
  focalLengthMm: 8.8,
  imageWidthPx: 5472,
  imageHeightPx: 3648,
  source: "manufacturer_spec",
  sourceNote: null,
};
const flight = (status = "uploading") => ({
  id: "flight-1",
  recordNumber: 3,
  siteId: "site-1",
  routeId: null,
  routeRevision: null,
  cameraPresetId: preset.id,
  flownAt: new Date("2026-11-01T04:30:00Z"),
  pilotName: "Synthetic pilot",
  permitReference: null,
  weatherNote: null,
  status,
  uploadedById: "operator",
  createdAt: new Date("2026-11-01T05:00:00Z"),
  route: null,
  cameraPreset: preset,
});
const imageContext = {
  params: Promise.resolve({ siteId: "site-1", flightId: "flight-1" }),
};

function uploadRequest(
  bytes: Uint8Array,
  fields: Record<string, string> = {},
  headers: Record<string, string> = {},
) {
  const form = new FormData();
  form.set(
    "image",
    new File([bytes as BlobPart], "synthetic.jpg", { type: "image/jpeg" }),
  );
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return new Request("http://localhost/api", {
    method: "POST",
    headers: { "Idempotency-Key": "image-key-1", ...headers },
    body: form,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "operator" });
  m.assignment.mockResolvedValue({
    capabilities: ["environment_operator", "environment_reviewer"],
  });
  m.flightFindFirst.mockResolvedValue(flight());
  m.imageFindUnique.mockResolvedValue(null);
  m.write.mockResolvedValue("4a243a9b-3f93-40fd-8686-d5ed77ee2914");
  m.remove.mockResolvedValue(undefined);
  m.imageCreate.mockImplementation(async ({ data }) => ({
    id: "image-1",
    ...data,
    createdAt: new Date("2026-11-01T06:00:00Z"),
  }));
  m.tileCreateMany.mockResolvedValue({ count: 12 });
  m.tileFindMany.mockResolvedValue([]);
});

describe("drone image upload", () => {
  it("reads metadata from the file, computes approximate area and creates 12 tiles", async () => {
    const response = await uploadImage(
      uploadRequest(syntheticNadirPhoto()),
      imageContext,
    );
    expect(response.status).toBe(201);
    const data = m.imageCreate.mock.calls[0][0].data;
    expect(data).toMatchObject({
      flightId: "flight-1",
      metadataSource: "exif_xmp",
      widthPx: 5472,
      heightPx: 3648,
      relativeAltitudeM: 40,
      gimbalPitchDeg: -90,
      mediaType: "image/jpeg",
    });
    expect(data.latitude).toBeCloseTo(-4.0436, 6);
    expect(data.gsdCmPerPx).toBeCloseTo(1.0965, 3);
    expect(data.footprintSqm).toBeCloseTo(2400, 0);
    const tiles = m.tileCreateMany.mock.calls[0][0].data;
    expect(tiles).toHaveLength(12);
    expect(tiles[0]).toMatchObject({
      row: 0,
      col: 0,
      x: 0,
      y: 0,
      widthPx: 1368,
      heightPx: 1216,
    });
    expect(m.write).toHaveBeenCalledOnce();
    expect(m.remove).not.toHaveBeenCalled();
    const body = await response.json();
    expect(body.image).not.toHaveProperty("storageKey");
  });

  it("refuses typed metadata for a file that has its own, without storing anything", async () => {
    const response = await uploadImage(
      uploadRequest(syntheticNadirPhoto(), {
        manualLatitude: "-4.1",
        manualLongitude: "39.7",
      }),
      imageContext,
    );
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe(
      "MANUAL_METADATA_NOT_ALLOWED",
    );
    expect(m.write).not.toHaveBeenCalled();
  });

  it("accepts typed metadata for a file with none and marks it manual", async () => {
    const response = await uploadImage(
      uploadRequest(syntheticDroneJpeg({ width: 5472, height: 3648 }), {
        manualLatitude: "-4.0437",
        manualLongitude: "39.6684",
        manualRelativeAltitudeM: "40",
        manualGimbalPitchDeg: "-88",
      }),
      imageContext,
    );
    expect(response.status).toBe(201);
    expect(m.imageCreate.mock.calls[0][0].data).toMatchObject({
      metadataSource: "manual",
      latitude: -4.0437,
      longitude: 39.6684,
      gimbalPitchDeg: -88,
    });
  });

  it("stores an oblique photo with no area and a bare file as 'none'", async () => {
    await uploadImage(
      uploadRequest(syntheticNadirPhoto({ gimbalPitch: "-45" })),
      imageContext,
    );
    expect(m.imageCreate.mock.calls[0][0].data).toMatchObject({
      footprintSqm: null,
      gsdCmPerPx: null,
    });
    expect(m.tileCreateMany.mock.calls[0][0].data[0].areaSqm).toBeNull();
    await uploadImage(
      uploadRequest(
        syntheticDroneJpeg({ padding: 3 }),
        {},
        { "Idempotency-Key": "k2" },
      ),
      imageContext,
    );
    expect(m.imageCreate.mock.calls[1][0].data.metadataSource).toBe("none");
  });

  it("rejects a duplicate image in the same flight", async () => {
    m.imageFindUnique.mockImplementation(async ({ where }) =>
      where.flightId_sha256 ? { id: "existing" } : null,
    );
    const response = await uploadImage(
      uploadRequest(syntheticNadirPhoto()),
      imageContext,
    );
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("DUPLICATE_IMAGE");
    expect(m.write).not.toHaveBeenCalled();
  });

  it("rejects non-JPEG files, oversize declared bodies, locked flights and non-operators", async () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0,
    ]);
    expect((await uploadImage(uploadRequest(png), imageContext)).status).toBe(
      415,
    );

    const big = new Request("http://localhost/api", {
      method: "POST",
      headers: {
        "Idempotency-Key": "k",
        "Content-Type": "multipart/form-data; boundary=x",
        "Content-Length": String(26 * 1024 * 1024),
      },
      body: "--x--",
    });
    const tooLarge = await uploadImage(big, imageContext);
    expect(tooLarge.status).toBe(413);
    expect((await tooLarge.json()).error.code).toBe("IMAGE_TOO_LARGE");

    m.flightFindFirst.mockResolvedValue(flight("counting"));
    expect(
      (await uploadImage(uploadRequest(syntheticNadirPhoto()), imageContext))
        .status,
    ).toBe(409);

    m.assignment.mockResolvedValue({ capabilities: ["environment_reviewer"] });
    expect(
      (await uploadImage(uploadRequest(syntheticNadirPhoto()), imageContext))
        .status,
    ).toBe(403);
    expect(m.write).not.toHaveBeenCalled();
  });

  it("deletes stored bytes when the database write fails", async () => {
    m.imageCreate.mockRejectedValue(new Error("db down"));
    const response = await uploadImage(
      uploadRequest(syntheticNadirPhoto()),
      imageContext,
    );
    expect(response.status).toBe(500);
    expect(m.remove).toHaveBeenCalledWith(
      "4a243a9b-3f93-40fd-8686-d5ed77ee2914",
    );
  });
});

describe("tile counts", () => {
  const tileContext = {
    params: Promise.resolve({ siteId: "site-1", tileId: "tile-1" }),
  };
  const countRequest = (body: unknown, key = "count-key") =>
    new Request("http://localhost/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(body),
    });
  const stored: Array<Record<string, unknown>> = [];

  beforeEach(() => {
    stored.length = 0;
    m.tileFindFirst.mockResolvedValue({
      id: "tile-1",
      x: 0,
      y: 0,
      widthPx: 100,
      heightPx: 100,
      image: { flightId: "flight-1", flight: { status: "ready_for_counting" } },
    });
    m.countFindUnique.mockResolvedValue(null);
    m.countFindMany.mockImplementation(async () => [...stored]);
    m.countCreate.mockImplementation(async ({ data }) => {
      const row = {
        id: `count-${stored.length + 1}`,
        ...data,
        createdAt: new Date(Date.UTC(2026, 10, 1, 8, stored.length)),
      };
      stored.push(row);
      return row;
    });
    m.tileFindMany.mockImplementation(async () => [{ counts: [...stored] }]);
    m.flightUpdateMany.mockResolvedValue({ count: 1 });
  });

  it("records round 1, a correction by the same person, then a check by another person", async () => {
    const body = {
      categories: { plastic_bottle: 1 },
      points: [{ x: 10, y: 10, category: "plastic_bottle" }],
    };
    const first = await submitCount(countRequest(body, "a1"), tileContext);
    expect(first.status).toBe(201);
    expect((await first.json()).count.round).toBe(1);

    const correction = await submitCount(countRequest(body, "a2"), tileContext);
    expect((await correction.json()).count.round).toBe(1);

    m.identity.mockResolvedValue({ userId: "checker" });
    const check = await submitCount(countRequest(body, "b1"), tileContext);
    const checked = await check.json();
    expect(checked.count.round).toBe(2);
    expect(checked.tileState).toBe("agreed");
    expect(checked.flightStatus).toBe("counted");
    expect(m.queryRaw).toHaveBeenCalled();
    expect(m.flightUpdateMany).toHaveBeenLastCalledWith({
      where: {
        id: "flight-1",
        status: {
          in: ["ready_for_counting", "counting", "counted"],
          not: "counted",
        },
      },
      data: { status: "counted" },
    });
  });

  it("flags disagreeing counts and refuses counting before upload is finished", async () => {
    await submitCount(
      countRequest({ categories: { foam: 10 } }, "a1"),
      tileContext,
    );
    m.identity.mockResolvedValue({ userId: "checker" });
    const check = await submitCount(
      countRequest({ categories: { foam: 20 } }, "b1"),
      tileContext,
    );
    expect((await check.json()).tileState).toBe("disagree");

    m.tileFindFirst.mockResolvedValue({
      id: "tile-1",
      x: 0,
      y: 0,
      widthPx: 100,
      heightPx: 100,
      image: { flightId: "flight-1", flight: { status: "uploading" } },
    });
    const early = await submitCount(
      countRequest({ noWaste: true }, "c1"),
      tileContext,
    );
    expect(early.status).toBe(409);
    expect((await early.json()).error.code).toBe("FLIGHT_NOT_READY");
  });

  it("validates points against the tile rectangle", async () => {
    const response = await submitCount(
      countRequest({
        categories: { foam: 1 },
        points: [{ x: 150, y: 10, category: "foam" }],
      }),
      tileContext,
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("POINT_OUTSIDE_TILE");
  });
});

describe("referrals from two sources", () => {
  const post = (body: unknown) =>
    new Request("http://localhost/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": "ref-1",
      },
      body: JSON.stringify(body),
    });

  it("prepares a flight-cell referral with flightId and hotspotCellKey, not a survey", async () => {
    m.flightFindFirst.mockResolvedValue(flight("counted"));
    m.imageFindMany.mockResolvedValue([
      {
        id: "image-1",
        flightId: "flight-1",
        sha256: "a".repeat(64),
        mediaType: "image/jpeg",
        bytes: 10,
        widthPx: 100,
        heightPx: 100,
        capturedAt: null,
        latitude: -4.0436,
        longitude: 39.6683,
        relativeAltitudeM: 40,
        gimbalPitchDeg: -90,
        yawDeg: null,
        metadataSource: "exif_xmp",
        footprintSqm: 100,
        gsdCmPerPx: 10,
        createdAt: new Date(),
        tiles: [
          {
            id: "tile-1",
            imageId: "image-1",
            row: 0,
            col: 0,
            x: 0,
            y: 0,
            widthPx: 100,
            heightPx: 100,
            areaSqm: 100,
            counts: [
              {
                round: 1,
                countedById: "a",
                categories: { foam: 3 },
                points: [],
                noWaste: false,
                unusable: false,
                createdAt: new Date(1),
              },
              {
                round: 2,
                countedById: "b",
                categories: { foam: 3 },
                points: [],
                noWaste: false,
                unusable: false,
                createdAt: new Date(2),
              },
            ],
          },
        ],
      },
    ]);
    m.referralFindUnique.mockResolvedValue(null);
    m.referralCreate.mockResolvedValue({
      id: "ref-1",
      recordNumber: 9,
      status: "prepared",
      createdAt: new Date("2026-11-02T00:00:00Z"),
    });
    const response = await prepareFlightReferral(
      post({
        cellKey: "-8088:79336",
        recipientCategory: "local_authority",
        summary: "Waste counted in this area.",
      }),
      imageContext,
    );
    expect(response.status).toBe(201);
    expect((await response.json()).officialNumber).toBe("REF-2026-00009");
    expect(m.referralCreate.mock.calls[0][0].data).toEqual({
      flightId: "flight-1",
      hotspotCellKey: "-8088:79336",
      preparedById: "operator",
      recipientCategory: "local_authority",
      summary: "Waste counted in this area.",
    });

    const empty = await prepareFlightReferral(
      post({
        cellKey: "-8000:79336",
        recipientCategory: "local_authority",
        summary: "x",
      }),
      imageContext,
    );
    expect(empty.status).toBe(409);
    expect((await empty.json()).error.code).toBe("CELL_NOT_COUNTED");
  });

  it("still prepares survey referrals by surveyId only", async () => {
    m.surveyFindFirst.mockResolvedValue({ id: "survey-1" });
    m.referralFindUnique.mockResolvedValue(null);
    m.referralCreate.mockResolvedValue({
      id: "ref-2",
      recordNumber: 2,
      status: "prepared",
      createdAt: new Date("2026-11-06T08:00:00Z"),
    });
    const response = await prepareSurveyReferral(
      post({ recipientCategory: "site_partner", summary: "Reviewed." }),
      { params: Promise.resolve({ siteId: "site-1", surveyId: "survey-1" }) },
    );
    expect(response.status).toBe(201);
    expect(m.referralFindUnique).toHaveBeenCalledWith({
      where: { surveyId: "survey-1" },
    });
    expect(m.referralCreate.mock.calls[0][0].data).toEqual({
      surveyId: "survey-1",
      preparedById: "operator",
      recipientCategory: "site_partner",
      summary: "Reviewed.",
    });
  });
});
