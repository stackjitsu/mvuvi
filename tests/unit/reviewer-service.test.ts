import { describe, expect, it } from "vitest";
import { ReportService } from "../../src/server/application/reports/service";
import {
  MemoryPhotoStorage,
  MemoryReportRepository,
  REPORTER_A,
  makeRecord,
} from "./report-test-helpers";

const REVIEWER = "reviewer-a";
const REVIEW_KEY = "4a2d76b1-7ba3-4b94-bbb9-94b24717c8c2";

function serviceWithReport() {
  const repository = new MemoryReportRepository();
  const report = makeRecord({
    reporterId: REPORTER_A,
    classificationStatus: "needs_review",
  });
  repository.records.push(report);
  const service = new ReportService(repository, new MemoryPhotoStorage());
  return { repository, report, service };
}

describe("reviewer queue and human verification", () => {
  it("returns only reports awaiting attention in the attention queue", async () => {
    const repository = new MemoryReportRepository();
    const attention = makeRecord({
      classificationStatus: "needs_review",
    });
    const ready = makeRecord({
      classificationStatus: "result_ready",
    });
    repository.records.push(attention, ready);
    const service = new ReportService(repository, new MemoryPhotoStorage());

    const page = await service.reviewerQueue(null, null, "attention");

    expect(page.reports.map((report) => report.id)).toEqual([attention.id]);
  });

  it("records an append-only human decision without changing AI state", async () => {
    const { repository, report, service } = serviceWithReport();

    const result = await service.recordReview(REVIEWER, report.id, {
      decision: "verified",
      humanClassification: "waste",
      reason: "The photo shows plastic waste at the confirmed location.",
      idempotencyKey: REVIEW_KEY,
    });

    expect(result.idempotentReplay).toBe(false);
    expect(result.report.review.status).toBe("verified");
    expect(result.report.review.current?.reason).toContain("plastic waste");
    expect(result.report.classification.status).toBe("needs_review");
    expect(repository.records[0]?.classificationStatus).toBe("needs_review");

    await service.recordReview(REVIEWER, report.id, {
      decision: "rejected",
      humanClassification: null,
      reason: "A second review found insufficient evidence.",
      idempotencyKey: "7cfd7d14-baf3-48af-8241-c398285db8b7",
    });
    expect(repository.reviewHistory.get(report.id)).toHaveLength(2);
    expect(repository.records[0]?.currentReview?.decision).toBe("rejected");
  });

  it("replays the same review key and rejects changed review content", async () => {
    const { report, service } = serviceWithReport();
    const input = {
      decision: "rejected" as const,
      humanClassification: null,
      reason: "The photo does not show the claimed observation.",
      idempotencyKey: REVIEW_KEY,
    };

    await service.recordReview(REVIEWER, report.id, input);
    const replay = await service.recordReview(REVIEWER, report.id, input);
    expect(replay.idempotentReplay).toBe(true);

    await expect(
      service.recordReview(REVIEWER, report.id, {
        ...input,
        decision: "verified",
      }),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT", status: 409 });
  });

  it("binds review idempotency keys to the target report", async () => {
    const repository = new MemoryReportRepository();
    const first = makeRecord({ reporterId: REPORTER_A });
    const second = makeRecord({ reporterId: REPORTER_A });
    repository.records.push(first, second);
    const service = new ReportService(repository, new MemoryPhotoStorage());
    const review = {
      decision: "verified" as const,
      humanClassification: null,
      reason: "Evidence supports this report.",
      idempotencyKey: REVIEW_KEY,
    };

    await service.recordReview(REVIEWER, first.id, review);
    await expect(
      service.recordReview(REVIEWER, second.id, review),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT", status: 409 });
  });

  it("removes a reviewed report from the unreviewed and attention queues", async () => {
    const { report, service } = serviceWithReport();
    await service.recordReview(REVIEWER, report.id, {
      decision: "verified",
      humanClassification: "waste",
      reason: "Confirmed against the submitted photo.",
      idempotencyKey: REVIEW_KEY,
    });

    const unreviewed = await service.reviewerQueue(null, null, "unreviewed");
    const attention = await service.reviewerQueue(null, null, "attention");

    expect(unreviewed.reports).toHaveLength(0);
    expect(attention.reports).toHaveLength(0);
  });

  it("validates reviewer queue filters", async () => {
    const { service } = serviceWithReport();
    await expect(
      service.reviewerQueue(null, null, "unsupported"),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
