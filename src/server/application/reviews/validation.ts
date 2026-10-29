import { createHash } from "node:crypto";
import { ApplicationApiError, invalid } from "./errors";
import type { HistoryQuery, ReviewCommand, ReviewQuery } from "./types";
export const uuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
export function reportId(value: string): string {
  if (!uuid(value)) invalid();
  return value;
}
export function key(value: string | null): string {
  if (
    !value ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  )
    invalid();
  return value.toLowerCase();
}
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}
function exact(value: Record<string, unknown>, fields: string[]) {
  if (Object.keys(value).some((k) => !fields.includes(k))) invalid();
}
function text(value: unknown, max: number): string {
  if (typeof value !== "string") invalid();
  const result = value.trim();
  if (!result || [...result].length > max) invalid();
  return result;
}
export function command(value: unknown): ReviewCommand {
  const row = object(value);
  exact(row, ["expectedRevision", "humanClassification", "decision"]);
  if (
    !Number.isSafeInteger(row.expectedRevision) ||
    Number(row.expectedRevision) < 0 ||
    Number(row.expectedRevision) >= 2147483647
  )
    invalid();
  const result: ReviewCommand = {
    expectedRevision: Number(row.expectedRevision),
  };
  if ("humanClassification" in row)
    result.humanClassification = text(row.humanClassification, 200);
  if ("decision" in row) {
    const decision = object(row.decision);
    exact(decision, ["outcome", "reason"]);
    if (decision.outcome !== "verified" && decision.outcome !== "rejected")
      invalid();
    result.decision = {
      outcome: decision.outcome,
      reason: text(decision.reason, 2000),
    };
  }
  if (!result.humanClassification && !result.decision) invalid();
  return result;
}
export function requestHash(value: ReviewCommand): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        v: 1,
        expectedRevision: value.expectedRevision,
        humanClassification: value.humanClassification ?? null,
        decision: value.decision ?? null,
      }),
    )
    .digest("hex");
}
export function encodeCursor(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}
function decodeCursor(value: string): Record<string, unknown> {
  if (value.length > 1024 || !/^[A-Za-z0-9_-]+$/.test(value)) invalid();
  try {
    const bytes = Buffer.from(value, "base64url");
    if (bytes.toString("base64url") !== value) invalid();
    const row = object(JSON.parse(bytes.toString("utf8")));
    if (encodeCursor(row) !== value) invalid();
    return row;
  } catch {
    return invalid();
  }
}
function params(url: URL, allowed: string[]) {
  for (const name of url.searchParams.keys())
    if (!allowed.includes(name) || url.searchParams.getAll(name).length !== 1)
      invalid();
}
function limit(url: URL) {
  const value = url.searchParams.get("limit");
  if (value === null) return 20;
  if (!/^[1-9]\d?$/.test(value) || Number(value) > 50) invalid();
  return Number(value);
}
export function queueQuery(url: URL): ReviewQuery {
  params(url, ["limit", "state", "cursor"]);
  const state = url.searchParams.get("state") ?? "not_reviewed";
  if (
    state !== "not_reviewed" &&
    state !== "verified" &&
    state !== "rejected" &&
    state !== "all"
  )
    invalid();
  let after: ReviewQuery["after"] = null;
  const raw = url.searchParams.get("cursor");
  if (raw !== null) {
    const row = decodeCursor(raw);
    exact(row, ["v", "state", "submittedAt", "id"]);
    if (
      Object.keys(row).length !== 4 ||
      row.v !== 1 ||
      row.state !== state ||
      typeof row.submittedAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(row.submittedAt) ||
      !Number.isFinite(Date.parse(row.submittedAt)) ||
      new Date(row.submittedAt).toISOString() !== row.submittedAt ||
      typeof row.id !== "string" ||
      !uuid(row.id)
    )
      invalid();
    after = { submittedAt: row.submittedAt, id: row.id };
  }
  return { limit: limit(url), state, after };
}
export function historyQuery(
  url: URL,
  id: string,
  kind: "events" | "attempts",
): HistoryQuery {
  params(url, ["limit", "cursor"]);
  const raw = url.searchParams.get("cursor");
  let after = 0;
  if (raw !== null) {
    const row = decodeCursor(raw);
    exact(row, ["v", "reportId", "kind", "after"]);
    if (
      Object.keys(row).length !== 4 ||
      row.v !== 1 ||
      row.reportId !== id ||
      row.kind !== kind ||
      !Number.isSafeInteger(row.after) ||
      Number(row.after) < 1 ||
      Number(row.after) > 2147483647
    )
      invalid();
    after = Number(row.after);
  }
  return { limit: limit(url), after };
}
export function noQuery(url: URL) {
  params(url, []);
}
export async function readCommand(
  request: Request,
  trustedOrigin: string,
): Promise<ReviewCommand> {
  let valid = false;
  try {
    const raw = request.headers.get("origin");
    const origin = new URL(raw ?? "");
    valid =
      raw === origin.origin &&
      origin.origin === new URL(trustedOrigin).origin &&
      ["http:", "https:"].includes(origin.protocol);
  } catch {
    /* reject */
  }
  if (!valid)
    throw new ApplicationApiError(
      403,
      "ORIGIN_NOT_ALLOWED",
      "Same-origin requests are required.",
    );
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new ApplicationApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "JSON is required.",
    );
  const reader = request.body?.getReader();
  if (!reader) invalid();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        throw new ApplicationApiError(
          413,
          "PAYLOAD_TOO_LARGE",
          "Review body exceeds 16 KiB.",
        );
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)),
    );
  } catch {
    invalid();
  }
  return command(parsed);
}
