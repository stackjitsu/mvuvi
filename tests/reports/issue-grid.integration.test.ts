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

describe.skipIf(!runPostgresIntegration)(
  "private issue grid on PostgreSQL",
  () => {
    it("keeps review layers separate and suppresses cells below the reporter threshold", async () => {
      const connectionString = process.env.DATABASE_URL_UNPOOLED;
      if (!connectionString) {
        throw new Error(
          "DATABASE_URL_UNPOOLED is required for the PostgreSQL issue-grid integration test.",
        );
      }

      const prisma = new PrismaClient({
        transactionOptions: prismaTransactionOptions,
        adapter: new PrismaPg({
          connectionString,
          connectionTimeoutMillis: 5_000,
          max: 1,
        }),
      });
      const runId = randomUUID();
      const reporters = Array.from({ length: 5 }, (_, index) => ({
        id: randomUUID(),
        email: `mvuvi-issue-grid-${runId}-${index}@example.test`,
        name: `Mvuvi issue-grid reporter ${runId}-${index}`,
        role: "reporter",
      }));
      const reviewer = {
        id: randomUUID(),
        email: `mvuvi-issue-grid-reviewer-${runId}@example.test`,
        name: `Mvuvi issue-grid reviewer ${runId}`,
        role: "reviewer",
      };
      const observations = [
        ...reporters.map((reporter) => ({
          id: randomUUID(),
          reporterId: reporter.id,
          kind: "pollution",
          observedAt: new Date("2026-10-15T10:00:00.000Z"),
          description: runId,
          speciesName: null,
          severity: "medium",
          latitude: -4.0435,
          longitude: 39.6682,
          locationSource: "manual_entry",
          locationAccuracyMeters: null,
          idempotencyKey: randomUUID(),
          requestHash: runId,
        })),
        ...reporters.slice(0, 4).map((reporter) => ({
          id: randomUUID(),
          reporterId: reporter.id,
          kind: "hazard",
          observedAt: new Date("2026-10-15T10:00:00.000Z"),
          description: runId,
          speciesName: null,
          severity: "high",
          latitude: -4.0435,
          longitude: 39.6682,
          locationSource: "manual_entry",
          locationAccuracyMeters: null,
          idempotencyKey: randomUUID(),
          requestHash: runId,
        })),
      ];
      const verifiedReports = reporters.map((reporter) => ({
        id: randomUUID(),
        reporterId: reporter.id,
        observedAt: new Date("2026-10-15T10:00:00.000Z"),
        description: runId,
        latitude: -4.0435,
        longitude: 39.7,
        locationSource: "manual_entry",
        locationAccuracyMeters: null,
        photoStorageKey: randomUUID(),
        photoMediaType: "image/jpeg",
        photoSha256: runId,
        idempotencyKey: randomUUID(),
        requestHash: runId,
      }));
      const pendingReports = reporters.slice(0, 4).map((reporter) => ({
        id: randomUUID(),
        reporterId: reporter.id,
        observedAt: new Date("2026-10-15T10:00:00.000Z"),
        description: runId,
        latitude: -4.0435,
        longitude: 39.735,
        locationSource: "manual_entry",
        locationAccuracyMeters: null,
        photoStorageKey: randomUUID(),
        photoMediaType: "image/jpeg",
        photoSha256: runId,
        idempotencyKey: randomUUID(),
        requestHash: runId,
      }));
      const allReports = [...verifiedReports, ...pendingReports];

      try {
        const collisions = await prisma.user.findMany({
          where: {
            OR: [...reporters, reviewer].flatMap(({ id, email }) => [
              { id },
              { email },
            ]),
          },
          select: { id: true },
        });
        if (collisions.length > 0) {
          throw new Error(
            "Generated PostgreSQL issue-grid identity already exists; refusing to modify it.",
          );
        }
        await prisma.user.createMany({ data: [...reporters, reviewer] });
        await prisma.fieldObservation.createMany({ data: observations });
        await prisma.report.createMany({ data: allReports });
        await prisma.reportReview.createMany({
          data: verifiedReports.map((report) => ({
            reportId: report.id,
            reviewerId: reviewer.id,
            decision: "verified",
            humanClassification: "waste",
            reason: `Issue-grid integration review ${runId}`,
            idempotencyKey: randomUUID(),
            requestHash: runId,
          })),
        });

        const range = parseIssueGridMonthRange("2026-10", "2026-10");
        const repository = new PrismaIssueGridRepository(
          async () => prisma as unknown as PrismaIssueGridClient,
        );
        const cells = await repository.aggregate(range);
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
        expect(cells.some((cell) => cell.layer === "observation_hazard")).toBe(
          false,
        );
        expect(cells.some((cell) => cell.layer === "waste_pending")).toBe(
          false,
        );
        expect(cells.every((cell) => cell.distinctReporterCount >= 5)).toBe(
          true,
        );
        expect(
          cells.every(
            (cell) =>
              !("reporterId" in cell) &&
              !("reportId" in cell) &&
              !("latitude" in cell) &&
              !("longitude" in cell),
          ),
        ).toBe(true);
        expect(new Set(cells.map((cell) => cell.cellId)).size).toBeGreaterThan(
          0,
        );
        expect(verifiedCell?.cellId).not.toBe(pollutionCell?.cellId);
      } finally {
        try {
          const userIds = [...reporters.map(({ id }) => id), reviewer.id];
          const foundUsers = await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, email: true, name: true },
          });
          if (
            foundUsers.some((user) => {
              const expected = [...reporters, reviewer].find(
                (candidate) => candidate.id === user.id,
              );
              return (
                !expected ||
                expected.email !== user.email ||
                expected.name !== user.name
              );
            })
          ) {
            throw new Error(
              "Refusing to clean up an issue-grid integration user with a mismatched identity.",
            );
          }
          const obs = await prisma.fieldObservation.findMany({
            where: { reporterId: { in: userIds } },
            select: { id: true, reporterId: true, description: true },
          });
          if (obs.some((row) => row.description !== runId)) {
            throw new Error(
              "Refusing to clean up issue-grid observations outside the generated run.",
            );
          }
          await prisma.fieldObservation.deleteMany({
            where: { id: { in: obs.map(({ id }) => id) } },
          });
          const rows = await prisma.report.findMany({
            where: { reporterId: { in: userIds } },
            select: { id: true, reporterId: true, description: true },
          });
          if (rows.some((row) => row.description !== runId)) {
            throw new Error(
              "Refusing to clean up issue-grid reports outside the generated run.",
            );
          }
          await prisma.report.deleteMany({
            where: { id: { in: rows.map(({ id }) => id) } },
          });
          for (const user of foundUsers) {
            await prisma.user.deleteMany({
              where: { id: user.id, email: user.email, name: user.name },
            });
          }
        } finally {
          await prisma.$disconnect();
        }
      }
    }, 60_000);
  },
);
