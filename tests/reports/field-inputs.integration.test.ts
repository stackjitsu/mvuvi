import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { describe, expect, it } from "vitest";
import { PrismaClient } from "../../src/generated/prisma/client";
import { prismaTransactionOptions } from "../../src/db/transaction-options";
import {
  PrismaFieldInputRepository,
  type PrismaFieldInputsClient,
} from "../../src/server/application/field-inputs/repository";
import { FieldInputService } from "../../src/server/application/field-inputs/service";
import {
  PrismaReportRepository,
  type PrismaReportsClient,
} from "../../src/server/application/reports/repository";
import { ReportService } from "../../src/server/application/reports/service";
import { MemoryPhotoStorage } from "../unit/report-test-helpers";

const runPostgresIntegration =
  process.env.RUN_POSTGRES_FIELD_INPUTS_INTEGRATION === "1";

describe.skipIf(!runPostgresIntegration)(
  "field input and review persistence on PostgreSQL",
  () => {
    it("persists private inputs, cent values, idempotency, ownership, and review history", async () => {
      const connectionString = process.env.DATABASE_URL_UNPOOLED;
      if (!connectionString) {
        throw new Error(
          "DATABASE_URL_UNPOOLED is required for the PostgreSQL field-input integration test.",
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
      const otherReporterId = randomUUID();
      const reviewerId = randomUUID();
      const identities = [
        {
          id: reporterId,
          name: `Mvuvi field-input test ${runId}`,
          email: `mvuvi-field-input-${runId}@example.test`,
          role: "reporter",
        },
        {
          id: otherReporterId,
          name: `Mvuvi other field-input test ${runId}`,
          email: `mvuvi-field-input-other-${runId}@example.test`,
          role: "reporter",
        },
        {
          id: reviewerId,
          name: `Mvuvi reviewer test ${runId}`,
          email: `mvuvi-reviewer-${runId}@example.test`,
          role: "reviewer",
        },
      ];
      const observationKey = randomUUID();
      const catchKey = randomUUID();
      const reportKey = randomUUID();
      const firstReviewKey = randomUUID();
      const secondReviewKey = randomUUID();
      const observationIdempotencyKeys = new Set<string>([observationKey]);
      const catchIdempotencyKeys = new Set<string>([catchKey]);
      const fieldInputs = new FieldInputService(
        new PrismaFieldInputRepository(
          async () => prisma as unknown as PrismaFieldInputsClient,
        ),
        new MemoryPhotoStorage(),
      );
      const reports = new ReportService(
        new PrismaReportRepository(
          async () => prisma as unknown as PrismaReportsClient,
        ),
        new MemoryPhotoStorage(),
      );

      try {
        const collisions = await prisma.user.findMany({
          where: {
            OR: identities.map(({ id, email }) => ({ id, email })),
          },
          select: { id: true },
        });
        if (collisions.length > 0) {
          throw new Error(
            "Generated PostgreSQL field-input test identity already exists; refusing to modify it.",
          );
        }
        await prisma.user.createMany({ data: identities });

        const observationInput = {
          observation: {
            kind: "pollution" as const,
            observedAt: new Date("2026-10-27T06:00:00.000Z"),
            latitude: -4.0435,
            longitude: 39.6682,
            locationSource: "manual_entry" as const,
            locationAccuracyMeters: null,
            description: `Integration observation ${runId}`,
            speciesName: null,
            severity: "high" as const,
          },
          photo: null,
          idempotencyKey: observationKey,
        };
        const observation = await fieldInputs.submitObservation(
          reporterId,
          observationInput,
        );
        expect(observation.idempotentReplay).toBe(false);
        expect(
          (await fieldInputs.submitObservation(reporterId, observationInput))
            .idempotentReplay,
        ).toBe(true);
        expect(
          await fieldInputs.listObservations(otherReporterId, null, null),
        ).toMatchObject({ records: [], nextCursor: null });
        expect(
          await new PrismaFieldInputRepository(
            async () => prisma as unknown as PrismaFieldInputsClient,
          ).findObservationOwned(otherReporterId, observation.observation.id),
        ).toBeNull();
        await expect(
          fieldInputs.submitObservation(reporterId, {
            ...observationInput,
            observation: {
              ...observationInput.observation,
              description: "Changed after replay key use",
            },
          }),
        ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT", status: 409 });

        const catchInput = {
          catchRecord: {
            occurredAt: new Date("2026-10-27T05:30:00.000Z"),
            speciesName: "Tuna",
            quantity: 12.5,
            unit: "kg",
            totalValueCents: 12_345_678_901,
            currency: "KES",
            fishingArea: "Nyali",
            notes: `Integration catch ${runId}`,
            latitude: null,
            longitude: null,
            locationSource: null,
            locationAccuracyMeters: null,
          },
          idempotencyKey: catchKey,
        };
        const catchResult = await fieldInputs.submitCatch(
          reporterId,
          catchInput,
        );
        expect(catchResult.catchRecord.totalValueCents).toBe(12_345_678_901);
        expect(
          (await fieldInputs.submitCatch(reporterId, catchInput))
            .idempotentReplay,
        ).toBe(true);
        expect(
          await fieldInputs.listCatches(otherReporterId, null, null),
        ).toMatchObject({ records: [], nextCursor: null });

        const report = await reports.submit(reporterId, {
          report: {
            observedAt: new Date("2026-10-27T05:00:00.000Z"),
            latitude: -4.0435,
            longitude: 39.6682,
            locationSource: "manual_entry",
            locationAccuracyMeters: null,
            description: `Review integration report ${runId}`,
          },
          photo: {
            bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]),
            mediaType: "image/jpeg",
          },
          idempotencyKey: reportKey,
        });
        const firstReview = await reports.recordReview(
          reviewerId,
          report.report.id,
          {
            decision: "verified",
            humanClassification: "waste",
            reason: "Confirmed against the submitted evidence.",
            idempotencyKey: firstReviewKey,
          },
        );
        const secondReview = await reports.recordReview(
          reviewerId,
          report.report.id,
          {
            decision: "rejected",
            humanClassification: null,
            reason: "A subsequent review found the evidence insufficient.",
            idempotencyKey: secondReviewKey,
          },
        );
        expect(firstReview.report.classification.status).toBe("queued");
        expect(secondReview.report.review.status).toBe("rejected");
        const reviewRows = await prisma.reportReview.findMany({
          where: { reportId: report.report.id },
          select: { reviewerId: true, decision: true, createdAt: true },
        });
        expect(reviewRows).toHaveLength(2);
        expect(reviewRows.map(({ reviewerId }) => reviewerId)).toEqual([
          reviewerId,
          reviewerId,
        ]);
        expect(reviewRows.map(({ decision }) => decision)).toEqual(
          expect.arrayContaining(["verified", "rejected"]),
        );
        expect(
          reviewRows.every(({ createdAt }) => createdAt instanceof Date),
        ).toBe(true);
        expect(
          await prisma.classificationJob.count({
            where: { reportId: report.report.id },
          }),
        ).toBe(1);
      } finally {
        const reporterIds = identities.map(({ id }) => id);
        const foundUsers = await prisma.user.findMany({
          where: { id: { in: reporterIds } },
          select: { id: true, email: true, name: true },
        });
        if (
          foundUsers.some((user) => {
            const expected = identities.find((item) => item.id === user.id);
            return (
              !expected ||
              expected.email !== user.email ||
              expected.name !== user.name
            );
          })
        ) {
          throw new Error(
            "Refusing to clean up a field-input integration user with a mismatched identity.",
          );
        }

        const observations = await prisma.fieldObservation.findMany({
          where: { reporterId: { in: reporterIds } },
          select: { id: true, reporterId: true, idempotencyKey: true },
        });
        if (
          observations.some(
            (item) =>
              item.reporterId !== reporterId ||
              !observationIdempotencyKeys.has(item.idempotencyKey),
          )
        ) {
          throw new Error(
            "Refusing to clean up field observations outside the generated test identity/key set.",
          );
        }
        await prisma.fieldObservation.deleteMany({
          where: { id: { in: observations.map(({ id }) => id) } },
        });

        const catches = await prisma.catchRecord.findMany({
          where: { reporterId: { in: reporterIds } },
          select: { id: true, reporterId: true, idempotencyKey: true },
        });
        if (
          catches.some(
            (item) =>
              item.reporterId !== reporterId ||
              !catchIdempotencyKeys.has(item.idempotencyKey),
          )
        ) {
          throw new Error(
            "Refusing to clean up catch records outside the generated test identity/key set.",
          );
        }
        await prisma.catchRecord.deleteMany({
          where: { id: { in: catches.map(({ id }) => id) } },
        });

        const reportsForCleanup = await prisma.report.findMany({
          where: { reporterId: { in: reporterIds } },
          select: { id: true, reporterId: true, idempotencyKey: true },
        });
        if (
          reportsForCleanup.some(
            (item) =>
              item.reporterId !== reporterId ||
              item.idempotencyKey !== reportKey,
          )
        ) {
          throw new Error(
            "Refusing to clean up reports outside the generated test identity/key set.",
          );
        }
        await prisma.report.deleteMany({
          where: { id: { in: reportsForCleanup.map(({ id }) => id) } },
        });

        for (const user of foundUsers) {
          const deleted = await prisma.user.deleteMany({
            where: {
              id: user.id,
              email: user.email,
              name: user.name,
            },
          });
          expect(deleted.count).toBe(1);
        }
        await prisma.$disconnect();
      }
    }, 60_000);
  },
);
