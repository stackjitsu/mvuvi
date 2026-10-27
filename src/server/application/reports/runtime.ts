import { getReporterIdentity } from "@/server/auth/reporter-identity";
import { getReviewerIdentity } from "@/server/auth/reviewer-identity";
import { getReportViewerIdentity } from "./access";
import type { PhotoStorage, StoredPhoto } from "./photo-storage";
import { getRuntimePhotoStorage } from "./photo-storage";
import { PrismaReportRepository } from "./repository";
import { ReportService } from "./service";
import type { PhotoInput } from "./types";
import { createReportApi } from "./http";
import { createReviewerApi } from "./reviewer-http";

const storage: PhotoStorage = {
  write(photo: PhotoInput): Promise<string> {
    return getRuntimePhotoStorage().write(photo);
  },
  read(storageKey: string): Promise<StoredPhoto | null> {
    return getRuntimePhotoStorage().read(storageKey);
  },
  delete(storageKey: string): Promise<void> {
    return getRuntimePhotoStorage().delete(storageKey);
  },
};

const reportService = new ReportService(new PrismaReportRepository(), storage);

export const reportApi = createReportApi({
  identity: getReporterIdentity,
  viewerIdentity: getReportViewerIdentity,
  service: reportService,
});

export const reviewerApi = createReviewerApi({
  identity: getReviewerIdentity,
  service: reportService,
});
