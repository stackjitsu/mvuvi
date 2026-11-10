export type CapturedBrowserLocation = {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
};

export type LocationCaptureErrorCode =
  | "unsupported"
  | "permission_denied"
  | "position_unavailable"
  | "timeout"
  | "invalid_position";

export class LocationCaptureError extends Error {
  constructor(readonly code: LocationCaptureErrorCode) {
    super(locationCaptureErrorMessage(code));
    this.name = "LocationCaptureError";
  }
}

export function locationCaptureErrorMessage(
  code: LocationCaptureErrorCode,
): string {
  switch (code) {
    case "unsupported":
      return "This browser does not support location. Enter coordinates manually.";
    case "permission_denied":
      return "Location permission was denied. You can enter coordinates manually.";
    case "position_unavailable":
      return "The location is temporarily unavailable. Enter coordinates manually.";
    case "timeout":
      return "Getting location took too long. Try again or enter coordinates manually.";
    case "invalid_position":
      return "The browser returned an invalid location. Enter coordinates manually.";
  }
}

export function requestBrowserLocation(
  geolocation: Pick<Geolocation, "getCurrentPosition"> | null | undefined,
): Promise<CapturedBrowserLocation> {
  if (!geolocation) {
    return Promise.reject(new LocationCaptureError("unsupported"));
  }

  return new Promise((resolve, reject) => {
    try {
      geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          if (
            !Number.isFinite(latitude) ||
            latitude < -90 ||
            latitude > 90 ||
            !Number.isFinite(longitude) ||
            longitude < -180 ||
            longitude > 180 ||
            !Number.isFinite(accuracy) ||
            accuracy < 0
          ) {
            reject(new LocationCaptureError("invalid_position"));
            return;
          }
          resolve({ latitude, longitude, accuracyMeters: accuracy });
        },
        (error) => {
          const code: LocationCaptureErrorCode =
            error.code === 1
              ? "permission_denied"
              : error.code === 3
                ? "timeout"
                : "position_unavailable";
          reject(new LocationCaptureError(code));
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
      );
    } catch {
      reject(new LocationCaptureError("position_unavailable"));
    }
  });
}
