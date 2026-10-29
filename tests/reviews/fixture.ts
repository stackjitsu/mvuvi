import { MemoryReviewRepository } from "../../src/server/application/reviews/repository";
import {
  ReviewService,
  type ReviewReadStore,
} from "../../src/server/application/reviews/service";
import { ReportService } from "../../src/server/application/reports/service";
import {
  makeRecord,
  MemoryPhotoStorage,
  MemoryReportRepository,
  validPhoto,
} from "../unit/report-test-helpers";
export async function reviewFixture(
  owner = "reporter-a",
  reviewer = "reviewer",
) {
  const reports = new MemoryReportRepository();
  const photos = new MemoryPhotoStorage();
  const repository = new MemoryReviewRepository();
  const report = makeRecord({
    reporterId: owner,
    photoStorageKey: await photos.write(validPhoto),
    classificationStatus: "failed",
  });
  reports.records.push(report);
  repository.reports.add(report.id);
  repository.users.set(reviewer, { role: "reviewer", verified: true });
  const reads: ReviewReadStore = {
    async queue(query) {
      const items = [];
      for (const row of reports.records) {
        const summary = await repository.summary(row.id);
        if (query.state !== "all" && summary.state !== query.state) continue;
        const submittedAt = row.submittedAt.toISOString();
        if (
          query.after &&
          (submittedAt < query.after.submittedAt ||
            (submittedAt === query.after.submittedAt &&
              row.id <= query.after.id))
        )
          continue;
        items.push({ id: row.id, submittedAt });
      }
      return items
        .sort(
          (a, b) =>
            a.submittedAt.localeCompare(b.submittedAt) ||
            a.id.localeCompare(b.id),
        )
        .slice(0, query.limit + 1);
    },
    history: (id, query) =>
      repository.history(id, query.after, query.limit + 1),
    attempts: async () => [],
  };
  const service = new ReviewService(
    repository,
    reads,
    new ReportService(reports, photos),
  );
  return {
    repository,
    service,
    reports,
    photos,
    report,
    actor: { userId: reviewer, role: "reviewer" as const },
  };
}
