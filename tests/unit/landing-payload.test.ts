import { describe, expect, it } from "vitest";
import {
  landingPayloadSnapshot,
  parseLandingPayload,
} from "../../src/server/application/ops/landing-payload";
import { snapshotLanding } from "../../src/server/application/ops/landing-review";

describe("landing correction provenance", () => {
  const correction = {
    participantId: "participant-1",
    occurredAt: "2026-11-06T12:00:00.000Z",
    reportedLate: false,
    batches: [
      {
        speciesName: "Local fish",
        grossKg: 25,
        tareKg: 2,
        netKg: 23,
        measurementSource: "manual",
      },
    ],
  };

  it("defaults older correction snapshots to manual provenance", () => {
    const payload = parseLandingPayload({
      ...correction,
      batches: [
        { speciesName: "Local fish", grossKg: 25, tareKg: 2, netKg: 23 },
      ],
    });

    expect(payload?.batches[0].measurementSource).toBe("manual");
  });

  it("does not allow a correction to relabel entered values as a simulator event", () => {
    expect(
      parseLandingPayload({
        ...correction,
        batches: [{ ...correction.batches[0], measurementSource: "simulated" }],
      }),
    ).toBeNull();
  });

  it("keeps the corrected source in the submitted audit snapshot", () => {
    const payload = parseLandingPayload(correction);
    expect(payload).not.toBeNull();
    expect(landingPayloadSnapshot(payload!).batches[0]).toMatchObject({
      speciesName: "Local fish",
      netKg: 23,
      measurementSource: "manual",
    });
  });

  it("retains a prior synthetic event identity in the checked snapshot", () => {
    const landing = {
      participantId: "participant-1",
      occurredAt: new Date("2026-11-06T12:00:00.000Z"),
      reportedLate: false,
      vesselType: null,
      vesselLengthM: null,
      registrationRef: null,
      crewSize: null,
      gearType: null,
      gearCount: null,
      fishingGround: null,
      vesselOwnershipReference: null,
      durationHours: null,
      batches: [
        {
          speciesName: "Synthetic sample",
          grossKg: 26,
          tareKg: 2,
          netKg: 24,
          measurementSource: "simulated",
          eventId: "sim-event-123",
          eventPayloadHash: "sample-payload-hash",
        },
      ],
    } satisfies Parameters<typeof snapshotLanding>[0];

    const snapshot = snapshotLanding(landing) as unknown as {
      batches: Array<Record<string, unknown>>;
    };
    expect(snapshot.batches[0]).toMatchObject({
      measurementSource: "simulated",
      eventId: "sim-event-123",
      eventPayloadHash: "sample-payload-hash",
    });
  });
});
