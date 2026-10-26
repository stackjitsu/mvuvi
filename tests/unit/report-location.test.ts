import { describe, expect, it, vi } from "vitest";
import {
  LocationCaptureError,
  requestBrowserLocation,
} from "../../src/features/reports/report-location";

function position(
  latitude: number,
  longitude: number,
  accuracy: number,
): GeolocationPosition {
  return {
    coords: {
      latitude,
      longitude,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
    },
    timestamp: Date.now(),
    toJSON: () => ({}),
  };
}

describe("explicit browser location capture", () => {
  it("returns editable WGS84 coordinates and the browser's accuracy estimate", async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success(position(-4.0435, 39.6682, 18.4));
    });

    await expect(
      requestBrowserLocation({ getCurrentPosition }),
    ).resolves.toEqual({
      latitude: -4.0435,
      longitude: 39.6682,
      accuracyMeters: 18.4,
    });
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
    );
  });

  it("keeps a manual-entry fallback when location is unsupported or permission is denied", async () => {
    await expect(requestBrowserLocation(undefined)).rejects.toMatchObject({
      code: "unsupported",
    });

    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, failure: PositionErrorCallback) => {
        failure({
          code: 1,
          message: "denied",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        });
      },
    );
    await expect(
      requestBrowserLocation({ getCurrentPosition }),
    ).rejects.toMatchObject({ code: "permission_denied" });
  });

  it.each([
    [2, "position_unavailable"],
    [3, "timeout"],
  ] as const)(
    "maps geolocation error code %i to %s",
    async (code, expected) => {
      const getCurrentPosition = vi.fn(
        (_success: PositionCallback, failure: PositionErrorCallback) => {
          failure({
            code,
            message: "failed",
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          });
        },
      );
      await expect(
        requestBrowserLocation({ getCurrentPosition }),
      ).rejects.toMatchObject({ code: expected });
    },
  );

  it("rejects invalid coordinates and accuracy values", async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success(position(91, 39, 5));
    });
    await expect(
      requestBrowserLocation({ getCurrentPosition }),
    ).rejects.toBeInstanceOf(LocationCaptureError);
    await expect(requestBrowserLocation(null)).rejects.toMatchObject({
      code: "unsupported",
    });
  });
});
