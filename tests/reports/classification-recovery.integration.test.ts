import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { describe, expect, it } from "vitest";
import { PrismaClient } from "../../src/generated/prisma/client";
import { prismaTransactionOptions } from "../../src/db/transaction-options";
import {
  PrismaClassificationJobStore,
  type ClassificationCompletion,
  type PrismaClassificationClient,
} from "../../src/server/application/reports/classification-jobs";
import {
  PrismaReportRepository,
  type PrismaReportsClient,
} from "../../src/server/application/reports/repository";
import { ReportService } from "../../src/server/application/reports/service";
import { MemoryPhotoStorage } from "../unit/report-test-helpers";

const runPostgresIntegration =
  process.env.RUN_POSTGRES_CLASSIFICATION_INTEGRATION === "1";

describe.skipIf(!runPostgresIntegration)(
  "classification stale-claim recovery on PostgreSQL",
  () => {
    it("requeues lease-expired claims with the real store, fences stale completions, and never resurrects permanent failures", async () => {
      const connectionString = process.env.DATABASE_URL_UNPOOLED;

      if (!connectionString) {
        throw new Error(
          "DATABASE_URL_UNPOOLED is required for the PostgreSQL classification integration test.",
        );
      }

      const prisma = new PrismaClient({
        transactionOptions: prismaTransactionOptions,
        adapter: new PrismaPg({
          connectionString,
          connectionTimeoutMillis: 5_000,
          max: 2,
        }),
      });
      const runId = randomUUID();
      const reporterId = randomUUID();
      const reporterName = `Mvuvi PostgreSQL classification recovery test ${runId}`;
      const reporterEmail = `mvuvi-postgres-classification-recovery-${runId}@example.test`;
      const baseTime = Date.parse("2026-10-20T12:00:00.000Z");
      const at = (offsetMs: number): Date => new Date(baseTime + offsetMs);

      const inputs = [randomUUID(), randomUUID(), randomUUID()].map(
        (idempotencyKey, index) => ({
          report: {
            observedAt: at(-3_600_000),
            latitude: -4.0435,
            longitude: 39.6682,
            locationSource: "manual_entry" as const,
            locationAccuracyMeters: null,
            description: `PostgreSQL classification recovery ${runId} report ${index}`,
          },
          photo: {
            bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, index]),
            mediaType: "image/jpeg" as const,
          },
          idempotencyKey,
        }),
      );
      const generatedKeys: Set<string> = new Set(
        inputs.map((input) => input.idempotencyKey),
      );
      const reportIds: string[] = [];
      const jobIds: string[] = [];

      const repository = new PrismaReportRepository(
        async () => prisma as unknown as PrismaReportsClient,
      );
      const service = new ReportService(repository, new MemoryPhotoStorage());
      const store = new PrismaClassificationJobStore(
        async () => prisma as unknown as PrismaClassificationClient,
        1_000,
      );

      const completion: ClassificationCompletion = {
        outcome: "completed",
        result: {
          contractVersion: "1",
          outcome: "completed",
          labels: [],
          model: {
            id: "mvuvi-v3-waste-ft",
            name: "integration-fixture",
            version: "v1",
          },
          processedAt: at(0).toISOString(),
          durationMs: 5,
        },
        contractVersion: "1",
        modelId: "mvuvi-v3-waste-ft",
        modelVersion: "v1",
        durationMs: 5,
      };

      try {
        const identityCollision = await prisma.user.findFirst({
          where: { OR: [{ id: reporterId }, { email: reporterEmail }] },
          select: { id: true },
        });
        if (identityCollision) {
          throw new Error(
            "Generated PostgreSQL classification recovery test identity already exists; refusing to modify it.",
          );
        }
        await prisma.user.create({
          data: { id: reporterId, name: reporterName, email: reporterEmail },
        });

        // A worker claims the job, then dies. Nothing else completes the
        // attempt, so the job stays "processing" inside the lease window.
        const recoveredReport = await service.submit(reporterId, inputs[0]!);
        reportIds.push(recoveredReport.report.id);
        const interruptedClaim = await store.claimNext(at(0));
        expect(interruptedClaim?.reportId).toBe(recoveredReport.report.id);
        jobIds.push(interruptedClaim!.jobId);
        expect(interruptedClaim).toMatchObject({
          attemptNumber: 1,
          attemptInBudget: 1,
        });

        // A claim still inside its lease never requeues and never claims.
        await expect(store.claimNext(at(700))).resolves.toBeNull();
        expect(
          await prisma.classificationJob.findUnique({
            where: { reportId: recoveredReport.report.id },
            select: { status: true, attempts: true },
          }),
        ).toMatchObject({ status: "processing", attempts: 1 });

        // After the lease expires, the resumed worker requeues the
        // interrupted claim and immediately claims it again as attempt 2.
        const resumedClaim = await store.claimNext(at(2_000));
        expect(resumedClaim).toMatchObject({
          jobId: interruptedClaim!.jobId,
          attemptNumber: 2,
          attemptInBudget: 2,
        });
        expect(
          await prisma.classificationJob.findUnique({
            where: { reportId: recoveredReport.report.id },
          }),
        ).toMatchObject({
          status: "processing",
          attempts: 2,
          attemptStartedAt: at(2_000),
        });

        const recoveryAttempts = await prisma.classificationAttempt.findMany({
          where: { jobId: interruptedClaim!.jobId },
          orderBy: { attemptNumber: "asc" },
        });
        expect(recoveryAttempts).toHaveLength(2);
        expect(recoveryAttempts[0]).toMatchObject({
          attemptNumber: 1,
          startedAt: at(0),
          finishedAt: null,
          errorCode: "CLAIM_LEASE_EXPIRED",
        });
        expect(recoveryAttempts[1]).toMatchObject({
          attemptNumber: 2,
          startedAt: at(2_000),
          finishedAt: null,
          errorCode: null,
        });

        // The interrupted claim's terminal writes are fenced by its budget
        // counter and the requeued status, so they change nothing; the
        // interrupted attempt row keeps its marking.
        await store.complete(
          interruptedClaim!.jobId,
          1,
          1,
          completion,
          at(2_200),
        );
        expect(
          await prisma.classificationJob.findUnique({
            where: { reportId: recoveredReport.report.id },
            select: { status: true, attempts: true, completedAt: true },
          }),
        ).toMatchObject({ status: "processing", attempts: 2 });
        expect(recoveryAttempts[0]).toMatchObject({
          finishedAt: null,
          errorCode: "CLAIM_LEASE_EXPIRED",
        });

        // The resumed claim finalizes normally.
        await store.complete(
          interruptedClaim!.jobId,
          2,
          2,
          completion,
          at(2_500),
        );
        expect(
          await prisma.classificationJob.findUnique({
            where: { reportId: recoveredReport.report.id },
            select: { status: true, attempts: true },
          }),
        ).toMatchObject({ status: "result_ready", attempts: 2 });

        // A duplicate requeue from a racing worker is a safe no-op: the job
        // is already queued, so recovery matches nothing and the resumed
        // claim happens exactly once.
        const duplicate = await service.submit(reporterId, inputs[1]!);
        reportIds.push(duplicate.report.id);
        const duplicateClaim = await store.claimNext(at(3_000));
        expect(duplicateClaim?.reportId).toBe(duplicate.report.id);
        jobIds.push(duplicateClaim!.jobId);
        await prisma.classificationJob.updateMany({
          where: { id: duplicateClaim!.jobId, status: "processing" },
          data: { status: "queued", attemptStartedAt: null },
        });
        const reclaimed = await store.claimNext(at(4_000));
        expect(reclaimed).toMatchObject({
          jobId: duplicateClaim!.jobId,
          attemptNumber: 2,
          attemptInBudget: 2,
        });
        expect(
          await prisma.classificationAttempt.count({
            where: { jobId: duplicateClaim!.jobId },
          }),
        ).toBe(2);

        // Finish the resumed claim so no unrelated queued work remains when
        // the permanent-failure assertion runs below.
        await store.complete(
          duplicateClaim!.jobId,
          2,
          2,
          completion,
          at(4_500),
        );
        expect(
          await prisma.classificationJob.findUnique({
            where: { reportId: duplicate.report.id },
            select: { status: true, attempts: true },
          }),
        ).toMatchObject({ status: "result_ready", attempts: 2 });

        // A permanent failure is terminal: recovery leaves it failed, and the
        // manual retry path keeps its history while resetting the budget.
        const permanent = await service.submit(reporterId, inputs[2]!);
        reportIds.push(permanent.report.id);
        const permanentClaim = await store.claimNext(at(5_000));
        expect(permanentClaim?.reportId).toBe(permanent.report.id);
        jobIds.push(permanentClaim!.jobId);
        await store.fail(
          permanentClaim!.jobId,
          1,
          1,
          {
            code: "INVALID_IMAGE",
            message: "Rejected by the fixture.",
            retryable: false,
            durationMs: 5,
            retryAt: null,
          },
          at(6_010),
        );
        await expect(store.claimNext(at(30_000))).resolves.toBeNull();
        expect(
          await prisma.classificationJob.findUnique({
            where: { reportId: permanent.report.id },
            select: { status: true, attempts: true },
          }),
        ).toMatchObject({ status: "failed", attempts: 1 });

        await expect(store.requeueFailed(permanent.report.id)).resolves.toBe(
          true,
        );
        const manualRetryClaim = await store.claimNext(at(31_000));
        expect(manualRetryClaim).toMatchObject({
          jobId: permanentClaim!.jobId,
          attemptNumber: 2,
          attemptInBudget: 1,
        });
      } finally {
        try {
          const generatedUsers = await prisma.user.findMany({
            where: { id: reporterId },
            select: { id: true, email: true, name: true },
          });
          if (
            generatedUsers.some(
              (user) =>
                user.email !== reporterEmail || user.name !== reporterName,
            )
          ) {
            throw new Error(
              "Refusing to clean up a PostgreSQL classification recovery user outside the generated identity set.",
            );
          }

          const ownedReports = await prisma.report.findMany({
            where: { reporterId },
            select: { id: true, idempotencyKey: true },
          });
          if (
            ownedReports.some(
              (report) => !generatedKeys.has(report.idempotencyKey),
            )
          ) {
            throw new Error(
              "Refusing to clean up PostgreSQL classification rows outside the generated idempotency-key set.",
            );
          }

          const deletedReports = await prisma.report.deleteMany({
            where: {
              id: { in: ownedReports.map((report) => report.id) },
              reporterId,
            },
          });
          expect(deletedReports.count).toBe(reportIds.length);
          expect(
            await prisma.classificationJob.count({
              where: {
                reportId: { in: ownedReports.map((report) => report.id) },
              },
            }),
          ).toBe(0);
          expect(
            await prisma.classificationAttempt.count({
              where: { jobId: { in: jobIds } },
            }),
          ).toBe(0);

          const deletedUser = await prisma.user.deleteMany({
            where: { id: reporterId, email: reporterEmail },
          });
          expect(deletedUser.count).toBe(1);
        } finally {
          await prisma.$disconnect();
        }
      }
    }, 60_000);
  },
);
