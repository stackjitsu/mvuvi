import { describe, expect, it } from "vitest";
import { command } from "../../src/server/application/reviews/validation";
import {
  catchRequestHash,
  observationRequestHash,
  parseCatchJson,
  parseObservationJson,
} from "../../src/server/application/field-inputs/validation";

const location = {
  latitude: -4.0435,
  longitude: 39.6682,
  confirmed: true,
  source: "manual_entry",
  accuracyMeters: null,
};

function expectFieldError(action: () => unknown, field: string) {
  let error: unknown;
  try {
    action();
  } catch (caught) {
    error = caught;
  }
  expect(error).toMatchObject({
    fieldErrors: { [field]: expect.arrayContaining([expect.any(String)]) },
  });
}

describe("field observation validation", () => {
  it("accepts a confirmed pollution observation without a photo", () => {
    const parsed = parseObservationJson({
      kind: "pollution",
      observedAt: "2026-10-27T09:15:00+03:00",
      location,
      description: "Oil sheen near the jetty",
      severity: "high",
    });

    expect(parsed.kind).toBe("pollution");
    expect(parsed.severity).toBe("high");
    expect(parsed.observedAt.toISOString()).toBe("2026-10-27T06:15:00.000Z");
  });

  it("requires a species name for a species sighting", () => {
    expectFieldError(
      () =>
        parseObservationJson({
          kind: "species_sighting",
          observedAt: "2026-10-27T09:15:00+03:00",
          location,
        }),
      "speciesName",
    );
  });

  it("rejects severity on a species sighting", () => {
    expectFieldError(
      () =>
        parseObservationJson({
          kind: "species_sighting",
          observedAt: "2026-10-27T09:15:00+03:00",
          location,
          speciesName: "Siganus sutor",
          severity: "low",
        }),
      "severity",
    );
  });

  it("rejects an unsupported observation kind", () => {
    expectFieldError(
      () =>
        parseObservationJson({
          kind: "unknown",
          observedAt: "2026-10-27T09:15:00+03:00",
          location,
        }),
      "kind",
    );
  });

  it("rejects unconfirmed coordinates", () => {
    expectFieldError(
      () =>
        parseObservationJson({
          kind: "hazard",
          observedAt: "2026-10-27T09:15:00+03:00",
          location: { ...location, confirmed: false },
        }),
      "location.confirmed",
    );
  });

  it("changes the observation hash when content changes", () => {
    const base = parseObservationJson({
      kind: "other",
      observedAt: "2026-10-27T09:15:00+03:00",
      location,
      description: "First",
    });
    const changed = parseObservationJson({
      kind: "other",
      observedAt: "2026-10-27T09:15:00+03:00",
      location,
      description: "Second",
    });

    expect(observationRequestHash(base, null)).not.toBe(
      observationRequestHash(changed, null),
    );
  });
});

describe("voluntary catch validation", () => {
  it("accepts catch details with an optional value and location", () => {
    const parsed = parseCatchJson({
      occurredAt: "2026-10-27T06:00:00+03:00",
      speciesName: "Tuna",
      quantity: 12.5,
      unit: "kg",
      totalValueCents: 450000,
      currency: "kes",
      fishingArea: "Nyali",
      notes: "Morning trip",
      location,
    });

    expect(parsed.speciesName).toBe("Tuna");
    expect(parsed.quantity).toBe(12.5);
    expect(parsed.currency).toBe("KES");
    expect(parsed.totalValueCents).toBe(450000);
    expect(parsed.latitude).toBe(-4.0435);
  });

  it("accepts a catch without a location", () => {
    const parsed = parseCatchJson({
      occurredAt: "2026-10-27T06:00:00+03:00",
      speciesName: "Octopus",
      quantity: 3,
      unit: "piece",
    });

    expect(parsed.locationSource).toBeNull();
    expect(parsed.latitude).toBeNull();
  });

  it("rejects non-positive quantities", () => {
    expectFieldError(
      () =>
        parseCatchJson({
          occurredAt: "2026-10-27T06:00:00+03:00",
          speciesName: "Tuna",
          quantity: 0,
          unit: "kg",
        }),
      "quantity",
    );
  });

  it("rejects more than three decimal places", () => {
    expectFieldError(
      () =>
        parseCatchJson({
          occurredAt: "2026-10-27T06:00:00+03:00",
          speciesName: "Tuna",
          quantity: 1.2345,
          unit: "kg",
        }),
      "quantity",
    );
  });

  it("changes the catch hash when the value changes", () => {
    const base = parseCatchJson({
      occurredAt: "2026-10-27T06:00:00+03:00",
      speciesName: "Tuna",
      quantity: 2,
      unit: "kg",
      totalValueCents: 100,
    });
    const changed = parseCatchJson({
      occurredAt: "2026-10-27T06:00:00+03:00",
      speciesName: "Tuna",
      quantity: 2,
      unit: "kg",
      totalValueCents: 200,
    });

    expect(catchRequestHash(base)).not.toBe(catchRequestHash(changed));
  });
});

describe("reviewer decision validation", () => {
  it("normalizes a verified decision", () => {
    const parsed = command({
      expectedRevision: 0,
      humanClassification: "  waste  ",
      decision: {
        outcome: "verified",
        reason: "  Photo matches the submitted location.  ",
      },
    });

    expect(parsed).toEqual({
      expectedRevision: 0,
      humanClassification: "waste",
      decision: {
        outcome: "verified",
        reason: "Photo matches the submitted location.",
      },
    });
  });

  it("requires a rationale", () => {
    expect(() =>
      command({
        expectedRevision: 0,
        decision: { outcome: "rejected", reason: " " },
      }),
    ).toThrow();
  });

  it("rejects unsupported decisions", () => {
    expect(() =>
      command({
        expectedRevision: 0,
        decision: { outcome: "approved", reason: "Good evidence" },
      }),
    ).toThrow();
  });
});
