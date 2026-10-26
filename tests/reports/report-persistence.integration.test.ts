import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { describe, expect, it } from "vitest";
import { PrismaClient } from "../../src/generated/prisma/client";
import { prismaTransactionOptions } from "../../src/db/transaction-options";
import {
  PrismaReportRepository,
  type PrismaReportsClient,
} from "../../src/server/application/reports/repository";
import { ReportService } from "../../src/server/application/reports/service";
import { MemoryPhotoStorage } from "../unit/report-test-helpers";

const runPostgresIntegration =
  process.env.RUN_POSTGRES_REPORT_INTEGRATION === "1";

describe.skipIf(!runPostgresIntegration)(
  "report persistence on PostgreSQL",
  () => {
    it("persists reports and jobs, enforces reporter ownership, and restricts account deletion", async () => {
      const connectionString = process.env.DATABASE_URL_UNPOOLED;

      if (!connectionString) {
        throw new Error(
          "DATABASE_URL_UNPOOLED is required for the PostgreSQL report integration test.",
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
      const reporterId = randomUUID();
      const reporterName = `Mvuvi PostgreSQL report test ${runId}`;
      const reporterEmail = `mvuvi-postgres-report-${runId}@example.test`;
      const otherReporterId = randomUUID();
      const otherReporterName = `Mvuvi PostgreSQL report owner test ${runId}`;
      const otherReporterEmail = `mvuvi-postgres-report-owner-${runId}@example.test`;
      const originalInput = {
        report: {
          observedAt: new Date("2026-10-17T10:20:30.000Z"),
          latitude: -4.0435,
          longitude: 39.6682,
          locationSource: "browser_geolocation" as const,
          locationAccuracyMeters: 23.8,
          description: `PostgreSQL integration report ${runId}`,
        },
        photo: {
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]),
          mediaType: "image/jpeg" as const,
        },
        idempotencyKey: randomUUID(),
      };
      const otherReporterInput = {
        report: {
          observedAt: new Date("2026-10-17T10:22:30.000Z"),
          latitude: -4.0437,
          longitude: 39.6684,
          locationSource: "manual_entry" as const,
          locationAccuracyMeters: null,
          description: `PostgreSQL integration other reporter report ${runId}`,
        },
        photo: {
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x03]),
          mediaType: "image/jpeg" as const,
        },
        idempotencyKey: randomUUID(),
      };
      const correctionInput = {
        report: {
          observedAt: new Date("2026-10-17T10:25:30.000Z"),
          latitude: -4.0436,
          longitude: 39.6683,
          locationSource: "manual_entry" as const,
          locationAccuracyMeters: null,
          description: `PostgreSQL integration correction ${runId}`,
        },
        photo: {
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x02]),
          mediaType: "image/jpeg" as const,
        },
        idempotencyKey: randomUUID(),
      };
      const storage = new MemoryPhotoStorage();
      const repository = new PrismaReportRepository(
        async () => prisma as unknown as PrismaReportsClient,
      );
      const service = new ReportService(repository, storage);

      try {
        const identityCollision = await prisma.user.findFirst({
          where: {
            OR: [
              { id: reporterId },
              { email: reporterEmail },
              { id: otherReporterId },
              { email: otherReporterEmail },
            ],
          },
          select: { id: true },
        });
        if (identityCollision) {
          throw new Error(
            "Generated PostgreSQL report test identity already exists; refusing to modify it.",
          );
        }

        await prisma.user.create({
          data: {
            id: reporterId,
            name: reporterName,
            email: reporterEmail,
          },
        });
        await prisma.user.create({
          data: {
            id: otherReporterId,
            name: otherReporterName,
            email: otherReporterEmail,
          },
        });

        const firstSubmission = await service.submit(reporterId, originalInput);
        expect(firstSubmission.idempotentReplay).toBe(false);
        expect(firstSubmission.report).toMatchObject({
          correctionOf: null,
          submission: { status: "submitted" },
          classification: { status: "queued" },
        });

        const otherReporterSubmission = await service.submit(
          otherReporterId,
          otherReporterInput,
        );
        expect(otherReporterSubmission.idempotentReplay).toBe(false);

        const originalBeforeCorrection = await prisma.report.findUnique({
          where: { id: firstSubmission.report.id },
          include: { classificationJob: true },
        });
        if (!originalBeforeCorrection) {
          throw new Error("Submitted report was not persisted in PostgreSQL.");
        }
        expect(originalBeforeCorrection).toMatchObject({
          id: firstSubmission.report.id,
          reporterId,
          observedAt: originalInput.report.observedAt,
          description: originalInput.report.description,
          latitude: originalInput.report.latitude,
          longitude: originalInput.report.longitude,
          locationSource: originalInput.report.locationSource,
          locationAccuracyMeters: originalInput.report.locationAccuracyMeters,
          correctionOfId: null,
          idempotencyKey: originalInput.idempotencyKey,
          classificationJob: {
            reportId: firstSubmission.report.id,
            status: "queued",
            attempts: 0,
          },
        });
        expect(await prisma.report.count({ where: { reporterId } })).toBe(1);
        expect(
          await prisma.classificationJob.count({
            where: { reportId: firstSubmission.report.id },
          }),
        ).toBe(1);

        const replay = await service.submit(reporterId, originalInput);
        expect(replay.idempotentReplay).toBe(true);
        expect(replay.report).toEqual(firstSubmission.report);
        expect(await prisma.report.count({ where: { reporterId } })).toBe(1);
        expect(
          await prisma.classificationJob.count({
            where: { reportId: firstSubmission.report.id },
          }),
        ).toBe(1);
        expect(storage.writes).toBe(2);

        const correction = await service.correction(
          reporterId,
          firstSubmission.report.id,
          correctionInput,
        );
        expect(correction.idempotentReplay).toBe(false);
        expect(correction.report.correctionOf).toBe(firstSubmission.report.id);
        expect(correction.report.classification.status).toBe("queued");

        const persistedCorrection = await prisma.report.findUnique({
          where: { id: correction.report.id },
          include: { classificationJob: true },
        });
        expect(persistedCorrection).toMatchObject({
          id: correction.report.id,
          reporterId,
          correctionOfId: firstSubmission.report.id,
          idempotencyKey: correctionInput.idempotencyKey,
          classificationJob: {
            reportId: correction.report.id,
            status: "queued",
            attempts: 0,
          },
        });

        const originalAfterCorrection = await prisma.report.findUnique({
          where: { id: firstSubmission.report.id },
          include: { classificationJob: true },
        });
        expect(originalAfterCorrection).toEqual(originalBeforeCorrection);
        expect(await prisma.report.count({ where: { reporterId } })).toBe(2);
        expect(
          await prisma.classificationJob.count({
            where: {
              reportId: {
                in: [firstSubmission.report.id, correction.report.id],
              },
            },
          }),
        ).toBe(2);
        expect(storage.writes).toBe(3);

        const reporterList = await repository.listOwned(reporterId, 50, null);
        expect(reporterList.map((report) => report.id).sort()).toEqual(
          [firstSubmission.report.id, correction.report.id].sort(),
        );
        const otherReporterList = await repository.listOwned(
          otherReporterId,
          50,
          null,
        );
        expect(otherReporterList.map((report) => report.id)).toEqual([
          otherReporterSubmission.report.id,
        ]);
        expect(
          (await repository.findOwned(reporterId, firstSubmission.report.id))
            ?.id,
        ).toBe(firstSubmission.report.id);
        expect(
          await repository.findOwned(
            reporterId,
            otherReporterSubmission.report.id,
          ),
        ).toBeNull();
        expect(
          await repository.findOwned(
            otherReporterId,
            firstSubmission.report.id,
          ),
        ).toBeNull();
        expect(
          (
            await repository.findOwned(
              otherReporterId,
              otherReporterSubmission.report.id,
            )
          )?.id,
        ).toBe(otherReporterSubmission.report.id);

        await expect(
          prisma.user.delete({ where: { id: reporterId } }),
        ).rejects.toMatchObject({ code: "P2003" });
        expect(
          await prisma.user.findUnique({ where: { id: reporterId } }),
        ).not.toBeNull();
        expect(await prisma.report.count({ where: { reporterId } })).toBe(2);
        expect(
          await prisma.classificationJob.count({
            where: {
              reportId: {
                in: [firstSubmission.report.id, correction.report.id],
              },
            },
          }),
        ).toBe(2);
      } finally {
        try {
          const reporterIdentities = [
            { id: reporterId, email: reporterEmail, name: reporterName },
            {
              id: otherReporterId,
              email: otherReporterEmail,
              name: otherReporterName,
            },
          ];
          const reporterIds = reporterIdentities.map((reporter) => reporter.id);
          const generatedKeysByReporter = new Map<string, Set<string>>([
            [
              reporterId,
              new Set([
                originalInput.idempotencyKey,
                correctionInput.idempotencyKey,
              ]),
            ],
            [otherReporterId, new Set([otherReporterInput.idempotencyKey])],
          ]);
          const generatedUsers = await prisma.user.findMany({
            where: { id: { in: reporterIds } },
            select: { id: true, email: true, name: true },
          });
          if (
            generatedUsers.some((user) => {
              const identity = reporterIdentities.find(
                (reporter) => reporter.id === user.id,
              );
              return (
                !identity ||
                user.email !== identity.email ||
                user.name !== identity.name
              );
            })
          ) {
            throw new Error(
              "Refusing to clean up a PostgreSQL report test user that does not match its generated identity.",
            );
          }

          const ownedReports = await prisma.report.findMany({
            where: { reporterId: { in: reporterIds } },
            select: {
              id: true,
              reporterId: true,
              idempotencyKey: true,
              correctionOfId: true,
            },
          });
          if (
            ownedReports.some(
              (report) =>
                !generatedKeysByReporter
                  .get(report.reporterId)
                  ?.has(report.idempotencyKey),
            )
          ) {
            throw new Error(
              "Refusing to clean up PostgreSQL report rows outside the generated reporter/idempotency-key set.",
            );
          }

          const reportIds = ownedReports.map((report) => report.id);
          const reportsChildFirst = [
            ...ownedReports.filter((report) => report.correctionOfId !== null),
            ...ownedReports.filter((report) => report.correctionOfId === null),
          ];
          for (const report of reportsChildFirst) {
            const deletedReport = await prisma.report.deleteMany({
              where: {
                id: report.id,
                reporterId: report.reporterId,
                idempotencyKey: report.idempotencyKey,
              },
            });
            expect(deletedReport.count).toBe(1);
          }

          expect(
            await prisma.classificationJob.count({
              where: { reportId: { in: reportIds } },
            }),
          ).toBe(0);
          expect(
            await prisma.report.count({
              where: { reporterId: { in: reporterIds } },
            }),
          ).toBe(0);

          for (const identity of reporterIdentities) {
            if (!generatedUsers.some((user) => user.id === identity.id)) {
              continue;
            }

            const deletedUser = await prisma.user.deleteMany({
              where: {
                id: identity.id,
                email: identity.email,
                name: identity.name,
              },
            });
            expect(deletedUser.count).toBe(1);
          }

          expect(
            await prisma.user.count({ where: { id: { in: reporterIds } } }),
          ).toBe(0);
        } finally {
          await prisma.$disconnect();
        }
      }
    }, 60_000);
  },
);
