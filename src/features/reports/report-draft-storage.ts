import { notifyReporterAccountChanged } from "./reporter-account-changes";
import { rememberedReporterConflicts } from "./reporter-account-scope";

const DATABASE_NAME = "mvuvi-reporter-drafts";
const DATABASE_VERSION = 1;
const DRAFTS_STORE = "drafts";
const SETTINGS_STORE = "settings";
const USER_INDEX = "by-user";
const ACTIVE_REPORTER_KEY = "active-reporter";
const DRAFT_SCHEMA_VERSION = 1;

export type ReportLocationSource = "manual_entry" | "browser_geolocation";

export type ReportDraft = {
  schemaVersion: 1;
  userId: string;
  draftId: string;
  createdAt: string;
  updatedAt: string;
  observedAt: string;
  latitude: string;
  longitude: string;
  locationSource: ReportLocationSource;
  locationAccuracyMeters: number | null;
  confirmedLocation: boolean;
  description: string;
  photo: Blob | null;
  photoName: string | null;
  photoType: string | null;
  photoLastModified: number | null;
  idempotencyKey: string;
};

export type ReportDraftFields = Pick<
  ReportDraft,
  | "observedAt"
  | "latitude"
  | "longitude"
  | "locationSource"
  | "locationAccuracyMeters"
  | "confirmedLocation"
  | "description"
  | "photo"
  | "photoName"
  | "photoType"
  | "photoLastModified"
>;

export interface ReportDraftStore {
  create(userId: string, fields: ReportDraftFields): Promise<ReportDraft>;
  list(userId: string): Promise<ReportDraft[]>;
  load(userId: string, draftId: string): Promise<ReportDraft | null>;
  save(draft: ReportDraft): Promise<void>;
  delete(userId: string, draftId: string): Promise<void>;
  deleteForUser(userId: string): Promise<void>;
  deleteForUserIfRemembered(userId: string): Promise<boolean>;
  rememberReporter(userId: string): Promise<void>;
  rememberedReporter(): Promise<string | null>;
  forgetReporter(userId: string): Promise<void>;
}

export class ReportDraftStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ReportDraftStorageError";
  }
}

export class IndexedDbReportDraftStore implements ReportDraftStore {
  private database: Promise<IDBDatabase> | null = null;

  async create(
    userId: string,
    fields: ReportDraftFields,
  ): Promise<ReportDraft> {
    assertUserId(userId);
    const now = new Date().toISOString();
    const draft: ReportDraft = {
      schemaVersion: DRAFT_SCHEMA_VERSION,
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
    assertUserId(userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(DRAFTS_STORE, "readonly");
    const complete = transactionDone(transaction);
    const [records] = await Promise.all([
      requestValue(
        transaction
          .objectStore(DRAFTS_STORE)
          .index(USER_INDEX)
          .getAll(IDBKeyRange.only(userId)),
      ).catch((error: unknown) => {
        throw storageFailure("Could not read local drafts.", error);
      }),
      complete.catch((error: unknown) => {
        throw storageFailure("Could not read local drafts.", error);
      }),
    ]);

    return records.map((record: unknown) => validateDraft(record, userId));
  }

  async load(userId: string, draftId: string): Promise<ReportDraft | null> {
    assertUserId(userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(DRAFTS_STORE, "readonly");
    const complete = transactionDone(transaction);
    const [record] = await Promise.all([
      requestValue(
        transaction.objectStore(DRAFTS_STORE).get([userId, draftId]),
      ).catch((error: unknown) => {
        throw storageFailure("Could not open this local draft.", error);
      }),
      complete.catch((error: unknown) => {
        throw storageFailure("Could not open this local draft.", error);
      }),
    ]);
    return record === undefined ? null : validateDraft(record, userId);
  }

  async save(draft: ReportDraft): Promise<void> {
    const validDraft = validateDraft(draft, draft.userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(DRAFTS_STORE, "readwrite");
    const complete = transactionDone(transaction);
    try {
      transaction.objectStore(DRAFTS_STORE).put({
        ...validDraft,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      throw storageFailure("Could not save this local draft.", error);
    }
    await complete.catch((error: unknown) => {
      throw storageFailure("Could not save this local draft.", error);
    });
  }

  async delete(userId: string, draftId: string): Promise<void> {
    assertUserId(userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(DRAFTS_STORE, "readwrite");
    const complete = transactionDone(transaction);
    try {
      transaction.objectStore(DRAFTS_STORE).delete([userId, draftId]);
    } catch (error) {
      throw storageFailure("Could not remove this local draft.", error);
    }
    await complete.catch((error: unknown) => {
      throw storageFailure("Could not remove this local draft.", error);
    });
  }

  async deleteForUser(userId: string): Promise<void> {
    assertUserId(userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(DRAFTS_STORE, "readwrite");
    const complete = transactionDone(transaction);
    const store = transaction.objectStore(DRAFTS_STORE);
    const cursorRequest = store
      .index(USER_INDEX)
      .openKeyCursor(IDBKeyRange.only(userId));
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      try {
        store.delete(cursor.primaryKey);
        cursor.continue();
      } catch {
        transaction.abort();
      }
    };
    await complete.catch((error: unknown) => {
      throw storageFailure(
        "Could not remove this account's local drafts.",
        error,
      );
    });
  }

  async deleteForUserIfRemembered(userId: string): Promise<boolean> {
    assertUserId(userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(
      [DRAFTS_STORE, SETTINGS_STORE],
      "readwrite",
    );
    const complete = transactionDone(transaction);
    const settings = transaction.objectStore(SETTINGS_STORE);
    const drafts = transaction.objectStore(DRAFTS_STORE);
    const reporterRequest = settings.get(ACTIVE_REPORTER_KEY);
    let deleted = false;
    reporterRequest.onsuccess = () => {
      const rememberedReporterId =
        isRecord(reporterRequest.result) &&
        typeof reporterRequest.result.userId === "string"
          ? reporterRequest.result.userId
          : null;
      if (rememberedReporterConflicts(userId, rememberedReporterId)) return;

      deleted = true;
      const cursorRequest = drafts
        .index(USER_INDEX)
        .openKeyCursor(IDBKeyRange.only(userId));
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (!cursor) return;
        try {
          drafts.delete(cursor.primaryKey);
          cursor.continue();
        } catch {
          transaction.abort();
        }
      };
    };
    await complete.catch((error: unknown) => {
      throw storageFailure(
        "Could not safely remove this account's local drafts.",
        error,
      );
    });
    return deleted;
  }

  async rememberReporter(userId: string): Promise<void> {
    assertUserId(userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(SETTINGS_STORE, "readwrite");
    const complete = transactionDone(transaction);
    const store = transaction.objectStore(SETTINGS_STORE);
    const request = store.get(ACTIVE_REPORTER_KEY);
    let changed = false;
    request.onsuccess = () => {
      if (isRecord(request.result) && request.result.userId === userId) return;
      changed = true;
      store.put({ key: ACTIVE_REPORTER_KEY, userId });
    };
    await complete.catch((error: unknown) => {
      throw storageFailure(
        "Could not remember the reporter account locally.",
        error,
      );
    });
    if (changed) notifyReporterAccountChanged();
  }

  async rememberedReporter(): Promise<string | null> {
    const database = await this.openDatabase();
    const transaction = database.transaction(SETTINGS_STORE, "readonly");
    const complete = transactionDone(transaction);
    const [record] = await Promise.all([
      requestValue(
        transaction.objectStore(SETTINGS_STORE).get(ACTIVE_REPORTER_KEY),
      ).catch((error: unknown) => {
        throw storageFailure(
          "Could not read the local reporter account.",
          error,
        );
      }),
      complete.catch((error: unknown) => {
        throw storageFailure(
          "Could not read the local reporter account.",
          error,
        );
      }),
    ]);
    return isRecord(record) && isNonEmptyString(record.userId)
      ? record.userId
      : null;
  }

  async forgetReporter(userId: string): Promise<void> {
    assertUserId(userId);
    const database = await this.openDatabase();
    const transaction = database.transaction(SETTINGS_STORE, "readwrite");
    const complete = transactionDone(transaction);
    const store = transaction.objectStore(SETTINGS_STORE);
    const request = store.get(ACTIVE_REPORTER_KEY);
    let changed = false;
    request.onsuccess = () => {
      if (isRecord(request.result) && request.result.userId === userId) {
        changed = true;
        store.delete(ACTIVE_REPORTER_KEY);
      }
    };
    await complete.catch((error: unknown) => {
      throw storageFailure(
        "Could not clear the local reporter account.",
        error,
      );
    });
    if (changed) notifyReporterAccountChanged();
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (this.database) return this.database;
    if (typeof indexedDB === "undefined") {
      return Promise.reject(
        new ReportDraftStorageError(
          "This browser does not provide secure local draft storage.",
        ),
      );
    }

    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(DRAFTS_STORE)) {
          const drafts = database.createObjectStore(DRAFTS_STORE, {
            keyPath: ["userId", "draftId"],
          });
          drafts.createIndex(USER_INDEX, "userId", { unique: false });
        }
        if (!database.objectStoreNames.contains(SETTINGS_STORE)) {
          database.createObjectStore(SETTINGS_STORE, { keyPath: "key" });
        }
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
      request.onerror = () =>
        reject(
          storageFailure("Could not open local draft storage.", request.error),
        );
      request.onblocked = () =>
        reject(
          new ReportDraftStorageError(
            "Local draft storage is busy in another tab. Close older Mvuvi tabs and try again.",
          ),
        );
    });
    const cached = opening.catch((error: unknown) => {
      this.database = null;
      throw error;
    });
    this.database = cached;
    return cached;
  }
}

export const reportDraftStore: ReportDraftStore =
  new IndexedDbReportDraftStore();

export function validateDraft(
  value: unknown,
  expectedUserId?: string,
): ReportDraft {
  if (
    !isRecord(value) ||
    value.schemaVersion !== DRAFT_SCHEMA_VERSION ||
    !isNonEmptyString(value.userId) ||
    !isUuidV4(value.draftId) ||
    !isIsoDate(value.createdAt) ||
    !isIsoDate(value.updatedAt) ||
    typeof value.observedAt !== "string" ||
    typeof value.latitude !== "string" ||
    typeof value.longitude !== "string" ||
    typeof value.confirmedLocation !== "boolean" ||
    typeof value.description !== "string" ||
    !(value.photo === null || isBlob(value.photo)) ||
    !(value.photoName === null || typeof value.photoName === "string") ||
    !(value.photoType === null || typeof value.photoType === "string") ||
    !(
      value.photoLastModified === null ||
      (typeof value.photoLastModified === "number" &&
        Number.isFinite(value.photoLastModified))
    ) ||
    (value.photo === null &&
      (value.photoName !== null ||
        value.photoType !== null ||
        value.photoLastModified !== null)) ||
    (value.photo !== null &&
      (!isNonEmptyString(value.photoName) ||
        typeof value.photoType !== "string" ||
        typeof value.photoLastModified !== "number")) ||
    !isUuidV4(value.idempotencyKey) ||
    (expectedUserId !== undefined && value.userId !== expectedUserId)
  ) {
    throw new ReportDraftStorageError(
      "A saved draft is invalid or belongs to a different reporter account.",
    );
  }

  const locationSource =
    value.locationSource === undefined ? "manual_entry" : value.locationSource;
  const locationAccuracyMeters =
    value.locationAccuracyMeters === undefined
      ? null
      : value.locationAccuracyMeters;
  if (
    (locationSource !== "manual_entry" &&
      locationSource !== "browser_geolocation") ||
    (locationAccuracyMeters !== null &&
      (typeof locationAccuracyMeters !== "number" ||
        !Number.isFinite(locationAccuracyMeters) ||
        locationAccuracyMeters < 0)) ||
    (locationSource === "manual_entry" && locationAccuracyMeters !== null) ||
    (locationSource === "browser_geolocation" &&
      locationAccuracyMeters === null)
  ) {
    throw new ReportDraftStorageError(
      "A saved draft has invalid location provenance.",
    );
  }

  return {
    ...value,
    locationSource,
    locationAccuracyMeters,
  } as ReportDraft;
}

export function newUuidV4(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function assertUserId(userId: string): void {
  if (!isNonEmptyString(userId) || userId.length > 256) {
    throw new ReportDraftStorageError("A valid reporter identity is required.");
  }
}

function isUuidV4(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
      value,
    )
  );
}

function isIsoDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value)) &&
    value.includes("T")
  );
}

function isBlob(value: unknown): value is Blob {
  return typeof Blob !== "undefined" && value instanceof Blob;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}

function storageFailure(
  message: string,
  cause: unknown,
): ReportDraftStorageError {
  if (
    isRecord(cause) &&
    (cause.name === "QuotaExceededError" || cause.name === "UnknownError")
  ) {
    return new ReportDraftStorageError(
      "Device storage is full or unavailable. Free space and try saving this draft again.",
      { cause },
    );
  }
  return new ReportDraftStorageError(message, { cause });
}
