export type ObservationKind =
  "pollution" | "species_sighting" | "hazard" | "other";
export type ObservedSeverity = "low" | "medium" | "high";

export type FieldObservationRecord = {
  id: string;
  kind: ObservationKind;
  observedAt: string;
  submittedAt: string;
  description: string | null;
  speciesName: string | null;
  severity: ObservedSeverity | null;
  location: {
    latitude: number;
    longitude: number;
    confirmed: true;
    source: "manual_entry" | "browser_geolocation";
    accuracyMeters: number | null;
  };
  photo: { href: string } | null;
  submission: { status: "submitted" };
};

export type CatchRecord = {
  id: string;
  occurredAt: string;
  submittedAt: string;
  speciesName: string;
  quantity: number;
  unit: string;
  totalValueCents: number | null;
  currency: string;
  fishingArea: string | null;
  notes: string | null;
  location: {
    latitude: number;
    longitude: number;
    confirmed: true;
    source: "manual_entry" | "browser_geolocation";
    accuracyMeters: number | null;
  } | null;
  submission: { status: "submitted" };
};

export type ObservationListResponse = {
  items: FieldObservationRecord[];
  nextCursor: string | null;
};

export type CatchListResponse = {
  items: CatchRecord[];
  nextCursor: string | null;
};

export class FieldInputApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "FieldInputApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function listObservations(
  cursor?: string,
): Promise<ObservationListResponse> {
  const query = new URLSearchParams();
  if (cursor) query.set("cursor", cursor);
  const response = await fetch(
    `/api/v1/observations${query.size ? `?${query.toString()}` : ""}`,
    {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    },
  );
  const body = await readResponse(response);
  if (
    !isRecord(body) ||
    !Array.isArray(body.items) ||
    !(typeof body.nextCursor === "string" || body.nextCursor === null)
  ) {
    throw new FieldInputApiError("The observation response was invalid.", 500);
  }
  return body as ObservationListResponse;
}

export async function submitObservation({
  observation,
  photo,
  idempotencyKey,
}: {
  observation: {
    kind: ObservationKind;
    observedAt: string;
    location: {
      latitude: number;
      longitude: number;
      confirmed: true;
      source: "manual_entry" | "browser_geolocation";
      accuracyMeters: number | null;
    };
    description?: string;
    speciesName?: string;
    severity?: ObservedSeverity;
  };
  photo: File | null;
  idempotencyKey: string;
}): Promise<FieldObservationRecord> {
  const body = new FormData();
  body.append("observation", JSON.stringify(observation));
  if (photo) body.append("photo", photo, photo.name);
  const response = await fetch("/api/v1/observations", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body,
  });
  const result = await readResponse(response);
  if (!isRecord(result) || typeof result.id !== "string") {
    throw new FieldInputApiError("The observation response was invalid.", 500);
  }
  return result as FieldObservationRecord;
}

export async function listCatches(cursor?: string): Promise<CatchListResponse> {
  const query = new URLSearchParams();
  if (cursor) query.set("cursor", cursor);
  const response = await fetch(
    `/api/v1/catches${query.size ? `?${query.toString()}` : ""}`,
    {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    },
  );
  const body = await readResponse(response);
  if (
    !isRecord(body) ||
    !Array.isArray(body.items) ||
    !(typeof body.nextCursor === "string" || body.nextCursor === null)
  ) {
    throw new FieldInputApiError("The catch response was invalid.", 500);
  }
  return body as CatchListResponse;
}

export async function submitCatch({
  catchRecord,
  idempotencyKey,
}: {
  catchRecord: {
    occurredAt: string;
    speciesName: string;
    quantity: number;
    unit: string;
    totalValueCents?: number | null;
    currency: string;
    fishingArea?: string;
    notes?: string;
  };
  idempotencyKey: string;
}): Promise<CatchRecord> {
  const response = await fetch("/api/v1/catches", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(catchRecord),
  });
  const result = await readResponse(response);
  if (!isRecord(result) || typeof result.id !== "string") {
    throw new FieldInputApiError("The catch response was invalid.", 500);
  }
  return result as CatchRecord;
}

async function readResponse(response: Response): Promise<unknown> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const error = isRecord(body) && isRecord(body.error) ? body.error : {};
    const fieldErrors: Record<string, string[]> = {};
    if (isRecord(error.fieldErrors)) {
      for (const [field, messages] of Object.entries(error.fieldErrors)) {
        if (Array.isArray(messages)) {
          fieldErrors[field] = messages.filter(
            (message): message is string => typeof message === "string",
          );
        }
      }
    }
    throw new FieldInputApiError(
      typeof error.message === "string"
        ? error.message
        : "We could not reach the field records service. Please try again.",
      response.status,
      fieldErrors,
    );
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
