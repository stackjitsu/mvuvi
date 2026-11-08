// Optional `number` lookup on the environmental records list. ENV- numbers
// (or bare digits) match the observation; REF- numbers match its referral.
import type { Prisma } from "@/generated/prisma/client";
import {
  parseRecordNumber,
  type ParsedRecordNumber,
} from "@/lib/record-number";
import type { ParseResult } from "./landing-list-query";

export type ObservationLookupQuery = { number: ParsedRecordNumber | null };

export function parseObservationLookupQuery(
  params: URLSearchParams,
): ParseResult<ObservationLookupQuery> {
  for (const key of new Set(params.keys())) {
    if (key !== "number")
      return {
        ok: false,
        error: {
          code: "INVALID_QUERY",
          message: `Unknown query parameter: ${key}.`,
        },
      };
  }
  const raw = params.getAll("number");
  if (raw.length === 0) return { ok: true, query: { number: null } };
  const number = raw.length === 1 ? parseRecordNumber(raw[0]) : null;
  if (!number || number.kind === "landing")
    return {
      ok: false,
      error: {
        code: "INVALID_RECORD_NUMBER",
        message:
          "Enter an observation number such as ENV-2026-00004, a referral number such as REF-2026-00002, or just 4.",
      },
    };
  return { ok: true, query: { number } };
}

export function observationListWhere(
  siteId: string,
  query: ObservationLookupQuery,
): Prisma.EnvironmentalSurveyWhereInput {
  if (!query.number) return { siteId };
  return query.number.kind === "referral"
    ? { siteId, referral: { recordNumber: query.number.recordNumber } }
    : { siteId, recordNumber: query.number.recordNumber };
}
