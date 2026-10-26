import { submitReport, type ReportRecord } from "./report-api";
import type { ReportDraft, ReportDraftStore } from "./report-draft-storage";

type SubmitReport = typeof submitReport;

export async function submitSavedReportDraft(
  draft: ReportDraft,
  store: ReportDraftStore,
  submit: SubmitReport = submitReport,
  canSubmit: () => boolean = () => true,
): Promise<ReportRecord> {
  if (!canSubmit()) {
    throw new Error("The reporter account changed before this draft was sent.");
  }
  if (!draft.photo || !draft.photoName) {
    throw new Error("Choose a photo before submitting this draft.");
  }

  // Persist the exact key and payload before the request. If the response is
  // lost, re-opening this draft retries the same idempotent request.
  await store.save(draft);
  if (!canSubmit()) {
    throw new Error("The reporter account changed before this draft was sent.");
  }
  const photo = new File([draft.photo], draft.photoName, {
    type: draft.photoType ?? draft.photo.type,
    lastModified: draft.photoLastModified ?? Date.now(),
  });
  const report = {
    observedAt: new Date(draft.observedAt).toISOString(),
    location: {
      latitude: Number(draft.latitude),
      longitude: Number(draft.longitude),
      confirmed: true as const,
      source: draft.locationSource,
      accuracyMeters: draft.locationAccuracyMeters,
    },
    ...(draft.description.trim() ? { description: draft.description } : {}),
  };

  const result = await submit({
    report,
    photo,
    idempotencyKey: draft.idempotencyKey,
  });

  if (canSubmit()) await store.delete(draft.userId, draft.draftId);
  return result;
}
