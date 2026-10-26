import { describe, expect, it, vi } from "vitest";
import {
  ReportApiError,
  type ReportRecord,
  submitReport,
} from "../../src/features/reports/report-api";
import { submitSavedReportDraft } from "../../src/features/reports/report-draft-submission";
import {
  validateDraft,
  type ReportDraftFields,
} from "../../src/features/reports/report-draft-storage";
import { validateReportDraftFields } from "../../src/features/reports/report-draft-validation";
import {
  checkDraftsBeforeSignOut,
  signOutWithDraftDecision,
} from "../../src/features/reports/reporter-sign-out";
import { MemoryReportDraftStore } from "../helpers/memory-report-draft-store";

const REPORTER_A = "reporter-a-stable-id";
const REPORTER_B = "reporter-b-stable-id";

function fields(overrides: Partial<ReportDraftFields> = {}): ReportDraftFields {
  // Use a Blob rather than a File: persistence may structured-clone the photo,
  // and Node 22 (CI) clones File instances to plain Blob while Node 26 keeps
  // the subclass. A Blob survives both runtimes unchanged and matches the
  // stored draft shape.
  const photo = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], {
    type: "image/jpeg",
  });
  return {
    observedAt: "2026-10-18T10:20",
    latitude: "-4.05",
    longitude: "39.66",
    locationSource: "manual_entry",
    locationAccuracyMeters: null,
    confirmedLocation: true,
    description: "Plastic near the shore",
    photo,
    photoName: "shore.jpg",
    photoType: "image/jpeg",
    photoLastModified: 1_792_300_800_000,
    ...overrides,
  };
}

describe("reporter local drafts", () => {
  it("scopes save, list, load, and delete by stable reporter identity", async () => {
    const store = new MemoryReportDraftStore();
    const draftA = await store.create(REPORTER_A, fields());
    const draftB = await store.create(REPORTER_B, fields());

    expect(await store.list(REPORTER_A)).toEqual([draftA]);
    expect(await store.load(REPORTER_B, draftA.draftId)).toBeNull();
    expect(await store.load(REPORTER_B, draftB.draftId)).toEqual(draftB);

    const edited = { ...draftA, description: "Edited offline" };
    await store.save(edited);
    expect((await store.load(REPORTER_A, draftA.draftId))?.description).toBe(
      "Edited offline",
    );

    await store.delete(REPORTER_A, draftA.draftId);
    expect(await store.list(REPORTER_A)).toEqual([]);
    expect(await store.list(REPORTER_B)).toEqual([draftB]);
  });

  it("rejects drafts with unsupported schema versions and account mismatches", async () => {
    const store = new MemoryReportDraftStore();
    const draft = await store.create(REPORTER_A, fields());

    expect(() => validateDraft({ ...draft, schemaVersion: 2 })).toThrow(
      /invalid or belongs to a different reporter/,
    );
    expect(() => validateDraft(draft, REPORTER_B)).toThrow(
      /invalid or belongs to a different reporter/,
    );
  });

  it("migrates old local drafts to manual location provenance and preserves GPS metadata", async () => {
    const store = new MemoryReportDraftStore();
    const manualDraft = await store.create(REPORTER_A, fields());
    const oldDraft = { ...manualDraft } as Record<string, unknown>;
    delete oldDraft.locationSource;
    delete oldDraft.locationAccuracyMeters;
    expect(validateDraft(oldDraft).locationSource).toBe("manual_entry");
    expect(validateDraft(oldDraft).locationAccuracyMeters).toBeNull();

    const gpsDraft = await store.create(
      REPORTER_A,
      fields({
        locationSource: "browser_geolocation",
        locationAccuracyMeters: 18.4,
      }),
    );
    expect(await store.load(REPORTER_A, gpsDraft.draftId)).toMatchObject({
      locationSource: "browser_geolocation",
      locationAccuracyMeters: 18.4,
    });
  });

  it("does not submit validation failures and leaves the incomplete draft intact", async () => {
    const store = new MemoryReportDraftStore();
    const draft = await store.create(
      REPORTER_A,
      fields({
        photo: null,
        photoName: null,
        photoType: null,
        photoLastModified: null,
      }),
    );
    const errors = validateReportDraftFields({
      photo: null,
      observedAt: draft.observedAt,
      latitude: draft.latitude,
      longitude: draft.longitude,
      confirmedLocation: draft.confirmedLocation,
      description: draft.description,
    });

    expect(errors.photo).toMatch(/Choose one/);
    expect(await store.load(REPORTER_A, draft.draftId)).toEqual(draft);
  });

  it("preserves the same idempotency key after an ambiguous failure, then deletes only the accepted draft", async () => {
    const store = new MemoryReportDraftStore();
    const draft = await store.create(REPORTER_A, fields());
    const otherDraft = await store.create(
      REPORTER_A,
      fields({ description: "Keep me" }),
    );
    const otherAccountDraft = await store.create(REPORTER_B, fields());
    const keys: string[] = [];
    let attempts = 0;
    const submit = vi.fn(
      async ({ idempotencyKey }: Parameters<typeof submitReport>[0]) => {
        attempts += 1;
        keys.push(idempotencyKey);
        if (attempts === 1) throw new Error("response connection was lost");
        return { id: "accepted-report" } satisfies ReportRecord;
      },
    );

    await expect(submitSavedReportDraft(draft, store, submit)).rejects.toThrow(
      "response connection was lost",
    );
    expect(await store.load(REPORTER_A, draft.draftId)).toEqual(draft);

    const accepted = await submitSavedReportDraft(draft, store, submit);
    expect(accepted.id).toBe("accepted-report");
    expect(keys).toEqual([draft.idempotencyKey, draft.idempotencyKey]);
    expect(await store.load(REPORTER_A, draft.draftId)).toBeNull();
    expect(await store.load(REPORTER_A, otherDraft.draftId)).toEqual(
      otherDraft,
    );
    expect(await store.load(REPORTER_B, otherAccountDraft.draftId)).toEqual(
      otherAccountDraft,
    );
  });

  it("keeps drafts after an upload validation error", async () => {
    const store = new MemoryReportDraftStore();
    const draft = await store.create(REPORTER_A, fields());
    const uploadFailure = new ReportApiError("Photo is too large", 413);
    const submit = vi.fn(async () => {
      throw uploadFailure;
    });

    await expect(submitSavedReportDraft(draft, store, submit)).rejects.toBe(
      uploadFailure,
    );
    expect(await store.load(REPORTER_A, draft.draftId)).toEqual(draft);
  });

  it("keeps the session and all drafts when sign-out is cancelled", async () => {
    const store = new MemoryReportDraftStore();
    const draftA = await store.create(REPORTER_A, fields());
    const draftB = await store.create(REPORTER_B, fields());
    await store.rememberReporter(REPORTER_A);
    const signOut = vi.fn(async () => true);

    const result = await signOutWithDraftDecision({
      userId: REPORTER_A,
      choice: "cancel",
      store,
      signOut,
    });

    expect(result).toEqual({ cancelled: true, signedOut: false });
    expect(signOut).not.toHaveBeenCalled();
    expect(await store.list(REPORTER_A)).toEqual([draftA]);
    expect(await store.list(REPORTER_B)).toEqual([draftB]);
    expect(await store.rememberedReporter()).toBe(REPORTER_A);
  });

  it("discards only the signing-out reporter's drafts after confirmation", async () => {
    const store = new MemoryReportDraftStore();
    await store.create(REPORTER_A, fields());
    const otherAccountDraft = await store.create(REPORTER_B, fields());
    await store.rememberReporter(REPORTER_A);
    const signOut = vi.fn(async () => true);

    const result = await signOutWithDraftDecision({
      userId: REPORTER_A,
      choice: "discard",
      store,
      signOut,
    });

    expect(result).toEqual({ cancelled: false, signedOut: true });
    expect(signOut).toHaveBeenCalledOnce();
    expect(await store.list(REPORTER_A)).toEqual([]);
    expect(await store.list(REPORTER_B)).toEqual([otherAccountDraft]);
    expect(await store.rememberedReporter()).toBeNull();
  });

  it("does not discard drafts or sign out when this tab has a stale reporter", async () => {
    const store = new MemoryReportDraftStore();
    const draftA = await store.create(REPORTER_A, fields());
    const draftB = await store.create(REPORTER_B, fields());
    await store.rememberReporter(REPORTER_B);
    const signOut = vi.fn(async () => true);

    const result = await signOutWithDraftDecision({
      userId: REPORTER_A,
      choice: "discard",
      store,
      signOut,
    });

    expect(result).toEqual({
      cancelled: false,
      signedOut: false,
      accountChanged: true,
    });
    expect(signOut).not.toHaveBeenCalled();
    expect(await store.list(REPORTER_A)).toEqual([draftA]);
    expect(await store.list(REPORTER_B)).toEqual([draftB]);
    expect(await store.rememberedReporter()).toBe(REPORTER_B);
  });

  it("does not inspect drafts for sign-out when the remembered reporter changed", async () => {
    const store = new MemoryReportDraftStore();
    await store.create(REPORTER_A, fields());
    await store.create(REPORTER_B, fields());
    await store.rememberReporter(REPORTER_B);
    const list = vi.spyOn(store, "list");

    const result = await checkDraftsBeforeSignOut(REPORTER_A, store);

    expect(result).toEqual({ accountChanged: true });
    expect(list).not.toHaveBeenCalled();
    expect(await store.list(REPORTER_A)).toHaveLength(1);
    expect(await store.list(REPORTER_B)).toHaveLength(1);
  });

  it("rechecks the remembered identity atomically before deleting drafts", async () => {
    const store = new MemoryReportDraftStore();
    const draftA = await store.create(REPORTER_A, fields());
    const draftB = await store.create(REPORTER_B, fields());
    await store.rememberReporter(REPORTER_A);
    const deleteIfRemembered = store.deleteForUserIfRemembered.bind(store);
    vi.spyOn(store, "deleteForUserIfRemembered").mockImplementation(
      async (userId) => {
        await store.rememberReporter(REPORTER_B);
        return deleteIfRemembered(userId);
      },
    );
    const signOut = vi.fn(async () => true);

    const result = await signOutWithDraftDecision({
      userId: REPORTER_A,
      choice: "discard",
      store,
      signOut,
    });

    expect(result).toEqual({
      cancelled: false,
      signedOut: false,
      accountChanged: true,
    });
    expect(signOut).not.toHaveBeenCalled();
    expect(await store.list(REPORTER_A)).toEqual([draftA]);
    expect(await store.list(REPORTER_B)).toEqual([draftB]);
  });

  it("does not submit a draft if the account changes while it is being prepared", async () => {
    const store = new MemoryReportDraftStore();
    const draft = await store.create(REPORTER_A, fields());
    const saveDraft = store.save.bind(store);
    let accountCurrent = true;
    vi.spyOn(store, "save").mockImplementation(async (record) => {
      await saveDraft(record);
      accountCurrent = false;
    });
    const submit = vi.fn(async () => ({ id: "unexpected" }) as ReportRecord);

    await expect(
      submitSavedReportDraft(draft, store, submit, () => accountCurrent),
    ).rejects.toThrow("reporter account changed");

    expect(submit).not.toHaveBeenCalled();
    expect(await store.load(REPORTER_A, draft.draftId)).toEqual(draft);
  });
});
