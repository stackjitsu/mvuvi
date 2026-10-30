// Deliberately synthetic UI fixtures. Never merge these with report, reviewer,
// catch, provider, or model-service data.
export const syntheticMarineSample = {
  areaLabel: "Synthetic test zone (no real geography)",
  validityLabel: "06:00–12:00 EAT (illustrative test window)",
  sourceLabel: "Generated UI fixture — no weather provider connected",
  windSpeedKnots: 12,
  waveHeightMeters: 0.8,
} as const;

export const syntheticTrendSample = [
  { period: "Sample period A", wasteSubmissions: 7, fieldObservations: 5 },
  { period: "Sample period B", wasteSubmissions: 9, fieldObservations: 6 },
  { period: "Sample period C", wasteSubmissions: 11, fieldObservations: 8 },
] as const;

export const syntheticUssdPoints = {
  balance: 120,
  sourceLabel: "Fictional points balance — simulation only",
} as const;

export const syntheticWaterSamples = [
  {
    sourceLabel: "Synthetic scenario A — no sensor/API connected",
    readings: [
      { label: "Water temperature", value: "27.4", unit: "°C" },
      { label: "pH", value: "8.1", unit: "" },
      { label: "Dissolved oxygen", value: "6.2", unit: "mg/L" },
      { label: "Salinity", value: "35", unit: "PSU" },
    ],
  },
  {
    sourceLabel: "Synthetic scenario B — no sensor/API connected",
    readings: [
      { label: "Water temperature", value: "26.9", unit: "°C" },
      { label: "pH", value: "7.8", unit: "" },
      { label: "Dissolved oxygen", value: "5.7", unit: "mg/L" },
      { label: "Salinity", value: "34.8", unit: "PSU" },
    ],
  },
  {
    sourceLabel: "Synthetic scenario C — no sensor/API connected",
    readings: [
      { label: "Water temperature", value: "28.1", unit: "°C" },
      { label: "pH", value: "8.3", unit: "" },
      { label: "Dissolved oxygen", value: "6.5", unit: "mg/L" },
      { label: "Salinity", value: "35.2", unit: "PSU" },
    ],
  },
] as const;

export const syntheticWaterSample = syntheticWaterSamples[0];

export const syntheticHotspotSample = [
  {
    cellLabel: "Fictional 1 km grid A",
    reportCount: 8,
    contributorBand: "5+ synthetic test accounts",
    suppressed: false,
  },
  {
    cellLabel: "Fictional 1 km grid B",
    reportCount: null,
    contributorBand: null,
    suppressed: true,
  },
] as const;
