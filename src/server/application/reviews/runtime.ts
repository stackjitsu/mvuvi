import { getReviewerIdentity } from "../../auth/reviewer-identity";
import { getReporterIdentity } from "../../auth/reporter-identity";
import { getRuntimePhotoStorage } from "../reports/photo-storage";
import { PrismaReportRepository } from "../reports/repository";
import { ReportService } from "../reports/service";
import { createReviewApi } from "./http";
import { PostgresReviewRepository, reviewPool } from "./postgres";
import { PostgresReviewReadStore, ReviewService } from "./service";

const reports = new ReportService(new PrismaReportRepository(), {
  write: (photo) => getRuntimePhotoStorage().write(photo),
  read: (key) => getRuntimePhotoStorage().read(key),
  delete: (key) => getRuntimePhotoStorage().delete(key),
});
export const reviewApi = createReviewApi({
  identity: getReviewerIdentity,
  reporterIdentity: getReporterIdentity,
  service: new ReviewService(
    new PostgresReviewRepository(),
    new PostgresReviewReadStore(reviewPool),
    reports,
  ),
  origin: () => {
    const origin = process.env.BETTER_AUTH_URL;
    if (!origin) return ""; // fail closed, never trust forwarded/request host
    return origin;
  },
});
