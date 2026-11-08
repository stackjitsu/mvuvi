import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  dedupDecision,
  isPositionFresh,
  parseTrackerEvent,
  positionAgeAtReceiptMs,
  readBearerCredential,
  trackerPayloadSha256,
} from "@/server/application/trips/tracker-event";

const root = resolve(import.meta.dirname, "../..");
const lines = readFileSync(
  resolve(
    root,
    "integrations/iot/wokwi-gps/fixtures/tracker-demo-v2-receiver-updates.jsonl",
  ),
  "utf8",
)
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => JSON.parse(line) as Record<string, unknown>);
const events = lines.map((line) => line.event as Record<string, unknown>);

function parsed(value: unknown) {
  const result = parseTrackerEvent(value);
  if (!result.ok) throw new Error(result.message);
  return result.event;
}

describe("tracker-demo-v2 parsing", () => {
  it("accepts every real firmware fixture event, envelope or bare", () => {
    expect(lines).toHaveLength(5);
    for (const [index, line] of lines.entries()) {
      const fromEnvelope = parsed(line);
      const bare = parsed(events[index]);
      expect(fromEnvelope).toEqual(bare);
      expect(fromEnvelope.deviceId).toBe("wokwi-gps-001");
      expect(fromEnvelope.simulated).toBe(true);
    }
    expect(lines.map((line) => parsed(line).kind)).toEqual([
      "position",
      "sos",
      "sos_cancelled",
      "sos",
      "sos",
    ]);
  });

  it("ignores envelope receipt fields and hashes only the device event", () => {
    const first = parsed(lines[0]);
    expect(first.raw).toBe(events[0]);
    expect(trackerPayloadSha256(first.raw)).toBe(
      trackerPayloadSha256(parsed(events[0]).raw),
    );
    expect(first.raw).not.toHaveProperty("receivedAt");
  });

  it("stores lastPosition: null as no position and never fabricates one", () => {
    const noFix = parsed(lines[3]);
    expect(noFix.kind).toBe("sos");
    expect(noFix.lastPosition).toBeNull();
    expect(noFix.currentFix).toBe(false);
    expect(positionAgeAtReceiptMs(noFix.lastPosition, new Date())).toBeNull();
  });

  it("rejects wrong schema, kind, coordinates, times and incident ids", () => {
    const base = events[0];
    const invalid = [
      { ...base, schemaVersion: "tracker-demo-v1" },
      { ...base, kind: "heartbeat" },
      { ...base, capturedAt: "8 Nov 2026" },
      { ...base, capturedAt: "2026-13-40T99:00:00Z" },
      { ...base, deviceId: "" },
      { ...base, eventId: 12 },
      { ...base, simulated: "yes" },
      {
        ...base,
        lastPosition: { ...(base.lastPosition as object), latitude: 91 },
      },
      {
        ...base,
        lastPosition: { ...(base.lastPosition as object), longitude: -181 },
      },
      {
        ...base,
        lastPosition: { ...(base.lastPosition as object), fixCapturedAt: null },
      },
      { ...events[1], incidentId: null },
      Object.fromEntries(
        Object.entries(base).filter(([key]) => key !== "lastPosition"),
      ),
      null,
      [],
      { type: "simulated_receiver_update", event: "not an object" },
    ];
    for (const value of invalid) {
      const result = parseTrackerEvent(value);
      expect(result.ok, JSON.stringify(value)).toBe(false);
    }
  });
});

describe("position freshness at receipt", () => {
  it("computes age from lastPosition.fixCapturedAt, not from receipt", () => {
    const sos = parsed(lines[1]);
    // The firmware receiver reported 16011 ms for this delayed SOS.
    const age = positionAgeAtReceiptMs(
      sos.lastPosition,
      new Date("2026-11-08T09:00:38.011Z"),
    );
    expect(age).toBe(16_011);
    expect(isPositionFresh(sos.currentFix, age)).toBe(false);
  });

  it("treats only a current fix within ten seconds as fresh", () => {
    expect(isPositionFresh(true, 1_001)).toBe(true);
    expect(isPositionFresh(true, 10_000)).toBe(true);
    expect(isPositionFresh(true, 10_001)).toBe(false);
    expect(isPositionFresh(false, 5)).toBe(false);
    expect(isPositionFresh(true, null)).toBe(false);
  });

  it("clamps future-dated fixes to zero age", () => {
    expect(
      positionAgeAtReceiptMs(
        {
          latitude: 0,
          longitude: 0,
          fixCapturedAt: "2026-11-08T10:00:00Z",
        },
        new Date("2026-11-08T09:00:00Z"),
      ),
    ).toBe(0);
  });
});

describe("dedup and credentials", () => {
  it("replays identical payloads and conflicts on a changed one", () => {
    const hash = trackerPayloadSha256(events[0]);
    expect(dedupDecision(null, hash)).toBe("new");
    expect(dedupDecision({ payloadSha256: hash }, hash)).toBe("replay");
    const changed = trackerPayloadSha256({ ...events[0], uptimeMs: 1 });
    expect(dedupDecision({ payloadSha256: hash }, changed)).toBe("conflict");
  });

  it("reads only a bearer credential", () => {
    const headers = (value: string) => new Headers({ Authorization: value });
    expect(readBearerCredential(headers("Bearer mvt_abc"))).toBe("mvt_abc");
    expect(readBearerCredential(headers("bearer   mvt_abc "))).toBe("mvt_abc");
    expect(readBearerCredential(headers("Basic abc"))).toBeNull();
    expect(readBearerCredential(headers("Bearer "))).toBeNull();
    expect(readBearerCredential(new Headers())).toBeNull();
  });
});
