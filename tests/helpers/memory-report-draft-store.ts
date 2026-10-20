import {
  newUuidV4,
  type ReportDraft,
  type ReportDraftFields,
  type ReportDraftStore,
} from "../../src/features/reports/report-draft-storage";

export class MemoryReportDraftStore implements ReportDraftStore {
  readonly drafts = new Map<string, ReportDraft>();
  private activeReporter: string | null = null;

  async create(
    userId: string,
    fields: ReportDraftFields,
  ): Promise<ReportDraft> {
    const now = new Date().toISOString();
    const draft: ReportDraft = {
      schemaVersion: 1,
      userId,
      draftId: newUuidV4(),
      createdAt: now,
      updatedAt: now,
      ...fields,
      idempotencyKey: newUuidV4(),
    };
    await this.save(draft);
    return draft;
  }

  async list(userId: string): Promise<ReportDraft[]> {
    return [...this.drafts.values()].filter((draft) => draft.userId === userId);
  }

  async load(userId: string, draftId: string): Promise<ReportDraft | null> {
    return this.drafts.get(key(userId, draftId)) ?? null;
  }

  async save(draft: ReportDraft): Promise<void> {
    this.drafts.set(key(draft.userId, draft.draftId), structuredClone(draft));
  }

  async delete(userId: string, draftId: string): Promise<void> {
    this.drafts.delete(key(userId, draftId));
  }

  async deleteForUser(userId: string): Promise<void> {
    for (const [draftKey, draft] of this.drafts) {
      if (draft.userId === userId) this.drafts.delete(draftKey);
    }
  }

  async deleteForUserIfRemembered(userId: string): Promise<boolean> {
    if (this.activeReporter !== null && this.activeReporter !== userId) {
      return false;
    }
    await this.deleteForUser(userId);
    return true;
  }

  async rememberReporter(userId: string): Promise<void> {
    this.activeReporter = userId;
  }

  async rememberedReporter(): Promise<string | null> {
    return this.activeReporter;
  }

  async forgetReporter(userId: string): Promise<void> {
    if (this.activeReporter === userId) this.activeReporter = null;
  }
}

function key(userId: string, draftId: string): string {
  return `${userId}\u0000${draftId}`;
}
