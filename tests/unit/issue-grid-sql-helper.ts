import {
  parseIssueGridMonthRange,
  PrismaIssueGridRepository,
  type PrismaIssueGridClient,
} from "../../src/server/application/reviewer-issues/issue-grid";

/** Capture the production tagged template, not a separately maintained query. */
export async function captureIssueGridSql() {
  let text = "";
  let bindings: unknown[] = [];
  const client: PrismaIssueGridClient = {
    async $queryRaw<T>(strings: TemplateStringsArray, ...values: unknown[]) {
      text = strings.reduce(
        (sql, part, index) => sql + (index ? `$${index}` : "") + part,
        "",
      );
      bindings = values;
      return [] as T;
    },
  };
  await new PrismaIssueGridRepository(async () => client).aggregate(
    parseIssueGridMonthRange("2026-10", "2026-11"),
  );
  return { text, bindings };
}
