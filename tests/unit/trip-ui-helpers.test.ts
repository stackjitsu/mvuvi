import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { localeMessages } from "@/features/locale/messages";
import { reviewEnglish } from "@/features/reviews/review-messages";
import {
  positionAgeMs,
  relativeAge,
  tripMatchesFilter,
} from "@/features/trips/trip-format";
import { tripEnglish, tripSwahili } from "@/features/trips/trip-messages";
import {
  prepareEvents,
  readFixtureLines,
} from "../../scripts/replay-tracker-fixture";

const root = resolve(import.meta.dirname, "../..");

describe("trip list helpers", () => {
  it("groups statuses into the BMU filters", () => {
    expect(tripMatchesFilter("dispatched", "at_sea")).toBe(true);
    expect(tripMatchesFilter("overdue", "at_sea")).toBe(false);
    expect(tripMatchesFilter("overdue", "overdue")).toBe(true);
    expect(tripMatchesFilter("returned", "returned")).toBe(true);
    expect(tripMatchesFilter("closed_without_landing", "returned")).toBe(true);
    expect(tripMatchesFilter("dispatched", "all")).toBe(true);
  });

  it("measures position age from the fix time", () => {
    const now = Date.parse("2026-11-08T09:10:00Z");
    expect(positionAgeMs("2026-11-08T09:00:00Z", now)).toBe(600_000);
    expect(positionAgeMs(null, now)).toBeNull();
    expect(relativeAge(600_000, "en-KE")).toBe("10 minutes ago");
  });
});

describe("trip messages", () => {
  it("adds only new keys, so no existing translation is overridden", () => {
    const messagesSource = readFileSync(
      resolve(root, "src/features/locale/messages.ts"),
      "utf8",
    );
    const ownEnglish = messagesSource.slice(
      messagesSource.indexOf("const englishMessages"),
      messagesSource.indexOf("const swahiliMessages"),
    );
    for (const key of Object.keys(tripEnglish)) {
      expect(Object.hasOwn(reviewEnglish, key), key).toBe(false);
      expect(ownEnglish.includes(`\n  ${JSON.stringify(key)}:`), key).toBe(
        false,
      );
      expect(ownEnglish.includes(`\n  ${key}:`), key).toBe(false);
    }
  });

  it("registers every trip string in English and Kiswahili with the same placeholders", () => {
    const placeholders = (text: string) =>
      [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const [key, english] of Object.entries(tripEnglish)) {
      const swahili = tripSwahili[key as keyof typeof tripEnglish];
      expect(swahili.trim().length, key).toBeGreaterThan(0);
      expect(placeholders(swahili), key).toEqual(placeholders(english));
      expect(localeMessages.en[key as keyof typeof tripEnglish]).toBe(english);
      expect(localeMessages.sw[key as keyof typeof tripEnglish]).toBe(swahili);
    }
  });

  it("never claims live tracking, rescue dispatch or enforcement", () => {
    const english = Object.values(tripEnglish).join("\n").toLowerCase();
    expect(english).not.toMatch(/rescue (is|has been) (dispatched|on)/);
    expect(english).not.toMatch(/help is (coming|on the way)/);
    expect(english).not.toMatch(/\b(enforce|enforcement|illegal|violation)\b/);
    expect(english).not.toMatch(/(?<!not )live tracking/);
  });
});

describe("fixture replay script", () => {
  const fixture = readFileSync(
    resolve(
      root,
      "integrations/iot/wokwi-gps/fixtures/tracker-demo-v2-receiver-updates.jsonl",
    ),
    "utf8",
  );

  it("unwraps receiver envelopes and leaves the fixture unchanged by default", () => {
    const events = readFixtureLines(fixture);
    expect(events).toHaveLength(5);
    expect(prepareEvents(events, {})).toEqual(events);
  });

  it("can shift a demo copy to now with unique ids, keeping it simulated and null positions null", () => {
    const events = readFixtureLines(fixture);
    const shifted = prepareEvents(events, {
      deviceId: "wokwi-gps-002",
      shiftToMs: Date.parse("2026-12-01T10:00:00Z"),
      suffix: "r1",
    });
    expect(shifted[0]).toMatchObject({
      deviceId: "wokwi-gps-002",
      eventId: "gps-00000065-1-r1",
      capturedAt: "2026-12-01T10:00:00Z",
      simulated: true,
    });
    expect(shifted[0].lastPosition?.fixCapturedAt).toBe("2026-12-01T09:59:59Z");
    expect(shifted[1].incidentId).toBe("sos-00000065-23000-r1");
    expect(shifted[3].lastPosition).toBeNull();
  });
});
