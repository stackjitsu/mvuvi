import { describe, expect, it } from "vitest";
import { captureIssueGridSql } from "./issue-grid-sql-helper";
import {
  parseIssueGridMonthRange,
  PrismaIssueGridRepository,
  type PrismaIssueGridClient,
} from "../../src/server/application/reviewer-issues/issue-grid";

describe("production issue-grid SQL (no database)", () => {
  it("guards the actual Mercator expression that failed PostgreSQL parsing near AS", async () => {
    const { text } = await captureIssueGridSql();
    const expression = text.match(
      /floor\(\(6378137 \* ln[\s\S]*?AS cell_y/,
    )?.[0];
    // Deliberately structural: the tool-only pglast check supplies grammar evidence.
    // This committed guard fails for upstream's missing close-paren, without
    // claiming that a fake $queryRaw executes or validates PostgreSQL.
    expect(expression?.replace(/\s+/g, " ")).toBe(
      "floor((6378137 * ln(tan( pi() / 4 + radians(least(85.05112878, greatest(-85.05112878, latitude))) / 2 ))) / 1000)::integer AS cell_y",
    );
    expect(text).toContain(
      "floor((6378137 * radians(longitude)) / 1000)::integer AS cell_x",
    );
  });

  it("uses current canonical decision state, never frozen history, classification or ML status", async () => {
    const { text } = await captureIssueGridSql();
    expect(text).toContain(
      'LEFT JOIN report_review_state rs ON rs."reportId" = r.id',
    );
    expect(text).toContain("WHEN rs.state = 'verified' THEN 'waste_verified'");
    expect(text).toContain("WHEN rs.state = 'rejected' THEN 'waste_rejected'");
    expect(text).toContain("ELSE 'waste_pending'");
    expect(text).not.toMatch(
      /\breport_review\b|ReviewDecision|review_event|classification|latest_reviews/i,
    );
    // Classification-only events preserve rs.state; reversals change it. Grid
    // reads the projection afresh each call, not an old decision/archive cache.
    expect(text).not.toMatch(/DISTINCT ON|ORDER BY.*createdAt|INNER JOIN/i);
  });

  it("binds month bounds and suppresses per month/layer/cell with DISTINCT reporters", async () => {
    const { text, bindings } = await captureIssueGridSql();
    expect(bindings).toEqual([
      new Date("2026-09-30T21:00:00.000Z"),
      new Date("2026-11-30T21:00:00.000Z"),
      new Date("2026-09-30T21:00:00.000Z"),
      new Date("2026-11-30T21:00:00.000Z"),
      5,
    ]);
    expect(text).toContain('r."observedAt" >= $1');
    expect(text).toContain('r."observedAt" < $2');
    expect(text).toContain('o."observedAt" >= $3');
    expect(text).toContain('o."observedAt" < $4');
    expect(text).toContain("observed_at AT TIME ZONE 'Africa/Nairobi'");
    expect(text).toContain("GROUP BY month, layer, cell_x, cell_y");
    expect(text).toContain('HAVING count(DISTINCT "reporterId") >= $5');
    expect(text).toContain("UNION ALL");
    expect(text).toContain("('observation_' || o.kind) AS layer");
    const output = text.slice(text.lastIndexOf("SELECT"));
    expect(output).not.toMatch(
      /reporterId|reportId|latitude|longitude|photo|description/,
    );
  });

  it("serializes only aggregate fields and coarse 1km bounds", async () => {
    const client: PrismaIssueGridClient = {
      async $queryRaw<T>() {
        return [
          {
            month: "2026-10",
            layer: "waste_verified",
            cellX: 4419,
            cellY: -451,
            reportCount: 8n,
            distinctReporterCount: 5n,
            reporterId: "not-serialized",
            photo: "not-serialized",
          },
        ] as T;
      },
    };
    const cells = await new PrismaIssueGridRepository(
      async () => client,
    ).aggregate(parseIssueGridMonthRange("2026-10", "2026-10"));
    expect(Object.keys(cells[0]).sort()).toEqual([
      "bounds",
      "cellId",
      "distinctReporterCount",
      "layer",
      "month",
      "reportCount",
    ]);
    expect(cells[0]).toMatchObject({
      cellId: "4419:-451",
      reportCount: 8,
      distinctReporterCount: 5,
    });
    expect(cells[0].bounds.east - cells[0].bounds.west).toBeCloseTo(
      ((1000 / 6378137) * 180) / Math.PI,
      10,
    );
    expect(cells[0].bounds.north).toBeGreaterThan(cells[0].bounds.south);
  });
});
