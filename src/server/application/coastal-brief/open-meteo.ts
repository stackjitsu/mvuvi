import "server-only";

import {
  COASTAL_AREA_IDS,
  type CoastalAreaId,
  type CoastalBriefResponse,
  type CoastalForecastHour,
} from "@/contracts/coastal-brief";

const AREA_POINTS: Record<
  CoastalAreaId,
  { latitude: number; longitude: number }
> = {
  // Fixed representative offshore grid requests. These are not reporter/device coordinates.
  mombasa: { latitude: -4.02, longitude: 39.8 },
  kilifi: { latitude: -3.65, longitude: 39.95 },
  kwale: { latitude: -4.3, longitude: 39.72 },
  lamu: { latitude: -2.25, longitude: 40.95 },
};

const MARINE_MODEL = {
  name: "ECMWF WAM",
  provider: "European Centre for Medium-Range Weather Forecasts",
  attributionUrl:
    "https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-wam",
} as const;

const WEATHER_MODEL = {
  name: "ECMWF IFS",
  provider: "European Centre for Medium-Range Weather Forecasts",
  attributionUrl:
    "https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-ifs",
} as const;

const DISTRIBUTOR = {
  name: "Open-Meteo",
  attributionUrl: "https://open-meteo.com/",
  marineApiUrl: "https://open-meteo.com/en/docs/marine-weather-api",
  weatherApiUrl: "https://open-meteo.com/en/docs",
  termsUrl: "https://open-meteo.com/en/terms",
} as const;

const FORECAST_HOURS = 6;
const CACHE_SECONDS = 30 * 60;
const REQUEST_TIMEOUT_MS = 10_000;

export class CoastalBriefUnavailableError extends Error {
  constructor() {
    super("Coastal forecast providers are currently unavailable.");
    this.name = "CoastalBriefUnavailableError";
  }
}

export function isCoastalAreaId(value: string): value is CoastalAreaId {
  return (COASTAL_AREA_IDS as readonly string[]).includes(value);
}

type HourlyPayload = {
  time: number[];
  [key: string]: number[];
};

async function fetchHourly(url: URL): Promise<HourlyPayload> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    next: { revalidate: CACHE_SECONDS },
  });

  if (!response.ok) throw new Error("Forecast provider returned an error.");

  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || !("hourly" in payload)) {
    throw new Error("Forecast provider returned an invalid response.");
  }

  const hourly = payload.hourly;
  if (!hourly || typeof hourly !== "object" || !("time" in hourly)) {
    throw new Error("Forecast provider returned an invalid hourly response.");
  }

  const times = hourly.time;
  if (
    !Array.isArray(times) ||
    times.length === 0 ||
    !times.every((time) => typeof time === "number" && Number.isFinite(time))
  ) {
    throw new Error("Forecast provider returned invalid forecast times.");
  }

  const series: Record<string, number[]> = {};
  for (const [key, value] of Object.entries(hourly)) {
    if (key === "time") continue;
    if (!Array.isArray(value) || value.length !== times.length) {
      throw new Error(
        "Forecast provider returned a misaligned forecast series.",
      );
    }
    series[key] = value.map((item) =>
      typeof item === "number" && Number.isFinite(item) ? item : Number.NaN,
    );
  }

  return { time: times, ...series };
}

function buildUrl(
  base: string,
  area: CoastalAreaId,
  variables: string,
  model: string,
): URL {
  const point = AREA_POINTS[area];
  const url = new URL(base);
  url.searchParams.set("latitude", String(point.latitude));
  url.searchParams.set("longitude", String(point.longitude));
  url.searchParams.set("hourly", variables);
  url.searchParams.set("forecast_days", "2");
  url.searchParams.set("timezone", "UTC");
  url.searchParams.set("timeformat", "unixtime");
  url.searchParams.set("models", model);
  return url;
}

function valueAt(
  payload: HourlyPayload | null,
  variable: string,
  index: number,
) {
  const value = payload?.[variable]?.[index];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function indexByTime(payload: HourlyPayload | null): Map<number, number> {
  return new Map((payload?.time ?? []).map((time, index) => [time, index]));
}

export async function fetchCoastalBrief(
  area: CoastalAreaId,
  now: Date = new Date(),
): Promise<CoastalBriefResponse> {
  const marineUrl = buildUrl(
    "https://marine-api.open-meteo.com/v1/marine",
    area,
    "wave_height,wave_direction,wave_period",
    "ecmwf_wam",
  );
  const weatherUrl = buildUrl(
    "https://api.open-meteo.com/v1/forecast",
    area,
    "temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation",
    "ecmwf_ifs",
  );
  weatherUrl.searchParams.set("wind_speed_unit", "kmh");

  const [marineResult, weatherResult] = await Promise.allSettled([
    fetchHourly(marineUrl),
    fetchHourly(weatherUrl),
  ]);
  const marine =
    marineResult.status === "fulfilled" ? marineResult.value : null;
  const weather =
    weatherResult.status === "fulfilled" ? weatherResult.value : null;

  if (!marine && !weather) throw new CoastalBriefUnavailableError();

  const marineIndexes = indexByTime(marine);
  const weatherIndexes = indexByTime(weather);
  const targetHour = Math.ceil(now.getTime() / 3_600_000) * 3_600;
  const timestamps = [
    ...new Set([...marineIndexes.keys(), ...weatherIndexes.keys()]),
  ]
    .filter((timestamp) => timestamp >= targetHour)
    .sort((a, b) => a - b)
    .slice(0, FORECAST_HOURS);

  const hours: CoastalForecastHour[] = timestamps.map((timestamp) => {
    const marineIndex = marineIndexes.get(timestamp);
    const weatherIndex = weatherIndexes.get(timestamp);
    return {
      validAt: new Date(timestamp * 1000).toISOString(),
      marine:
        marine && marineIndex !== undefined
          ? {
              waveHeightM: valueAt(marine, "wave_height", marineIndex),
              waveDirectionDeg: valueAt(marine, "wave_direction", marineIndex),
              wavePeriodSec: valueAt(marine, "wave_period", marineIndex),
            }
          : null,
      weather:
        weather && weatherIndex !== undefined
          ? {
              airTemperatureC: valueAt(weather, "temperature_2m", weatherIndex),
              windSpeedKph: valueAt(weather, "wind_speed_10m", weatherIndex),
              windDirectionDeg: valueAt(
                weather,
                "wind_direction_10m",
                weatherIndex,
              ),
              windGustsKph: valueAt(weather, "wind_gusts_10m", weatherIndex),
              precipitationMm: valueAt(weather, "precipitation", weatherIndex),
            }
          : null,
    };
  });

  return {
    area,
    checkedAt: new Date().toISOString(),
    models: {
      marine: {
        status: marine ? "available" : "unavailable",
        ...MARINE_MODEL,
      },
      weather: {
        status: weather ? "available" : "unavailable",
        ...WEATHER_MODEL,
      },
      distributor: DISTRIBUTOR,
    },
    hours,
  };
}
