import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  CoastalBriefUnavailableError,
  fetchCoastalBrief,
  isCoastalAreaId,
} from "@/server/application/coastal-brief/open-meteo";

const start = Math.floor(Date.parse("2026-10-29T12:00:00Z") / 1000);
const times = Array.from({ length: 8 }, (_, index) => start + index * 3600);

function hourlyPayload(values: Record<string, (number | null)[]>) {
  return Response.json({
    hourly: {
      time: times,
      ...values,
    },
  });
}

function mockProviderFetch(options?: {
  marineFailure?: boolean;
  weatherFailure?: boolean;
}) {
  const requests: URL[] = [];
  const mock = vi.fn(async (input: URL | RequestInfo) => {
    const url = new URL(String(input));
    requests.push(url);

    if (url.hostname === "marine-api.open-meteo.com") {
      if (options?.marineFailure)
        return new Response("unavailable", { status: 503 });
      return hourlyPayload({
        wave_height: times.map((_, index) => 1 + index / 10),
        wave_direction: times.map(() => 120),
        wave_period: times.map(() => 7.5),
      });
    }

    if (options?.weatherFailure)
      return new Response("unavailable", { status: 503 });
    return hourlyPayload({
      temperature_2m: times.map(() => 26),
      wind_speed_10m: times.map((_, index) => index + 2),
      wind_direction_10m: times.map(() => 155),
      wind_gusts_10m: times.map(() => 9),
      precipitation: times.map(() => 0),
    });
  });

  vi.stubGlobal("fetch", mock);
  return { mock, requests };
}

describe("coarse coastal forecast adapter", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("accepts only known broad coast ids and returns the next six hours", async () => {
    vi.setSystemTime(new Date("2026-10-29T12:30:00Z"));
    const { requests } = mockProviderFetch();

    const brief = await fetchCoastalBrief(
      "mombasa",
      new Date("2026-10-29T12:30:00Z"),
    );

    expect(isCoastalAreaId("mombasa")).toBe(true);
    expect(isCoastalAreaId("-4.02,39.8")).toBe(false);
    expect(brief.area).toBe("mombasa");
    expect(brief.hours).toHaveLength(6);
    expect(brief.hours[0]).toMatchObject({
      validAt: "2026-10-29T13:00:00.000Z",
      marine: { waveHeightM: 1.1, waveDirectionDeg: 120, wavePeriodSec: 7.5 },
      weather: {
        airTemperatureC: 26,
        windSpeedKph: 3,
        windDirectionDeg: 155,
        windGustsKph: 9,
        precipitationMm: 0,
      },
    });
    expect(brief.models.marine).toMatchObject({
      name: "ECMWF WAM",
      provider: "European Centre for Medium-Range Weather Forecasts",
      attributionUrl: expect.stringContaining("ecmwf-real-time-forecasts-wam"),
    });
    expect(brief.models.weather).toMatchObject({
      name: "ECMWF IFS",
      provider: "European Centre for Medium-Range Weather Forecasts",
      attributionUrl: expect.stringContaining("ecmwf-real-time-forecasts-ifs"),
    });
    expect(brief.models.distributor).toMatchObject({
      name: "Open-Meteo",
      termsUrl: "https://open-meteo.com/en/terms",
    });

    const marineUrl = requests.find(
      (url) => url.hostname === "marine-api.open-meteo.com",
    );
    const weatherUrl = requests.find(
      (url) => url.hostname === "api.open-meteo.com",
    );
    expect(marineUrl?.searchParams.get("models")).toBe("ecmwf_wam");
    expect(weatherUrl?.searchParams.get("models")).toBe("ecmwf_ifs");
    expect(weatherUrl?.searchParams.get("wind_speed_unit")).toBe("kmh");
    expect(marineUrl?.searchParams.get("latitude")).toBe("-4.02");
    expect(marineUrl?.searchParams.get("longitude")).toBe("39.8");
    expect(marineUrl?.searchParams.has("reportId")).toBe(false);
  });

  it("keeps one provider's failure separate and preserves missing values", async () => {
    vi.setSystemTime(new Date("2026-10-29T12:30:00Z"));
    mockProviderFetch({ marineFailure: true });
    const brief = await fetchCoastalBrief(
      "kilifi",
      new Date("2026-10-29T12:30:00Z"),
    );

    expect(brief.models.marine.status).toBe("unavailable");
    expect(brief.models.weather.status).toBe("available");
    expect(brief.hours[0].marine).toBeNull();
    expect(brief.hours[0].weather?.windSpeedKph).toBe(3);
  });

  it("preserves provider nulls instead of inventing values", async () => {
    vi.setSystemTime(new Date("2026-10-29T12:30:00Z"));
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: URL | RequestInfo) => {
        const isMarine = new URL(String(input)).hostname.includes("marine-api");
        return isMarine
          ? hourlyPayload({
              wave_height: times.map(() => null),
              wave_direction: times.map(() => null),
              wave_period: times.map(() => null),
            })
          : hourlyPayload({
              temperature_2m: times.map(() => 26),
              wind_speed_10m: times.map(() => null),
              wind_direction_10m: times.map(() => null),
              wind_gusts_10m: times.map(() => null),
              precipitation: times.map(() => 0),
            });
      }),
    );

    const brief = await fetchCoastalBrief(
      "mombasa",
      new Date("2026-10-29T12:30:00Z"),
    );
    expect(brief.hours[0].marine).toEqual({
      waveHeightM: null,
      waveDirectionDeg: null,
      wavePeriodSec: null,
    });
    expect(brief.hours[0].weather?.windSpeedKph).toBeNull();
  });

  it("fails safely only when both providers fail", async () => {
    mockProviderFetch({ marineFailure: true, weatherFailure: true });
    await expect(
      fetchCoastalBrief("mombasa", new Date("2026-10-29T12:30:00Z")),
    ).rejects.toBeInstanceOf(CoastalBriefUnavailableError);
  });
});
