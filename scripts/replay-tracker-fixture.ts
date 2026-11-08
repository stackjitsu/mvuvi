// Demo helper: posts the committed Wokwi tracker fixture to the ingestion
// endpoint as a paired device. Everything it sends is simulated.
//
//   TRACKER_CREDENTIAL=mvt_... npm run trips:replay -- --url http://localhost:3000
//
// Options:
//   --url <base>        App origin (default http://localhost:3000)
//   --fixture <path>    JSONL file (default: the tracker-demo-v2 fixture)
//   --device <id>       Rewrite deviceId to the paired device ID
//   --shift-to-now      Move all times so the first event is "now" and suffix
//                       event/incident IDs, so a fresh trip window accepts them
//                       and re-runs do not collide. Without it, the original
//                       2026-11-08 09:00Z times are sent unchanged.
//   --delay-ms <n>      Pause between events (default 0)
//
// The credential is read from TRACKER_CREDENTIAL (or --credential) and is
// never printed. Pair the device first in the BMU workspace (Trips tab).
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const DEFAULT_FIXTURE = resolve(
  import.meta.dirname,
  "../integrations/iot/wokwi-gps/fixtures/tracker-demo-v2-receiver-updates.jsonl",
);

export type FixtureEvent = Record<string, unknown> & {
  eventId: string;
  incidentId: string | null;
  capturedAt: string;
  deviceId: string;
  lastPosition: (Record<string, unknown> & { fixCapturedAt: string }) | null;
};

/** One device event per non-empty line; envelopes are unwrapped. */
export function readFixtureLines(text: string): FixtureEvent[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const value = JSON.parse(line) as Record<string, unknown>;
      return (
        value.type === "simulated_receiver_update" ? value.event : value
      ) as FixtureEvent;
    });
}

/** Demo-only transform; the result stays marked simulated. */
export function prepareEvents(
  events: FixtureEvent[],
  options: { deviceId?: string; shiftToMs?: number; suffix?: string },
): FixtureEvent[] {
  const first = events[0] ? Date.parse(events[0].capturedAt) : 0;
  const offset =
    options.shiftToMs === undefined ? 0 : options.shiftToMs - first;
  const shift = (iso: string) =>
    offset === 0
      ? iso
      : new Date(Date.parse(iso) + offset).toISOString().replace(".000Z", "Z");
  const tag = (id: string | null) =>
    id === null || !options.suffix ? id : `${id}-${options.suffix}`;
  return events.map((event) => ({
    ...event,
    deviceId: options.deviceId ?? event.deviceId,
    eventId: tag(event.eventId) as string,
    incidentId: tag(event.incidentId),
    capturedAt: shift(event.capturedAt),
    lastPosition: event.lastPosition
      ? {
          ...event.lastPosition,
          fixCapturedAt: shift(event.lastPosition.fixCapturedAt),
        }
      : null,
  }));
}

async function main() {
  const { values } = parseArgs({
    options: {
      url: { type: "string", default: "http://localhost:3000" },
      fixture: { type: "string", default: DEFAULT_FIXTURE },
      device: { type: "string" },
      credential: { type: "string" },
      "shift-to-now": { type: "boolean", default: false },
      "delay-ms": { type: "string", default: "0" },
    },
  });
  const credential = values.credential ?? process.env.TRACKER_CREDENTIAL;
  if (!credential) {
    console.error(
      "Set TRACKER_CREDENTIAL to the one-time device credential shown at pairing.",
    );
    process.exit(2);
  }
  const now = Date.now();
  const events = prepareEvents(
    readFixtureLines(await readFile(values.fixture, "utf8")),
    {
      deviceId: values.device,
      shiftToMs: values["shift-to-now"] ? now : undefined,
      suffix: values["shift-to-now"] ? `r${now.toString(36)}` : undefined,
    },
  );
  const delay = Math.max(0, Number(values["delay-ms"]) || 0);
  const endpoint = new URL("/api/v1/tracker/events", values.url).toString();
  console.log(`Replaying ${events.length} SIMULATED events to ${endpoint}`);
  let failures = 0;
  for (const event of events) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${credential}`,
      },
      body: JSON.stringify(event),
    });
    const body = (await response.json().catch(() => null)) as {
      tripId?: string | null;
      replay?: boolean;
      error?: { code: string; message: string };
    } | null;
    const outcome = body?.error
      ? `${body.error.code}: ${body.error.message}`
      : `${body?.replay ? "replay" : "stored"}, ${body?.tripId ? "attached to trip" : "unassigned"}`;
    console.log(
      `${response.status} ${event.kind} ${event.eventId} -> ${outcome}`,
    );
    if (response.status >= 400) failures += 1;
    if (delay) await new Promise((done) => setTimeout(done, delay));
  }
  process.exit(failures ? 1 : 0);
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
)
  await main();
