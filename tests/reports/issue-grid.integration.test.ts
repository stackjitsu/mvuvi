import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { describe, expect, it } from "vitest";
import { PrismaClient } from "../../src/generated/prisma/client";
import { prismaTransactionOptions } from "../../src/db/transaction-options";
import {
  parseIssueGridMonthRange,
  PrismaIssueGridRepository,
  type PrismaIssueGridClient,
} from "../../src/server/application/reviewer-issues/issue-grid";

const runPostgresIntegration =
  process.env.RUN_POSTGRES_ISSUE_GRID_INTEGRATION === "1";

// Projection-only adapter acceptance, NOT canonical command/event acceptance.
// Requires the reconciled canonical migration. Never writes frozen legacy
// history, creates immutable events, or deletes them for fixture cleanup.
// All fixture writes roll back together; no cleanup deletes or disabled guards.
function disposableGridTarget() {
  const value = process.env.REVIEW_TEST_DATABASE_URL;
  if (!value)
    throw new Error(
      "REVIEW_TEST_DATABASE_URL is required; no application URL fallback.",
    );
  const url = new URL(value);
  const database = decodeURIComponent(url.pathname.slice(1));
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !/^mvuvi_review_disposable_[a-z0-9_]+$/.test(database) ||
    url.searchParams.has("options") ||
    process.env.REVIEW_TEST_DISPOSABLE_ACK !==
      `authorized-disposable:${database}`
  ) {
    throw new Error(
      "Grid integration requires an explicitly acknowledged disposable review database.",
    );
  }
  return value;
}

describe.skipIf(!runPostgresIntegration)(
  "private issue-grid canonical projection on PostgreSQL",
  () => {
    it("separates layers/months, counts distinct reporters, and reflects projection updates", async () => {
      const prisma = new PrismaClient({
        transactionOptions: prismaTransactionOptions,
        adapter: new PrismaPg({
          connectionString: disposableGridTarget(),
          connectionTimeoutMillis: 5_000,
          max: 1,
        }),
      });
      const rollback = new Error("ROLLBACK_GRID_PROJECTION_FIXTURE");
      try {
        await prisma.$transaction(async (tx) => {
          const runId = randomUUID();
          const reporters = Array.from({ length: 5 }, (_, index) => ({
            id: randomUUID(),
            email: `mvuvi-grid-${runId}-${index}@example.test`,
            name: `Grid reporter ${index}`,
            role: "reporter",
          }));
          // UUID collisions fail createMany; never upsert or overwrite existing rows.
          await tx.user.createMany({ data: reporters });
          const report = (
            reporterId: string,
            longitude = 39.7,
            observedAt = new Date("2026-10-15T10:00:00Z"),
          ) => ({
            id: randomUUID(),
            reporterId,
            observedAt,
            description: runId,
            latitude: -4.0435,
            longitude,
            locationSource: "manual_entry",
            locationAccuracyMeters: null,
            photoStorageKey: randomUUID(),
            photoMediaType: "image/jpeg",
            photoSha256: runId,
            idempotencyKey: randomUUID(),
            requestHash: runId,
          });
          const verified = reporters.map(({ id }) => report(id));
          // Four reporters cannot escape suppression through repeated submissions.
          const pending = reporters
            .slice(0, 4)
            .flatMap(({ id }) => [report(id, 39.735), report(id, 39.735)]);
          // Nor can four reporters in one month borrow the fifth from another.
          const splitMonths = reporters.map(({ id }, index) =>
            report(
              id,
              39.77,
              new Date(
                index === 4 ? "2026-11-01T00:00:00Z" : "2026-10-31T21:00:00Z",
              ),
            ),
          );
          // Use four in October (Nairobi), one in November.
          splitMonths.slice(0, 4).forEach((row) => {
            row.observedAt = new Date("2026-10-31T20:59:59Z");
          });
          await tx.report.createMany({
            data: [...verified, ...pending, ...splitMonths],
          });
          for (const row of verified) {
            await tx.$executeRaw`
            INSERT INTO report_review_state ("reportId", revision, state, summary)
            VALUES (${row.id}, 1, 'verified', '{}'::jsonb)
          `;
          }
          const observations = reporters.flatMap(({ id }, index) => [
            {
              id: randomUUID(),
              reporterId: id,
              kind: "pollution",
              observedAt: new Date("2026-10-15T10:00:00Z"),
              description: runId,
              speciesName: null,
              severity: "medium",
              latitude: -4.0435,
              longitude: 39.6682,
              locationSource: "manual_entry",
              locationAccuracyMeters: null,
              idempotencyKey: randomUUID(),
              requestHash: runId,
            },
            ...(index < 4
              ? [
                  {
                    id: randomUUID(),
                    reporterId: id,
                    kind: "hazard",
                    observedAt: new Date("2026-10-15T10:00:00Z"),
                    description: runId,
                    speciesName: null,
                    severity: "high",
                    latitude: -4.0435,
                    longitude: 39.6682,
                    locationSource: "manual_entry",
                    locationAccuracyMeters: null,
                    idempotencyKey: randomUUID(),
                    requestHash: runId,
                  },
                ]
              : []),
          ]);
          await tx.fieldObservation.createMany({ data: observations });
          const repository = new PrismaIssueGridRepository(
            async () => tx as unknown as PrismaIssueGridClient,
          );
          const range = parseIssueGridMonthRange("2026-10", "2026-11");
          const cells = await repository.aggregate(range);
          expect(cells).toHaveLength(2);
          const verifiedCell = cells.find(
            (cell) => cell.layer === "waste_verified",
          );
          const pollutionCell = cells.find(
            (cell) => cell.layer === "observation_pollution",
          );
          expect(verifiedCell).toMatchObject({
            month: "2026-10",
            reportCount: 5,
            distinctReporterCount: 5,
          });
          expect(pollutionCell).toMatchObject({
            month: "2026-10",
            reportCount: 5,
            distinctReporterCount: 5,
          });
          expect(verifiedCell?.cellId).not.toBe(pollutionCell?.cellId);
          expect(
            cells.some((cell) => cell.layer === "observation_hazard"),
          ).toBe(false);
          expect(cells.some((cell) => cell.layer === "waste_pending")).toBe(
            false,
          );
          expect(cells.every((cell) => cell.distinctReporterCount >= 5)).toBe(
            true,
          );
          expect(
            cells.every(
              (cell) =>
                ![
                  "reporterId",
                  "reportId",
                  "latitude",
                  "longitude",
                  "photo",
                  "description",
                ].some((key) => key in cell),
            ),
          ).toBe(true);
          // Simulate the projection after classification-only commands. This is
          // intentionally not a test of the command engine's event/summary logic.
          for (const row of verified) {
            await tx.$executeRaw`UPDATE report_review_state SET revision = 2, summary = '{"classification":"changed"}'::jsonb WHERE "reportId" = ${row.id}`;
          }
          expect(await repository.aggregate(range)).toEqual(cells);
          await tx.$executeRaw`UPDATE report_review_state SET revision = 3, state = 'rejected' WHERE "reportId" = ${verified[0].id}`;
          const partlyReversed = await repository.aggregate(range);
          // Four verified + one rejected may not pool to reveal either layer.
          expect(partlyReversed).toEqual([pollutionCell]);
          for (const row of verified.slice(1)) {
            await tx.$executeRaw`UPDATE report_review_state SET revision = 3, state = 'rejected' WHERE "reportId" = ${row.id}`;
          }
          const reversed = await repository.aggregate(range);
          expect(reversed.some((cell) => cell.layer === "waste_verified")).toBe(
            false,
          );
          expect(
            reversed.find((cell) => cell.layer === "waste_rejected"),
          ).toMatchObject({ reportCount: 5, distinctReporterCount: 5 });
          expect(
            reversed.find((cell) => cell.layer === "observation_pollution"),
          ).toEqual(pollutionCell);
          throw rollback;
        });
        throw new Error("Projection fixture unexpectedly committed.");
      } catch (error) {
        if (error !== rollback) throw error;
      } finally {
        await prisma.$disconnect();
      }
    }, 60_000);
  },
);
