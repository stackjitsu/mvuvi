export const COASTAL_AREA_IDS = ["mombasa", "kilifi", "kwale", "lamu"] as const;

export type CoastalAreaId = (typeof COASTAL_AREA_IDS)[number];

export type CoastalForecastHour = {
  validAt: string;
  marine: {
    waveHeightM: number | null;
    waveDirectionDeg: number | null;
    wavePeriodSec: number | null;
  } | null;
  weather: {
    airTemperatureC: number | null;
    windSpeedKph: number | null;
    windDirectionDeg: number | null;
    windGustsKph: number | null;
    precipitationMm: number | null;
  } | null;
};

export type CoastalBriefResponse = {
  area: CoastalAreaId;
  checkedAt: string;
  models: {
    marine: {
      status: "available" | "unavailable";
      name: "ECMWF WAM";
      provider: "European Centre for Medium-Range Weather Forecasts";
      attributionUrl: "https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-wam";
    };
    weather: {
      status: "available" | "unavailable";
      name: "ECMWF IFS";
      provider: "European Centre for Medium-Range Weather Forecasts";
      attributionUrl: "https://www.ecmwf.int/en/forecasts/dataset/ecmwf-real-time-forecasts-ifs";
    };
    distributor: {
      name: "Open-Meteo";
      attributionUrl: "https://open-meteo.com/";
      marineApiUrl: "https://open-meteo.com/en/docs/marine-weather-api";
      weatherApiUrl: "https://open-meteo.com/en/docs";
      termsUrl: "https://open-meteo.com/en/terms";
    };
  };
  hours: CoastalForecastHour[];
};

export type ReviewerCoastalAreaBrief =
  | {
      area: CoastalAreaId;
      status: "available";
      brief: CoastalBriefResponse;
    }
  | {
      area: CoastalAreaId;
      status: "unavailable";
    };

export type ReviewerCoastalMapResponse = {
  checkedAt: string;
  refreshAfterSeconds: 1_800;
  areas: ReviewerCoastalAreaBrief[];
};
