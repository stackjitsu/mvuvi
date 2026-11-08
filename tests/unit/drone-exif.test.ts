import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  parseExifDate,
  readDjiXmp,
  readJpegMetadata,
} from "@/server/application/drone/exif";
import {
  syntheticDroneJpeg,
  syntheticNadirPhoto,
} from "../helpers/synthetic-drone-jpeg";

// All images here are SYNTHETIC byte arrays built in code.

describe("drone JPEG metadata (EXIF + DJI XMP)", () => {
  it("reads size, GPS (south/east), capture time and DJI XMP values", () => {
    const metadata = readJpegMetadata(syntheticNadirPhoto());
    expect(metadata).not.toBeNull();
    expect(metadata?.widthPx).toBe(5472);
    expect(metadata?.heightPx).toBe(3648);
    expect(metadata?.latitude).toBeCloseTo(-4.0436, 6);
    expect(metadata?.longitude).toBeCloseTo(39.6683, 6);
    expect(metadata?.relativeAltitudeM).toBe(40);
    expect(metadata?.gimbalPitchDeg).toBe(-90);
    expect(metadata?.yawDeg).toBe(12.5);
    // No OffsetTimeOriginal: East Africa Time is assumed.
    expect(metadata?.capturedAt?.toISOString()).toBe(
      "2026-11-01T04:30:00.000Z",
    );
    expect(metadata?.hasMetadata).toBe(true);
  });

  it("honours OffsetTimeOriginal and reads big-endian TIFF", () => {
    const metadata = readJpegMetadata(
      syntheticDroneJpeg({
        bigEndian: true,
        dateTimeOriginal: "2026:03:05 10:00:00",
        offsetTimeOriginal: "+00:00",
        latitude: 12.5,
        longitude: -70.25,
      }),
    );
    expect(metadata?.capturedAt?.toISOString()).toBe(
      "2026-03-05T10:00:00.000Z",
    );
    expect(metadata?.latitude).toBeCloseTo(12.5, 6);
    expect(metadata?.longitude).toBeCloseTo(-70.25, 6);
  });

  it("reads XMP written as elements, and DJI's GpsLongtitude spelling as a position fallback", () => {
    const metadata = readJpegMetadata(
      syntheticDroneJpeg({
        xmpForm: "element",
        relativeAltitude: "+35.2",
        gimbalPitch: "-85.5",
        xmpLatitude: "-4.05",
        xmpLongitudeTypo: "39.67",
      }),
    );
    expect(metadata?.relativeAltitudeM).toBe(35.2);
    expect(metadata?.gimbalPitchDeg).toBe(-85.5);
    expect(metadata?.latitude).toBe(-4.05);
    expect(metadata?.longitude).toBe(39.67);
  });

  it("reports no metadata for a bare JPEG, and null when there is no frame header", () => {
    const bare = readJpegMetadata(
      syntheticDroneJpeg({ width: 800, height: 600 }),
    );
    expect(bare).toMatchObject({
      widthPx: 800,
      heightPx: 600,
      latitude: null,
      capturedAt: null,
      relativeAltitudeM: null,
      gimbalPitchDeg: null,
      hasMetadata: false,
    });
    expect(
      readJpegMetadata(syntheticDroneJpeg({ omitFrame: true })),
    ).toBeNull();
    expect(
      readJpegMetadata(new Uint8Array([0x89, 0x50, 0x4e, 0x47])),
    ).toBeNull();
  });

  it("ignores a 0,0 GPS fix and out-of-range XMP values", () => {
    const metadata = readJpegMetadata(
      syntheticDroneJpeg({
        latitude: 0,
        longitude: 0,
        gimbalPitch: "-200",
        relativeAltitude: "abc",
      }),
    );
    expect(metadata?.latitude).toBeNull();
    expect(metadata?.longitude).toBeNull();
    expect(metadata?.gimbalPitchDeg).toBeNull();
    expect(metadata?.relativeAltitudeM).toBeNull();
    expect(metadata?.hasMetadata).toBe(false);
  });

  it("rejects impossible dates", () => {
    expect(parseExifDate("2026:02:31 10:00:00", undefined)).toBeNull();
    expect(parseExifDate("1999:01:01 10:00:00", undefined)).toBeNull();
    expect(parseExifDate("not a date", undefined)).toBeNull();
  });

  it("parses DJI XMP attribute values with signs", () => {
    expect(
      readDjiXmp(
        'drone-dji:RelativeAltitude="+30.10" drone-dji:GimbalPitchDegree="-89.90" drone-dji:FlightYawDegree="-170.3"',
      ),
    ).toMatchObject({
      relativeAltitude: 30.1,
      gimbalPitch: -89.9,
      flightYaw: -170.3,
    });
  });

  it("never throws on truncated or corrupted bytes", () => {
    const valid = syntheticNadirPhoto();
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: valid.length }),
        fc.array(fc.tuple(fc.nat(valid.length - 1), fc.nat(255)), {
          maxLength: 20,
        }),
        (cut, flips) => {
          const bytes = valid.slice(0, cut);
          for (const [index, value] of flips)
            if (index < bytes.length) bytes[index] = value;
          expect(() => readJpegMetadata(bytes)).not.toThrow();
        },
      ),
      { numRuns: 300 },
    );
  });
});
