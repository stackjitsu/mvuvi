import { ingestTrackerEvent } from "@/server/application/trips/ingest";

export const runtime = "nodejs";

// Device endpoint: one tracker-demo-v2 event (or a simulated_receiver_update
// envelope) per request, authenticated by the per-device bearer credential.
export async function POST(request: Request) {
  return ingestTrackerEvent(request);
}
