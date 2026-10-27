export type IssueLayer =
  | "waste_verified"
  | "waste_pending"
  | "waste_rejected"
  | "observation_pollution"
  | "observation_hazard"
  | "observation_species_sighting"
  | "observation_other";

export type IssueGridCell = {
  cellId: string;
  month: string;
  layer: IssueLayer;
  reportCount: number;
  distinctReporterCount: number;
  bounds: {
    west: number;
    south: number;
    east: number;
    north: number;
  };
};

export type IssueGridResponse = {
  fromMonth: string;
  toMonth: string;
  timeZone: string;
  gridSizeMeters: number;
  minimumDistinctReporters: number;
  cells: IssueGridCell[];
};

export class IssueGridApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "IssueGridApiError";
  }
}

export async function getReviewerIssueGrid(
  fromMonth: string,
  toMonth: string,
): Promise<IssueGridResponse> {
  const query = new URLSearchParams({ fromMonth, toMonth });
  const response = await fetch(
    `/api/v1/reviewer/issues/grid?${query.toString()}`,
    {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    },
  );
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const error = isRecord(body) && isRecord(body.error) ? body.error : {};
    throw new IssueGridApiError(
      typeof error.message === "string"
        ? error.message
        : "The reviewer issue map could not be loaded.",
      response.status,
    );
  }
  if (
    !isRecord(body) ||
    typeof body.fromMonth !== "string" ||
    typeof body.toMonth !== "string" ||
    typeof body.timeZone !== "string" ||
    body.gridSizeMeters !== 1_000 ||
    body.minimumDistinctReporters !== 5 ||
    !Array.isArray(body.cells)
  ) {
    throw new IssueGridApiError("The issue map response was invalid.", 500);
  }
  return body as IssueGridResponse;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
