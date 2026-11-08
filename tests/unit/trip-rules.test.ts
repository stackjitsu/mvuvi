import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { formatRecordNumber } from "@/lib/record-number";
import { parseTrackerEvent } from "@/server/application/trips/tracker-event";
import {
  applySosEvent,
  checkDispatchTimes,
  cpueBySpecies,
  deriveTripStatus,
  hoursAtSea,
  isWithinTripWindow,
  matchesStatusFilter,
  parseCloseInput,
  parseDispatchInput,
  parsePairInput,
  parseStatusFilter,
  parseVesselInput,
  requestHash,
  selectTripForEvent,
} from "@/server/application/trips/trip-rules";

const now = new Date("2026-11-08T12:00:00Z");
const fixture = readFileSync(
  resolve(
    import.meta.dirname,
    "../../integrations/iot/wokwi-gps/fixtures/tracker-demo-v2-receiver-updates.jsonl",
  ),
  "utf8",
)
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => {
    const result = parseTrackerEvent(JSON.parse(line));
    if (!result.ok) throw new Error(result.message);
    return result.event;
  });

describe("trip status", () => {
  it("derives overdue on read for open trips past expected return", () => {
    const trip = {
      status: "dispatched",
      expectedReturnAt: "2026-11-08T11:59:59Z",
    };
    expect(deriveTripStatus(trip, now)).toBe("overdue");
    expect(
      deriveTripStatus(
        { ...trip, expectedReturnAt: "2026-11-08T12:00:00Z" },
        now,
      ),
    ).toBe("dispatched");
    expect(deriveTripStatus({ ...trip, status: "returned" }, now)).toBe(
      "returned",
    );
    expect(
      deriveTripStatus({ ...trip, status: "closed_without_landing" }, now),
    ).toBe("closed_without_landing");
  });

  it("filters by derived status", () => {
    expect(matchesStatusFilter("overdue", "open")).toBe(true);
    expect(matchesStatusFilter("dispatched", "open")).toBe(true);
    expect(matchesStatusFilter("returned", "open")).toBe(false);
    expect(matchesStatusFilter("overdue", "dispatched")).toBe(false);
    expect(parseStatusFilter("overdue")).toBe("overdue");
    expect(parseStatusFilter("bogus")).toBe("all");
    expect(parseStatusFilter(null)).toBe("all");
  });

  it("formats trip numbers like landing numbers", () => {
    expect(formatRecordNumber("trip", 7, "2026-11-08T08:00:00Z")).toBe(
      "TRP-2026-00007",
    );
  });
});

describe("trip-window attachment", () => {
  const openTrip = {
    id: "trip-1",
    status: "dispatched",
    dispatchedAt: new Date("2026-11-08T09:00:00Z"),
    returnedAt: null,
  };

  it("attaches events captured within [dispatchedAt, now]", () => {
    expect(selectTripForEvent(openTrip, "2026-11-08T09:00:00Z", now)).toBe(
      "trip-1",
    );
    expect(selectTripForEvent(openTrip, "2026-11-08T09:00:15Z", now)).toBe(
      "trip-1",
    );
    expect(selectTripForEvent(openTrip, "2026-11-08T12:00:00Z", now)).toBe(
      "trip-1",
    );
  });

  it("leaves events outside the window unassigned", () => {
    expect(
      selectTripForEvent(openTrip, "2026-11-08T08:59:59Z", now),
    ).toBeNull();
    expect(
      selectTripForEvent(openTrip, "2026-11-08T12:00:01Z", now),
    ).toBeNull();
    expect(selectTripForEvent(null, "2026-11-08T10:00:00Z", now)).toBeNull();
    expect(
      selectTripForEvent(
        { ...openTrip, status: "returned" },
        "2026-11-08T10:00:00Z",
        now,
      ),
    ).toBeNull();
  });

  it("uses returnedAt as the end of a returned trip window", () => {
    const trip = {
      dispatchedAt: "2026-11-08T09:00:00Z",
      returnedAt: "2026-11-08T10:00:00Z",
    };
    expect(isWithinTripWindow("2026-11-08T10:00:00Z", trip, now)).toBe(true);
    expect(isWithinTripWindow("2026-11-08T10:00:01Z", trip, now)).toBe(false);
  });
});

describe("hours at sea and CPUE", () => {
  const returned = {
    status: "returned",
    dispatchedAt: "2026-11-08T04:00:00Z",
    returnedAt: "2026-11-08T08:00:00Z",
  };

  it("computes hours at sea for returned trips only", () => {
    expect(hoursAtSea(returned)).toBe(4);
    expect(hoursAtSea({ ...returned, status: "dispatched" })).toBeNull();
    expect(
      hoursAtSea({ ...returned, status: "closed_without_landing" }),
    ).toBeNull();
    expect(hoursAtSea({ ...returned, returnedAt: null })).toBeNull();
    expect(
      hoursAtSea({ ...returned, returnedAt: returned.dispatchedAt }),
    ).toBeNull();
  });

  it("sums net kg per species and divides by hours at sea", () => {
    expect(
      cpueBySpecies(
        [
          { speciesName: "Rabbitfish", netKg: 10 },
          { speciesName: "Octopus", netKg: "3.5" },
          { speciesName: "Rabbitfish", netKg: 2 },
        ],
        4,
      ),
    ).toEqual([
      { speciesName: "Octopus", netKg: 3.5, kgPerHour: 0.875 },
      { speciesName: "Rabbitfish", netKg: 12, kgPerHour: 3 },
    ]);
  });

  it("never computes CPUE without a landing or hours", () => {
    expect(cpueBySpecies(null, 4)).toBeNull();
    expect(cpueBySpecies([{ speciesName: "A", netKg: 1 }], null)).toBeNull();
    expect(cpueBySpecies([{ speciesName: "A", netKg: 1 }], 0)).toBeNull();
  });
});

describe("SOS incident updates", () => {
  const received = new Date("2026-11-08T09:00:39Z");

  it("opens on sos, keeps the last position and its age, and never acknowledges on receipt", () => {
    const opened = applySosEvent(null, fixture[1], received);
    expect(opened).toMatchObject({
      state: "open",
      lastLatitude: -4.05992,
      lastLongitude: 39.71006,
      acknowledgedAt: null,
      cancelledAt: null,
    });
    expect(opened?.openedAt.toISOString()).toBe("2026-11-08T09:00:23.000Z");
    expect(opened?.lastPositionAgeMs).toBe(17_000);
  });

  it("cancellation keeps the incident in history as cancelled", () => {
    const opened = applySosEvent(null, fixture[1], received);
    const cancelled = applySosEvent(opened, fixture[2], received);
    expect(cancelled?.state).toBe("cancelled");
    expect(cancelled?.cancelledAt?.toISOString()).toBe(
      "2026-11-08T09:00:44.000Z",
    );
    // A delayed sos after cancellation does not reopen it.
    expect(applySosEvent(cancelled, fixture[1], received)?.state).toBe(
      "cancelled",
    );
  });

  it("an SOS without a fix keeps no fabricated position", () => {
    const first = applySosEvent(null, fixture[3], received);
    const second = applySosEvent(first, fixture[4], received);
    expect(second).toMatchObject({
      state: "open",
      lastLatitude: null,
      lastLongitude: null,
      lastFixCapturedAt: null,
    });
  });

  it("an older delayed event does not overwrite a newer position", () => {
    const newer = applySosEvent(
      null,
      {
        kind: "sos",
        capturedAt: "2026-11-08T09:10:00Z",
        lastPosition: {
          latitude: -4.1,
          longitude: 39.8,
          fixCapturedAt: "2026-11-08T09:09:59Z",
        },
      },
      received,
    );
    const afterDelayed = applySosEvent(newer, fixture[1], received);
    expect(afterDelayed?.lastLatitude).toBe(-4.1);
    expect(afterDelayed?.openedAt.toISOString()).toBe(
      "2026-11-08T09:00:23.000Z",
    );
  });

  it("preserves a human acknowledgement across later SOS updates", () => {
    const opened = applySosEvent(null, fixture[3], received);
    const acknowledged = {
      ...opened!,
      state: "acknowledged" as const,
      acknowledgedAt: received,
    };
    expect(applySosEvent(acknowledged, fixture[4], received)?.state).toBe(
      "acknowledged",
    );
  });

  it("position events do not touch incidents", () => {
    expect(applySosEvent(null, fixture[0], received)).toBeNull();
  });
});

describe("request validation", () => {
  it("validates vessel registration", () => {
    expect(
      parseVesselInput({ label: " DHOW-001 ", registrationRef: "MSA-1" }),
    ).toEqual({
      label: "DHOW-001",
      registrationRef: "MSA-1",
      vesselType: null,
      ownerParticipantId: null,
    });
    expect(parseVesselInput({ label: "", registrationRef: "x" })).toBeNull();
    expect(
      parseVesselInput({ label: "a", registrationRef: "b", vesselType: 3 }),
    ).toBeNull();
  });

  it("validates tracker pairing", () => {
    expect(
      parsePairInput({ action: "pair", deviceId: "wokwi-gps-001" }),
    ).toEqual({
      action: "pair",
      deviceId: "wokwi-gps-001",
      source: "wokwi_simulated",
    });
    expect(
      parsePairInput({ action: "pair", deviceId: "x", source: "device" }),
    ).toMatchObject({ source: "device" });
    expect(parsePairInput({ action: "unpair" })).toEqual({ action: "unpair" });
    expect(parsePairInput({ action: "pair", deviceId: "bad id" })).toBeNull();
    expect(
      parsePairInput({ action: "pair", deviceId: "x", source: "gps" }),
    ).toBeNull();
    expect(parsePairInput({ action: "rename" })).toBeNull();
  });

  it("validates dispatch bodies and times", () => {
    const body = {
      vesselId: "vessel-1",
      expectedReturnAt: "2026-11-08T18:00:00Z",
      crewSize: 3,
      gearType: "Handline",
    };
    expect(parseDispatchInput(body)).toEqual({
      vesselId: "vessel-1",
      dispatchedAt: null,
      expectedReturnAt: "2026-11-08T18:00:00Z",
      crewSize: 3,
      gearType: "Handline",
      gearCount: null,
    });
    expect(parseDispatchInput({ ...body, crewSize: 2.5 })).toBeNull();
    expect(
      parseDispatchInput({ ...body, expectedReturnAt: "soon" }),
    ).toBeNull();
    expect(parseDispatchInput({ ...body, dispatchedAt: "today" })).toBeNull();

    const at = new Date("2026-11-08T12:00:00Z");
    expect(checkDispatchTimes(at, new Date("2026-11-08T18:00:00Z"), now)).toBe(
      null,
    );
    expect(checkDispatchTimes(at, at, now)).toBe("EXPECTED_RETURN_INVALID");
    expect(checkDispatchTimes(at, new Date("2026-11-30T12:00:00Z"), now)).toBe(
      "EXPECTED_RETURN_INVALID",
    );
    expect(
      checkDispatchTimes(
        new Date("2026-11-08T13:00:00Z"),
        new Date("2026-11-08T18:00:00Z"),
        now,
      ),
    ).toBe("DISPATCH_TIME_INVALID");
  });

  it("requires a close reason", () => {
    expect(parseCloseInput({ reason: "  Engine failure, towed  " })).toEqual({
      reason: "Engine failure, towed",
    });
    expect(parseCloseInput({ reason: "no" })).toBeNull();
    expect(parseCloseInput({})).toBeNull();
  });

  it("hashes requests with their target so keys cannot be reused across trips", () => {
    expect(requestHash("trip.close:s:t1", { reason: "x" })).toBe(
      requestHash("trip.close:s:t1", { reason: "x" }),
    );
    expect(requestHash("trip.close:s:t1", { reason: "x" })).not.toBe(
      requestHash("trip.close:s:t2", { reason: "x" }),
    );
  });
});
