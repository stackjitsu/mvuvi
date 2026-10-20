import type { ReportDraft, ReportDraftStore } from "./report-draft-storage";
import { rememberedReporterConflicts } from "./reporter-account-scope";

export type DraftSignOutChoice = "cancel" | "discard";

export async function checkDraftsBeforeSignOut(
  userId: string,
  store: ReportDraftStore,
): Promise<
  { accountChanged: true } | { accountChanged: false; drafts: ReportDraft[] }
> {
  if (rememberedReporterConflicts(userId, await store.rememberedReporter())) {
    return { accountChanged: true };
  }
  return { accountChanged: false, drafts: await store.list(userId) };
}

export async function signOutWithDraftDecision({
  userId,
  choice,
  store,
  signOut,
}: {
  userId: string;
  choice: DraftSignOutChoice;
  store: ReportDraftStore;
  signOut: () => Promise<boolean>;
}): Promise<
  | { cancelled: true; signedOut: false }
  | { cancelled: false; signedOut: boolean }
  | { cancelled: false; signedOut: false; accountChanged: true }
> {
  if (choice === "cancel") {
    return { cancelled: true, signedOut: false };
  }

  if (rememberedReporterConflicts(userId, await store.rememberedReporter())) {
    return { cancelled: false, signedOut: false, accountChanged: true };
  }

  if (!(await store.deleteForUserIfRemembered(userId))) {
    return { cancelled: false, signedOut: false, accountChanged: true };
  }
  if (rememberedReporterConflicts(userId, await store.rememberedReporter())) {
    return { cancelled: false, signedOut: false, accountChanged: true };
  }

  const signedOut = await signOut();
  if (signedOut) await store.forgetReporter(userId);
  return { cancelled: false, signedOut };
}
