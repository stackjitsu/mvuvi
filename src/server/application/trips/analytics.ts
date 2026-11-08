import { hoursAtSea } from "./trip-rules";

// Pure trip analytics from docs/contracts/trip-analytics-v1.md (derived
// figures in vessel-trips-v1.md). Persistence lives in the route handlers.
// These are descriptive sums of what BMU users recorded; they say nothing
// about stock health.

/** Below this many included trips a CPUE figure is shown as "Not enough trips". */
export const MIN_TRIPS_FOR_CPUE = 5;
/** Default and minimum per-cell vessel count for any shared grounds view. */
export const SHARED_MIN_VESSELS = 3;
export const MAX_MIN_VESSELS = 20;
/** Grid cell size in degrees. */
export const GRID_DEGREES = 0.01;
export const MAX_PERIOD_DAYS = 3 * 366;
export const DEFAULT_PERIOD_DAYS = 365;
/** Months and periods are counted in BMU local time (Africa/Nairobi, UTC+3). */
const NAIROBI_OFFSET_MS = 3 * 3_600_000;
const DAY_MS = 86_400_000;

// ---------------------------------------------------------------- query

export type AnalyticsPeriod = {
  /** Inclusive local dates, YYYY-MM-DD. */
  from: string;
  to: string;
  /** Instants: fromAt inclusive, toAt exclusive (the day after `to`). */
  fromAt: Date;
  toAt: Date;
};

export type CpueQuery = {
  period: AnalyticsPeriod;
  species: string | null;
  vesselId: string | null;
};

export type GroundsQuery = {
  period: AnalyticsPeriod;
  species: string | null;
  minVessels: number;
  /** home: only this BMU's own vessels (minVessels may be below 3). */
  scope: "home" | "shared";
};

export type QueryResult<T> =
  { ok: true; query: T } | { ok: false; message: string };

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function localDayStart(date: string): Date | null {
  if (!DATE_PATTERN.test(date)) return null;
  const at = new Date(`${date}T00:00:00+03:00`);
  if (!Number.isFinite(at.getTime())) return null;
  // Reject dates that roll over, e.g. 2026-02-31.
  return localDate(at) === date ? at : null;
}

/** YYYY-MM-DD in BMU local time. */
export function localDate(at: Date): string {
  return new Date(at.getTime() + NAIROBI_OFFSET_MS).toISOString().slice(0, 10);
}

/** YYYY-MM in BMU local time. */
export function localMonth(at: Date | string): string {
  return localDate(new Date(at)).slice(0, 7);
}

export function parsePeriod(
  params: URLSearchParams,
  now: Date,
): { ok: true; period: AnalyticsPeriod } | { ok: false; message: string } {
  const toRaw = params.get("to") ?? localDate(now);
  const toStart = localDayStart(toRaw);
  if (!toStart)
    return { ok: false, message: "`to` must be a YYYY-MM-DD date." };
  const fromRaw =
    params.get("from") ??
    localDate(new Date(toStart.getTime() - (DEFAULT_PERIOD_DAYS - 1) * DAY_MS));
  const fromAt = localDayStart(fromRaw);
  if (!fromAt)
    return { ok: false, message: "`from` must be a YYYY-MM-DD date." };
  const toAt = new Date(toStart.getTime() + DAY_MS);
  if (fromAt.getTime() >= toAt.getTime())
    return { ok: false, message: "`from` must not be after `to`." };
  if (toAt.getTime() - fromAt.getTime() > MAX_PERIOD_DAYS * DAY_MS)
    return {
      ok: false,
      message: `The period may be at most ${MAX_PERIOD_DAYS} days.`,
    };
  return { ok: true, period: { from: fromRaw, to: toRaw, fromAt, toAt } };
}

function optionalParam(
  params: URLSearchParams,
  name: string,
  max: number,
): string | null | undefined {
  const value = params.get(name);
  if (value === null) return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return trimmed.length <= max ? trimmed : undefined;
}

export function parseCpueQuery(
  params: URLSearchParams,
  now: Date,
): QueryResult<CpueQuery> {
  const period = parsePeriod(params, now);
  if (!period.ok) return period;
  const species = optionalParam(params, "species", 120);
  if (species === undefined)
    return { ok: false, message: "`species` is too long." };
  const vesselId = optionalParam(params, "vesselId", 64);
  if (vesselId === undefined)
    return { ok: false, message: "`vesselId` is too long." };
  return { ok: true, query: { period: period.period, species, vesselId } };
}

export function parseGroundsQuery(
  params: URLSearchParams,
  now: Date,
): QueryResult<GroundsQuery> {
  const period = parsePeriod(params, now);
  if (!period.ok) return period;
  const species = optionalParam(params, "species", 120);
  if (species === undefined)
    return { ok: false, message: "`species` is too long." };
  const raw = params.get("minVessels");
  let minVessels = SHARED_MIN_VESSELS;
  if (raw !== null && raw.trim() !== "") {
    if (!/^\d{1,3}$/.test(raw.trim()))
      return { ok: false, message: "`minVessels` must be a whole number." };
    minVessels = Number(raw.trim());
    if (minVessels < 1 || minVessels > MAX_MIN_VESSELS)
      return {
        ok: false,
        message: `\`minVessels\` must be between 1 and ${MAX_MIN_VESSELS}.`,
      };
  }
  return {
    ok: true,
    query: {
      period: period.period,
      species,
      minVessels,
      scope: minVessels < SHARED_MIN_VESSELS ? "home" : "shared",
    },
  };
}

// ---------------------------------------------------------------- CPUE

export type AnalyticsTrip = {
  id: string;
  vesselId: string;
  status: string;
  dispatchedAt: Date | string;
  returnedAt: Date | string | null;
  simulated: boolean;
  /** Null when no landing is linked. */
  landing: {
    status: string;
    batches: Array<{ speciesName: string; netKg: number | string }>;
  } | null;
};

export type SpeciesRollup = {
  speciesName: string;
  netKg: number;
  /** netKg / hours of every included trip in the group (zero catches count as effort). */
  kgPerHour: number | null;
  tripsWithSpecies: number;
};

export type CpueGroup = {
  trips: number;
  hours: number;
  simulatedTrips: number;
  enoughTrips: boolean;
  species: SpeciesRollup[];
};

export type CpueRollup = {
  site: CpueGroup;
  byMonth: Array<CpueGroup & { month: string }>;
  byVessel: Array<CpueGroup & { vesselId: string }>;
  counts: {
    /** All trips dispatched in the period (any status). */
    tripsInPeriod: number;
    /** Still at sea or overdue: not yet part of CPUE. */
    openTrips: number;
    /** Returned with a linked landing and positive hours at sea. */
    includedTrips: number;
    /** Finished trips left out: no linked landing, or no positive hours. */
    excludedTrips: number;
    excludedWithoutLanding: number;
    excludedInvalidHours: number;
    /** Included trips whose landing is not verified yet. */
    unverifiedLandingTrips: number;
    simulatedTrips: number;
  };
  minTrips: number;
};

type Included = {
  trip: AnalyticsTrip;
  hours: number;
  kgBySpecies: Map<string, number>;
};

function speciesTotals(
  batches: Array<{ speciesName: string; netKg: number | string }>,
  species: string | null,
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const batch of batches) {
    if (species !== null && batch.speciesName !== species) continue;
    const kg = Number(batch.netKg);
    if (!Number.isFinite(kg) || kg < 0) continue;
    totals.set(batch.speciesName, (totals.get(batch.speciesName) ?? 0) + kg);
  }
  return totals;
}

function group(rows: Included[], minTrips: number): CpueGroup {
  const hours = rows.reduce((sum, row) => sum + row.hours, 0);
  const kg = new Map<string, { netKg: number; trips: number }>();
  for (const row of rows)
    for (const [name, value] of row.kgBySpecies) {
      const entry = kg.get(name) ?? { netKg: 0, trips: 0 };
      entry.netKg += value;
      entry.trips += 1;
      kg.set(name, entry);
    }
  return {
    trips: rows.length,
    hours: round(hours, 2),
    simulatedTrips: rows.filter((row) => row.trip.simulated).length,
    enoughTrips: rows.length >= minTrips,
    species: [...kg.entries()]
      .map(([speciesName, entry]) => ({
        speciesName,
        netKg: round(entry.netKg, 3),
        kgPerHour: hours > 0 ? round(entry.netKg / hours, 3) : null,
        tripsWithSpecies: entry.trips,
      }))
      .sort((a, b) => a.speciesName.localeCompare(b.speciesName)),
  };
}

/**
 * CPUE roll-ups = total landed net kg / total hoursAtSea over returned trips
 * with a linked landing. Trips without a linked landing are excluded and
 * counted. With a species filter only that species' kg is summed; the
 * effort base is still every included trip in the group.
 */
export function rollUpCpue(
  trips: AnalyticsTrip[],
  options: { species?: string | null; minTrips?: number } = {},
): CpueRollup {
  const species = options.species ?? null;
  const minTrips = options.minTrips ?? MIN_TRIPS_FOR_CPUE;
  const included: Included[] = [];
  let openTrips = 0;
  let withoutLanding = 0;
  let invalidHours = 0;
  for (const trip of trips) {
    if (trip.status === "dispatched" || trip.status === "overdue") {
      openTrips += 1;
      continue;
    }
    if (trip.status !== "returned" || !trip.landing) {
      withoutLanding += 1;
      continue;
    }
    const hours = hoursAtSea(trip);
    if (hours === null) {
      invalidHours += 1;
      continue;
    }
    included.push({
      trip,
      hours,
      kgBySpecies: speciesTotals(trip.landing.batches, species),
    });
  }
  const byMonth = new Map<string, Included[]>();
  const byVessel = new Map<string, Included[]>();
  for (const row of included) {
    const month = localMonth(row.trip.dispatchedAt);
    byMonth.set(month, [...(byMonth.get(month) ?? []), row]);
    byVessel.set(row.trip.vesselId, [
      ...(byVessel.get(row.trip.vesselId) ?? []),
      row,
    ]);
  }
  return {
    site: group(included, minTrips),
    byMonth: [...byMonth.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, rows]) => ({ month, ...group(rows, minTrips) })),
    byVessel: [...byVessel.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([vesselId, rows]) => ({ vesselId, ...group(rows, minTrips) })),
    counts: {
      tripsInPeriod: trips.length,
      openTrips,
      includedTrips: included.length,
      excludedTrips: withoutLanding + invalidHours,
      excludedWithoutLanding: withoutLanding,
      excludedInvalidHours: invalidHours,
      unverifiedLandingTrips: included.filter(
        (row) => row.trip.landing?.status !== "verified",
      ).length,
      simulatedTrips: included.filter((row) => row.trip.simulated).length,
    },
    minTrips,
  };
}

// ---------------------------------------------------------------- grounds

/**
 * Grid cell index for a coordinate: floor(value / 0.01). Coordinates are
 * snapped to 1e-7° (about 1 cm) first so that boundary values such as 4.05
 * land in the cell they start (405), not the one below because of binary
 * floating point (4.05 / 0.01 = 404.99999999999994).
 */
export function cellIndex(value: number): number {
  return Math.floor(Math.round(value * 1e7) / 1e5);
}

export type GroundsPosition = {
  tripId: string;
  vesselId: string;
  latitude: number;
  longitude: number;
  currentFix: boolean;
  simulated: boolean;
};

export type GroundsCell = {
  /** "latIndex:lonIndex" */
  id: string;
  latIndex: number;
  lonIndex: number;
  south: number;
  west: number;
  north: number;
  east: number;
  vessels: number;
  positions: number;
  /** Trip hours shared equally across that trip's counted positions. */
  hoursShare: number;
  simulated: boolean;
};

export type GroundsGrid = {
  cells: GroundsCell[];
  minVessels: number;
  suppressedCells: number;
  /** Cells before suppression. */
  totalCells: number;
  positionsCounted: number;
  /** Returned trips that contributed at least one counted position. */
  tripsWithPositions: number;
  simulatedPositions: number;
  cellDegrees: number;
};

/**
 * Aggregates current fixes from returned trips into 0.01° cells. Any cell
 * with fewer than `minVessels` distinct vessels is removed and counted in
 * `suppressedCells`. Returns cells only, never positions.
 */
export function aggregateGrounds(
  positions: GroundsPosition[],
  tripHours: Map<string, number>,
  minVessels: number,
): GroundsGrid {
  const counted = positions.filter(
    (position) =>
      position.currentFix &&
      tripHours.has(position.tripId) &&
      Number.isFinite(position.latitude) &&
      Number.isFinite(position.longitude) &&
      Math.abs(position.latitude) <= 90 &&
      Math.abs(position.longitude) <= 180,
  );
  const perTrip = new Map<string, number>();
  for (const position of counted)
    perTrip.set(position.tripId, (perTrip.get(position.tripId) ?? 0) + 1);
  const cells = new Map<
    string,
    {
      latIndex: number;
      lonIndex: number;
      vessels: Set<string>;
      positions: number;
      hours: number;
      simulated: boolean;
    }
  >();
  for (const position of counted) {
    const latIndex = cellIndex(position.latitude);
    const lonIndex = cellIndex(position.longitude);
    const id = `${latIndex}:${lonIndex}`;
    const cell = cells.get(id) ?? {
      latIndex,
      lonIndex,
      vessels: new Set<string>(),
      positions: 0,
      hours: 0,
      simulated: false,
    };
    cell.vessels.add(position.vesselId);
    cell.positions += 1;
    cell.hours +=
      (tripHours.get(position.tripId) ?? 0) /
      (perTrip.get(position.tripId) ?? 1);
    cell.simulated ||= position.simulated;
    cells.set(id, cell);
  }
  const shown: GroundsCell[] = [];
  let suppressed = 0;
  for (const [id, cell] of cells) {
    if (cell.vessels.size < minVessels) {
      suppressed += 1;
      continue;
    }
    shown.push({
      id,
      latIndex: cell.latIndex,
      lonIndex: cell.lonIndex,
      south: round(cell.latIndex * GRID_DEGREES, 2),
      west: round(cell.lonIndex * GRID_DEGREES, 2),
      north: round((cell.latIndex + 1) * GRID_DEGREES, 2),
      east: round((cell.lonIndex + 1) * GRID_DEGREES, 2),
      vessels: cell.vessels.size,
      positions: cell.positions,
      hoursShare: round(cell.hours, 2),
      simulated: cell.simulated,
    });
  }
  shown.sort(
    (a, b) =>
      b.positions - a.positions ||
      a.latIndex - b.latIndex ||
      a.lonIndex - b.lonIndex,
  );
  return {
    cells: shown,
    minVessels,
    suppressedCells: suppressed,
    totalCells: cells.size,
    positionsCounted: counted.length,
    tripsWithPositions: perTrip.size,
    simulatedPositions: counted.filter((position) => position.simulated).length,
    cellDegrees: GRID_DEGREES,
  };
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
