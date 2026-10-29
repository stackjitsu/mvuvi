// Installed ONLY into prepareIsolatedApp's disposable copy by reviewer-server.mjs.
// Nothing here is copied into the product tree or wired to real accounts/data.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const data = `
import type { ReviewCommand, ReviewEvent, ReviewSummary, ReviewerReport } from '@/server/application/reviews/types';

const id = '11111111-1111-4111-8111-111111111111';
const stamp = '2026-10-20T08:30:00.000Z';
const actor = { userId: 'synthetic-reviewer' };
const firstEvent: ReviewEvent = {
  id: '22222222-2222-4222-8222-222222222222', reportId: id, revision: 1,
  schemaVersion: 1, actor, recordedAt: stamp,
  humanClassification: { text: 'Mixed shoreline debris', source: 'human' }, decision: null,
};
const events: ReviewEvent[] = [firstEvent];
let review: ReviewSummary = {
  revision: 1, state: 'not_reviewed',
  humanClassification: { ...firstEvent.humanClassification!, eventId: firstEvent.id, revision: 1, actor, recordedAt: stamp },
  decision: null, classificationChangedAfterDecision: false,
};
const report = (): ReviewerReport => ({
  id, observedAt: stamp, submittedAt: stamp,
  description: 'Synthetic waste beside the landing site. No real report or person is represented.',
  location: { latitude: -6.81, longitude: 39.28, confirmed: true, source: 'manual_entry', accuracyMeters: null },
  photo: { href: '/api/v1/reviewer/reports/' + id + '/photo' }, correctionOf: null,
  submission: { status: 'submitted' },
  classification: {
    status: 'failed', attempts: 1, suggestion: null,
    lastError: { code: 'CLASSIFICATION_TIMEOUT', message: 'The synthetic classification request timed out.', retryable: true },
    retryAvailable: true,
  }, review,
});
const noStore = { 'Cache-Control': 'private, no-store', 'X-Mvuvi-Demo': 'synthetic-only' };
export const exists = (reportId: string) => reportId === id;
export const output = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });
export const missing = () => output({ error: { code: 'REPORT_NOT_FOUND', message: 'Synthetic report not found.' } }, 404);
export const getReport = () => report();
export const getReview = () => review;
export const getEvents = () => ({ items: events, nextCursor: null });
export const getAttempts = () => ({ items: [{
  attemptNumber: 1, startedAt: stamp, finishedAt: stamp, outcome: null,
  error: report().classification.lastError, durationMs: 300,
  contractVersion: 'synthetic-demo-v1', model: null, suggestion: null,
}], nextCursor: null });
export function getQueue(request: Request) {
  const state = new URL(request.url).searchParams.get('state') ?? 'not_reviewed';
  if (!['not_reviewed', 'verified', 'rejected', 'all'].includes(state))
    return output({ error: { code: 'VALIDATION_FAILED', message: 'Invalid demo filter.' } }, 422);
  return output({ items: state === 'all' || state === review.state ? [report()] : [], nextCursor: null });
}
export async function append(request: Request) {
  // Demo-only in-process state: no persistence or real auth. Same-origin and idempotency
  // preconditions still prevent accidental cross-site writes to this preview process.
  // Next may normalize Request.url to its internal hostname; use the isolated
  // launcher's fixed, loopback BETTER_AUTH_URL instead of forwarded headers.
  if (request.headers.get('origin') !== process.env.BETTER_AUTH_URL)
    return output({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Same-origin demo requests only.' } }, 403);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(request.headers.get('idempotency-key') ?? ''))
    return output({ error: { code: 'VALIDATION_FAILED', message: 'Missing demo idempotency key.' } }, 422);
  let command: ReviewCommand;
  try { command = await request.json(); } catch { return output({ error: { code: 'VALIDATION_FAILED', message: 'Invalid JSON.' } }, 422); }
  if (command.expectedRevision !== review.revision)
    return output({ error: { code: 'REVIEW_REVISION_CONFLICT', message: 'Demo review changed; reload.' } }, 409);
  const label = typeof command.humanClassification === 'string' ? command.humanClassification.trim() : '';
  const reason = typeof command.decision?.reason === 'string' ? command.decision.reason.trim() : '';
  if ((!label && !command.decision) || [...label].length > 200 ||
      (command.decision && (!['verified', 'rejected'].includes(command.decision.outcome) || !reason || [...reason].length > 2000)))
    return output({ error: { code: 'VALIDATION_FAILED', message: 'Invalid demo review.' } }, 422);
  const revision = review.revision + 1;
  const event: ReviewEvent = {
    id: crypto.randomUUID(), reportId: id, revision, schemaVersion: 1,
    actor, recordedAt: new Date().toISOString(),
    humanClassification: label ? { text: label, source: 'human' } : null,
    decision: command.decision ? {
      outcome: command.decision.outcome, reason,
      supersedesDecisionEventId: review.decision?.eventId ?? null,
      assessedClassification: null,
    } : null,
  };
  const attribution = { eventId: event.id, revision, actor, recordedAt: event.recordedAt };
  const humanClassification = event.humanClassification ? { ...event.humanClassification, ...attribution } : review.humanClassification;
  if (event.decision) event.decision.assessedClassification = humanClassification
    ? { eventId: humanClassification.eventId, revision: humanClassification.revision } : null;
  const decision = event.decision ? { ...event.decision, ...attribution } : review.decision;
  review = { revision, state: decision?.outcome ?? 'not_reviewed', humanClassification, decision,
    classificationChangedAfterDecision: !!(decision && humanClassification && humanClassification.revision > decision.revision) };
  events.push(event);
  return output({ event }, 201);
}
export const photo = () => new Response(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><rect width="960" height="540" fill="#e0ece8"/><path d="M0 370 Q190 335 380 385 T960 355 V540 H0Z" fill="#9ebfb3"/><path d="M0 435 Q210 397 430 447 T960 421 V540 H0Z" fill="#678e83"/><rect x="310" y="285" width="120" height="47" rx="9" fill="#c68061" transform="rotate(-12 310 285)"/><rect x="556" y="355" width="160" height="53" rx="8" fill="#d5b977" transform="rotate(9 556 355)"/><text x="44" y="78" fill="#173c38" font-size="28" font-family="sans-serif">SYNTHETIC ILLUSTRATION · NOT REPORT EVIDENCE</text></svg>',
  { headers: { ...noStore, 'Content-Type': 'image/svg+xml', 'X-Content-Type-Options': 'nosniff' } },
);
`;

const base = "@/app/api/v1/reviewer/demo-data";
const handlers = {
  "src/app/api/v1/reviewer/reports/route.ts": `import { getQueue } from '${base}'; export const GET = getQueue;`,
  "src/app/api/v1/reviewer/reports/[reportId]/route.ts": `import { exists, getReport, missing, output } from '${base}'; export async function GET(_request: Request, context: { params: Promise<{ reportId: string }> }) { return exists((await context.params).reportId) ? output(getReport()) : missing(); }`,
  "src/app/api/v1/reviewer/reports/[reportId]/photo/route.ts": `import { exists, missing, photo } from '${base}'; export async function GET(_request: Request, context: { params: Promise<{ reportId: string }> }) { return exists((await context.params).reportId) ? photo() : missing(); }`,
  "src/app/api/v1/reviewer/reports/[reportId]/attempts/route.ts": `import { exists, getAttempts, missing, output } from '${base}'; export async function GET(_request: Request, context: { params: Promise<{ reportId: string }> }) { return exists((await context.params).reportId) ? output(getAttempts()) : missing(); }`,
  "src/app/api/v1/reviewer/reports/[reportId]/events/route.ts": `import { append, exists, getEvents, missing, output } from '${base}'; type Context = { params: Promise<{ reportId: string }> }; export async function GET(_request: Request, context: Context) { return exists((await context.params).reportId) ? output(getEvents()) : missing(); } export async function POST(request: Request, context: Context) { return exists((await context.params).reportId) ? append(request) : missing(); }`,
  "src/app/api/v1/reports/[reportId]/route.ts": `import { exists, getReport, missing, output } from '${base}'; export async function GET(_request: Request, context: { params: Promise<{ reportId: string }> }) { return exists((await context.params).reportId) ? output(getReport()) : missing(); }`,
  "src/app/api/v1/reports/[reportId]/photo/route.ts": `import { exists, missing, photo } from '${base}'; export async function GET(_request: Request, context: { params: Promise<{ reportId: string }> }) { return exists((await context.params).reportId) ? photo() : missing(); }`,
  "src/app/api/v1/reports/[reportId]/review/route.ts": `import { exists, getReview, missing, output } from '${base}'; export async function GET(_request: Request, context: { params: Promise<{ reportId: string }> }) { return exists((await context.params).reportId) ? output(getReview()) : missing(); }`,
};

export async function installReviewerDemo(app) {
  const source = join(app, "src/app/api/v1/reviewer/demo-data.ts");
  await writeFile(source, data);
  for (const [path, code] of Object.entries(handlers)) {
    const destination = join(app, path);
    await mkdir(join(destination, ".."), { recursive: true });
    await writeFile(destination, code);
  }
}
