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
    it("persists submissions and queued jobs, replays idempotently, and links immutable corrections", async () => {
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
      const originalInput = {
        report: {
          observedAt: new Date("2026-10-17T10:20:30.000Z"),
          latitude: -4.0435,
          longitude: 39.6682,
          description: `PostgreSQL integration report ${runId}`,
        },
        photo: {
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]),
          mediaType: "image/jpeg" as const,
        },
        idempotencyKey: randomUUID(),
      };
      const correctionInput = {
        report: {
          observedAt: new Date("2026-10-17T10:25:30.000Z"),
          latitude: -4.0436,
          longitude: 39.6683,
          description: `PostgreSQL integration correction ${runId}`,
        },
        photo: {
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x02]),
          mediaType: "image/jpeg" as const,
        },
        idempotencyKey: randomUUID(),
      };
      const storage = new MemoryPhotoStorage();
      const service = new ReportService(
        new PrismaReportRepository(
          async () => prisma as unknown as PrismaReportsClient,
        ),
        storage,
      );
      let userCreationAttempted = false;

      try {
        const identityCollision = await prisma.user.findFirst({
          where: {
            OR: [{ id: reporterId }, { email: reporterEmail }],
          },
          select: { id: true },
        });
        if (identityCollision) {
          throw new Error(
            "Generated PostgreSQL report test identity already exists; refusing to modify it.",
          );
        }

        userCreationAttempted = true;
        await prisma.user.create({
          data: {
            id: reporterId,
            name: reporterName,
            email: reporterEmail,
          },
        });

        const firstSubmission = await service.submit(reporterId, originalInput);
        expect(firstSubmission.idempotentReplay).toBe(false);
        expect(firstSubmission.report).toMatchObject({
          correctionOf: null,
          submission: { status: "submitted" },
          classification: { status: "queued" },
        });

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
        expect(storage.writes).toBe(1);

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
        expect(storage.writes).toBe(2);
      } finally {
        try {
          if (userCreationAttempted) {
            const generatedUser = await prisma.user.findUnique({
              where: { id: reporterId },
              select: { id: true, email: true, name: true },
            });

            if (generatedUser) {
              if (
                generatedUser.email !== reporterEmail ||
                generatedUser.name !== reporterName
              ) {
                throw new Error(
                  "Refusing to clean up a PostgreSQL report test user that does not match the generated identity.",
                );
              }

              const ownedReports = await prisma.report.findMany({
                where: { reporterId },
                select: { id: true, reporterId: true, idempotencyKey: true },
              });
              const generatedKeys = new Set<string>([
                originalInput.idempotencyKey,
                correctionInput.idempotencyKey,
              ]);
              if (
                ownedReports.some(
                  (report) =>
                    report.reporterId !== reporterId ||
                    !generatedKeys.has(report.idempotencyKey),
                )
              ) {
                throw new Error(
                  "Refusing to clean up reports that are not owned by this generated PostgreSQL report test identity.",
                );
              }

              const reportIds = ownedReports.map((report) => report.id);
              const deletedUser = await prisma.user.deleteMany({
                where: {
                  id: reporterId,
                  email: reporterEmail,
                  name: reporterName,
                },
              });
              expect(deletedUser.count).toBe(1);
              expect(await prisma.report.count({ where: { reporterId } })).toBe(
                0,
              );
              expect(
                await prisma.classificationJob.count({
                  where: { reportId: { in: reportIds } },
                }),
              ).toBe(0);
            }
          }
        } finally {
          await prisma.$disconnect();
        }
      }
    }, 60_000);
  },
);
