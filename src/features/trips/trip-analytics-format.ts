// Presentation helpers for BMU trip analytics. No network or storage access.

export type SpeciesRow = {
  speciesName: string;
  netKg: number;
  kgPerHour: number | null;
  tripsWithSpecies: number;
};

export type MonthRow = {
  month: string;
  trips: number;
  hours: number;
  enoughTrips: boolean;
  species: SpeciesRow[];
};

export type TrendPoint = {
  month: string;
  trips: number;
  kgPerHour: number;
  enoughTrips: boolean;
};

export type TrendSeries = { speciesName: string; points: TrendPoint[] };

/**
 * One series per species across every month in the roll-up. A month with
 * counted trips but none of the species is a real zero (effort, no catch).
 * Ordered by total kg so the main species come first; capped at `limit`.
 */
export function trendSeries(months: MonthRow[], limit = 6): TrendSeries[] {
  const totals = new Map<string, number>();
  for (const month of months)
    for (const row of month.species)
      totals.set(
        row.speciesName,
        (totals.get(row.speciesName) ?? 0) + row.netKg,
      );
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([speciesName]) => ({
      speciesName,
      points: months
        .filter((month) => month.trips > 0)
        .map((month) => ({
          month: month.month,
          trips: month.trips,
          kgPerHour:
            month.species.find((row) => row.speciesName === speciesName)
              ?.kgPerHour ?? 0,
          enoughTrips: month.enoughTrips,
        })),
    }));
}

/** "2026-10" → "Oct 2026" in the given locale. */
export function formatMonth(month: string, locale: string): string {
  const [year, value] = month.split("-").map(Number);
  if (!year || !value) return month;
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, value - 1, 1)));
}

export function formatNumber(
  value: number,
  locale: string,
  digits = 1,
): string {
  return value.toLocaleString(locale, { maximumFractionDigits: digits });
}

/** YYYY-MM-DD in Africa/Nairobi, the BMU local date. */
export function nairobiDate(at: Date): string {
  return new Date(at.getTime() + 3 * 3_600_000).toISOString().slice(0, 10);
}

export function defaultPeriod(now: Date): { from: string; to: string } {
  return {
    from: nairobiDate(new Date(now.getTime() - 364 * 86_400_000)),
    to: nairobiDate(now),
  };
}
