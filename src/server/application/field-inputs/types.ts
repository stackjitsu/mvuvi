import type { PhotoInput, ReportLocationSource } from "../reports/types";

export const FIELD_OBSERVATION_KINDS = [
  "pollution",
  "species_sighting",
  "hazard",
  "other",
] as const;

export type FieldObservationKind = (typeof FIELD_OBSERVATION_KINDS)[number];
export type ObservedSeverity = "low" | "medium" | "high";

export type NormalizedObservationInput = {
  kind: FieldObservationKind;
  observedAt: Date;
  latitude: number;
  longitude: number;
  locationSource: ReportLocationSource;
  locationAccuracyMeters: number | null;
  description: string | null;
  speciesName: string | null;
  severity: ObservedSeverity | null;
};

export type NewObservationRecord = NormalizedObservationInput & {
  reporterId: string;
  idempotencyKey: string;
  requestHash: string;
  photoStorageKey: string | null;
  photoMediaType: PhotoInput["mediaType"] | null;
  photoSha256: string | null;
};

export type FieldObservationRecord = NewObservationRecord & {
  id: string;
  submittedAt: Date;
};

export type FieldObservationRepresentation = {
  id: string;
  kind: FieldObservationKind;
  observedAt: string;
  submittedAt: string;
  description: string | null;
  speciesName: string | null;
  severity: ObservedSeverity | null;
  location: {
    latitude: number;
    longitude: number;
    confirmed: true;
    source: ReportLocationSource;
    accuracyMeters: number | null;
  };
  photo: { href: string } | null;
  submission: { status: "submitted" };
};

export type NormalizedCatchInput = {
  occurredAt: Date;
  speciesName: string;
  quantity: number;
  unit: string;
  totalValueCents: number | null;
  currency: string;
  fishingArea: string | null;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  locationSource: ReportLocationSource | null;
  locationAccuracyMeters: number | null;
};

export type NewCatchRecord = NormalizedCatchInput & {
  reporterId: string;
  idempotencyKey: string;
  requestHash: string;
};

export type CatchRecordRecord = NewCatchRecord & {
  id: string;
  submittedAt: Date;
};

export type CatchRecordRepresentation = {
  id: string;
  occurredAt: string;
  submittedAt: string;
  speciesName: string;
  quantity: number;
  unit: string;
  totalValueCents: number | null;
  currency: string;
  fishingArea: string | null;
  notes: string | null;
  location: {
    latitude: number;
    longitude: number;
    confirmed: true;
    source: ReportLocationSource;
    accuracyMeters: number | null;
  } | null;
  submission: { status: "submitted" };
};

export type FieldCursor = {
  submittedAt: Date;
  id: string;
};

export type CatchCursor = {
  occurredAt: Date;
  id: string;
};

export function toFieldObservationRepresentation(
  record: FieldObservationRecord,
): FieldObservationRepresentation {
  return {
    id: record.id,
    kind: record.kind,
    observedAt: record.observedAt.toISOString(),
    submittedAt: record.submittedAt.toISOString(),
    description: record.description,
    speciesName: record.speciesName,
    severity: record.severity,
    location: {
      latitude: record.latitude,
      longitude: record.longitude,
      confirmed: true,
      source: record.locationSource,
      accuracyMeters: record.locationAccuracyMeters,
    },
    photo: record.photoStorageKey
      ? { href: `/api/v1/observations/${record.id}/photo` }
      : null,
    submission: { status: "submitted" },
  };
}

export function toCatchRepresentation(
  record: CatchRecordRecord,
): CatchRecordRepresentation {
  return {
    id: record.id,
    occurredAt: record.occurredAt.toISOString(),
    submittedAt: record.submittedAt.toISOString(),
    speciesName: record.speciesName,
    quantity: record.quantity,
    unit: record.unit,
    totalValueCents: record.totalValueCents,
    currency: record.currency,
    fishingArea: record.fishingArea,
    notes: record.notes,
    location:
      record.latitude === null || record.longitude === null
        ? null
        : {
            latitude: record.latitude,
            longitude: record.longitude,
            confirmed: true,
            source: record.locationSource ?? "manual_entry",
            accuracyMeters: record.locationAccuracyMeters,
          },
    submission: { status: "submitted" },
  };
}
