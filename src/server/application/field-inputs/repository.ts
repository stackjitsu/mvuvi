import type {
  CatchCursor,
  CatchRecordRecord,
  FieldCursor,
  FieldObservationKind,
  FieldObservationRecord,
  NewCatchRecord,
  NewObservationRecord,
  ObservedSeverity,
} from "./types";

export interface FieldInputRepository {
  findObservationByIdempotencyKey(
    reporterId: string,
    idempotencyKey: string,
  ): Promise<FieldObservationRecord | null>;
  createObservation(
    input: NewObservationRecord,
  ): Promise<FieldObservationRecord>;
  listObservations(
    reporterId: string,
    limit: number,
    cursor: FieldCursor | null,
  ): Promise<FieldObservationRecord[]>;
  findObservationOwned(
    reporterId: string,
    observationId: string,
  ): Promise<FieldObservationRecord | null>;

  findCatchByIdempotencyKey(
    reporterId: string,
    idempotencyKey: string,
  ): Promise<CatchRecordRecord | null>;
  createCatch(input: NewCatchRecord): Promise<CatchRecordRecord>;
  listCatches(
    reporterId: string,
    limit: number,
    cursor: CatchCursor | null,
  ): Promise<CatchRecordRecord[]>;
}

type PrismaDelegate = {
  create(args: object): Promise<unknown>;
  findFirst(args: object): Promise<unknown>;
  findMany(args: object): Promise<unknown[]>;
  findUnique(args: object): Promise<unknown>;
};

export type PrismaFieldInputsClient = {
  fieldObservation: PrismaDelegate;
  catchRecord: PrismaDelegate;
};

type DatabaseObservation = {
  id: string;
  reporterId: string;
  kind: string;
  observedAt: Date | string;
  submittedAt: Date | string;
  description: string | null;
  speciesName: string | null;
  severity: string | null;
  latitude: number;
  longitude: number;
  locationSource: string | null;
  locationAccuracyMeters: number | null;
  photoStorageKey: string | null;
  photoMediaType: string | null;
  photoSha256: string | null;
  idempotencyKey: string;
  requestHash: string;
};

type DatabaseCatch = {
  id: string;
  reporterId: string;
  occurredAt: Date | string;
  submittedAt: Date | string;
  speciesName: string;
  quantity: number;
  unit: string;
  totalValueCents: number | null;
  currency: string;
  fishingArea: string | null;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  locationSource: string | null;
  locationAccuracyMeters: number | null;
  idempotencyKey: string;
  requestHash: string;
};

function toObservationRecord(value: unknown): FieldObservationRecord {
  const row = value as DatabaseObservation;
  return {
    id: row.id,
    reporterId: row.reporterId,
    kind: row.kind as FieldObservationKind,
    observedAt: new Date(row.observedAt),
    submittedAt: new Date(row.submittedAt),
    description: row.description,
    speciesName: row.speciesName,
    severity: row.severity as ObservedSeverity | null,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    locationSource:
      row.locationSource === "browser_geolocation"
        ? "browser_geolocation"
        : "manual_entry",
    locationAccuracyMeters:
      row.locationAccuracyMeters === null
        ? null
        : Number(row.locationAccuracyMeters),
    photoStorageKey: row.photoStorageKey,
    photoMediaType: row.photoMediaType as
      "image/jpeg" | "image/png" | "image/webp" | null,
    photoSha256: row.photoSha256,
    idempotencyKey: row.idempotencyKey,
    requestHash: row.requestHash,
  };
}

function toCatchRecord(value: unknown): CatchRecordRecord {
  const row = value as DatabaseCatch;
  return {
    id: row.id,
    reporterId: row.reporterId,
    occurredAt: new Date(row.occurredAt),
    submittedAt: new Date(row.submittedAt),
    speciesName: row.speciesName,
    quantity: Number(row.quantity),
    unit: row.unit,
    totalValueCents:
      row.totalValueCents === null ? null : Number(row.totalValueCents),
    currency: row.currency,
    fishingArea: row.fishingArea,
    notes: row.notes,
    latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude),
    locationSource:
      row.locationSource === "browser_geolocation"
        ? "browser_geolocation"
        : row.locationSource === "manual_entry"
          ? "manual_entry"
          : null,
    locationAccuracyMeters:
      row.locationAccuracyMeters === null
        ? null
        : Number(row.locationAccuracyMeters),
    idempotencyKey: row.idempotencyKey,
    requestHash: row.requestHash,
  };
}

export class PrismaFieldInputRepository implements FieldInputRepository {
  constructor(
    private readonly clientProvider: () => Promise<PrismaFieldInputsClient> = loadPrismaFieldInputsClient,
  ) {}

  private async database(): Promise<PrismaFieldInputsClient> {
    return this.clientProvider();
  }

  async findObservationByIdempotencyKey(
    reporterId: string,
    idempotencyKey: string,
  ): Promise<FieldObservationRecord | null> {
    const database = await this.database();
    const row = await database.fieldObservation.findUnique({
      where: { reporterId_idempotencyKey: { reporterId, idempotencyKey } },
    });
    return row ? toObservationRecord(row) : null;
  }

  async createObservation(
    input: NewObservationRecord,
  ): Promise<FieldObservationRecord> {
    const database = await this.database();
    const row = await database.fieldObservation.create({ data: input });
    return toObservationRecord(row);
  }

  async listObservations(
    reporterId: string,
    limit: number,
    cursor: FieldCursor | null,
  ): Promise<FieldObservationRecord[]> {
    const database = await this.database();
    const rows = await database.fieldObservation.findMany({
      where: {
        reporterId,
        ...(cursor
          ? {
              OR: [
                { submittedAt: { lt: cursor.submittedAt } },
                { submittedAt: cursor.submittedAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      take: limit,
    });
    return rows.map(toObservationRecord);
  }

  async findObservationOwned(
    reporterId: string,
    observationId: string,
  ): Promise<FieldObservationRecord | null> {
    const database = await this.database();
    const row = await database.fieldObservation.findFirst({
      where: { id: observationId, reporterId },
    });
    return row ? toObservationRecord(row) : null;
  }

  async findCatchByIdempotencyKey(
    reporterId: string,
    idempotencyKey: string,
  ): Promise<CatchRecordRecord | null> {
    const database = await this.database();
    const row = await database.catchRecord.findUnique({
      where: { reporterId_idempotencyKey: { reporterId, idempotencyKey } },
    });
    return row ? toCatchRecord(row) : null;
  }

  async createCatch(input: NewCatchRecord): Promise<CatchRecordRecord> {
    const database = await this.database();
    const row = await database.catchRecord.create({
      data: {
        ...input,
        totalValueCents:
          input.totalValueCents === null ? null : BigInt(input.totalValueCents),
      },
    });
    return toCatchRecord(row);
  }

  async listCatches(
    reporterId: string,
    limit: number,
    cursor: CatchCursor | null,
  ): Promise<CatchRecordRecord[]> {
    const database = await this.database();
    const rows = await database.catchRecord.findMany({
      where: {
        reporterId,
        ...(cursor
          ? {
              OR: [
                { occurredAt: { lt: cursor.occurredAt } },
                { occurredAt: cursor.occurredAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: limit,
    });
    return rows.map(toCatchRecord);
  }
}

async function loadPrismaFieldInputsClient(): Promise<PrismaFieldInputsClient> {
  const { prisma } = await import("@/db/client");
  return prisma as unknown as PrismaFieldInputsClient;
}
