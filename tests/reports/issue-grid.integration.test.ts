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

// Aggregation adapter acceptance on an explicitly disposable database.
// All fixture writes roll back together; nothing is deleted for cleanup.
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
    it("separates layers and months and only returns cells with five distinct reporters", async () => {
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
          const observation = (
            reporterId: string,
            kind: "pollution" | "hazard" | "species_sighting",
            longitude: number,
            observedAt = new Date("2026-10-15T10:00:00Z"),
          ) => ({
            id: randomUUID(),
            reporterId,
            kind,
            observedAt,
            description: runId,
            speciesName: kind === "species_sighting" ? "Green turtle" : null,
            severity: kind === "species_sighting" ? null : "medium",
            latitude: -4.0435,
            longitude,
            locationSource: "manual_entry",
            locationAccuracyMeters: null,
            idempotencyKey: randomUUID(),
            requestHash: runId,
          });
          // Five distinct reporters in one cell and month: eligible.
          const pollution = reporters.map(({ id }) =>
            observation(id, "pollution", 39.6682),
          );
          // Four reporters cannot escape suppression through repeated submissions.
          const hazards = reporters
            .slice(0, 4)
            .flatMap(({ id }) => [
              observation(id, "hazard", 39.735),
              observation(id, "hazard", 39.735),
            ]);
          // Nor can four reporters in one month borrow the fifth from another:
          // four in October (Nairobi time), one in November.
          const splitMonths = reporters.map(({ id }, index) =>
            observation(
              id,
              "species_sighting",
              39.77,
              new Date(
                index === 4 ? "2026-11-01T00:00:00Z" : "2026-10-31T20:59:59Z",
              ),
            ),
          );
          await tx.fieldObservation.createMany({
            data: [...pollution, ...hazards, ...splitMonths],
          });
          const repository = new PrismaIssueGridRepository(
            async () => tx as unknown as PrismaIssueGridClient,
          );
          const range = parseIssueGridMonthRange("2026-10", "2026-11");
          const cells = await repository.aggregate(range);
          expect(cells).toHaveLength(1);
          expect(cells[0]).toMatchObject({
            month: "2026-10",
            layer: "observation_pollution",
            reportCount: 5,
            distinctReporterCount: 5,
          });
          expect(
            cells.some((cell) => cell.layer === "observation_hazard"),
          ).toBe(false);
          expect(
            cells.some((cell) => cell.layer === "observation_species_sighting"),
          ).toBe(false);
          expect(
            cells.every(
              (cell) =>
                ![
                  "reporterId",
                  "latitude",
                  "longitude",
                  "photo",
                  "description",
                ].some((key) => key in cell),
            ),
          ).toBe(true);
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
