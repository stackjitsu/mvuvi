export type WokwiBinTelemetry = {
  schemaVersion: "bin-telemetry-draft-v1";
  simulated: true;
  provenance: "wokwi_simulated";
  transport: "wokwi_serial";
  deviceId: "wokwi-bin-001";
  siteRef: "demo-site-001";
  assetRef: "demo-bin-001";
  eventId: string;
  sequence: number;
  capturedAt: null;
  uptimeMs: number;
  measurement: {
    sensorType: "generic_ultrasonic_distance_proxy";
    distanceCm: number | null;
    fillPercent: number | null;
    validSamples: number;
    requestedSamples: 5;
    quality: "valid" | "insufficient_valid_samples";
  };
  calibration: { emptyDistanceCm: number; fullDistanceCm: number };
};

export function parseWokwiBinTelemetry(
  value: unknown,
): WokwiBinTelemetry | null {
  if (!isRecord(value) || !hasExactKeys(value, TOP_LEVEL_KEYS)) return null;
  if (
    value.schemaVersion !== "bin-telemetry-draft-v1" ||
    value.simulated !== true ||
    value.provenance !== "wokwi_simulated" ||
    value.transport !== "wokwi_serial" ||
    value.deviceId !== "wokwi-bin-001" ||
    value.siteRef !== "demo-site-001" ||
    value.assetRef !== "demo-bin-001" ||
    value.capturedAt !== null ||
    !isPositiveInteger(value.sequence) ||
    !isNonNegativeInteger(value.uptimeMs) ||
    typeof value.eventId !== "string"
  ) {
    return null;
  }

  const eventId = /^bin-([a-f0-9]{8})-([1-9]\d*)$/.exec(value.eventId);
  if (!eventId || eventId[2] !== String(value.sequence)) return null;

  const measurement = value.measurement;
  if (
    !isRecord(measurement) ||
    !hasExactKeys(measurement, MEASUREMENT_KEYS) ||
    measurement.sensorType !== "generic_ultrasonic_distance_proxy" ||
    measurement.requestedSamples !== 5 ||
    !isNonNegativeInteger(measurement.validSamples) ||
    measurement.validSamples > 5 ||
    (measurement.quality !== "valid" &&
      measurement.quality !== "insufficient_valid_samples")
  ) {
    return null;
  }

  const calibration = value.calibration;
  if (
    !isRecord(calibration) ||
    !hasExactKeys(calibration, CALIBRATION_KEYS) ||
    !isRange(calibration.emptyDistanceCm) ||
    !isRange(calibration.fullDistanceCm) ||
    calibration.fullDistanceCm >= calibration.emptyDistanceCm
  ) {
    return null;
  }

  const distanceCm = measurement.distanceCm;
  const fillPercent = measurement.fillPercent;
  if (measurement.quality === "valid") {
    if (
      measurement.validSamples < 3 ||
      !isRange(distanceCm) ||
      !isPercentage(fillPercent)
    ) {
      return null;
    }
    const expected =
      Math.round(
        Math.max(
          0,
          Math.min(
            100,
            ((calibration.emptyDistanceCm - distanceCm) /
              (calibration.emptyDistanceCm - calibration.fullDistanceCm)) *
              100,
          ),
        ) * 10,
      ) / 10;
    if (Math.abs(expected - fillPercent) > 0.11) return null;
  } else if (
    measurement.validSamples >= 3 ||
    distanceCm !== null ||
    fillPercent !== null
  ) {
    return null;
  }

  return {
    schemaVersion: "bin-telemetry-draft-v1",
    simulated: true,
    provenance: "wokwi_simulated",
    transport: "wokwi_serial",
    deviceId: "wokwi-bin-001",
    siteRef: "demo-site-001",
    assetRef: "demo-bin-001",
    eventId: value.eventId,
    sequence: value.sequence,
    capturedAt: null,
    uptimeMs: value.uptimeMs,
    measurement: {
      sensorType: "generic_ultrasonic_distance_proxy",
      distanceCm: distanceCm as number | null,
      fillPercent: fillPercent as number | null,
      validSamples: measurement.validSamples,
      requestedSamples: 5,
      quality: measurement.quality,
    },
    calibration: {
      emptyDistanceCm: calibration.emptyDistanceCm,
      fullDistanceCm: calibration.fullDistanceCm,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return (
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

function isRange(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 2 &&
    value <= 400
  );
}

function isPercentage(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  );
}

const TOP_LEVEL_KEYS = [
  "schemaVersion",
  "simulated",
  "provenance",
  "transport",
  "deviceId",
  "siteRef",
  "assetRef",
  "eventId",
  "sequence",
  "capturedAt",
  "uptimeMs",
  "measurement",
  "calibration",
];
const MEASUREMENT_KEYS = [
  "sensorType",
  "distanceCm",
  "fillPercent",
  "validSamples",
  "requestedSamples",
  "quality",
];
const CALIBRATION_KEYS = ["emptyDistanceCm", "fullDistanceCm"];
