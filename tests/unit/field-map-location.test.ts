import { describe, expect, it } from "vitest";
import {
  normalizeMapClick,
  parseMapCoordinates,
} from "../../src/features/field-inputs/map-location-picker";

describe("opt-in map coordinate boundary", () => {
  it("accepts the equator, prime meridian and WGS84 boundaries", () => {
    expect(parseMapCoordinates("0", "0")).toEqual({
      latitude: 0,
      longitude: 0,
    });
    expect(parseMapCoordinates("-90", "180")).toEqual({
      latitude: -90,
      longitude: 180,
    });
    expect(parseMapCoordinates("90", "-180")).toEqual({
      latitude: 90,
      longitude: -180,
    });
    expect(parseMapCoordinates(" -4.0435 ", "39.6682")).toEqual({
      latitude: -4.0435,
      longitude: 39.6682,
    });
  });
  it.each([
    ["", "39"],
    ["-4", ""],
    [" ", "0"],
    ["0", "\t"],
    ["NaN", "39"],
    ["Infinity", "0"],
    ["0", "-Infinity"],
    ["90.001", "0"],
    ["-90.001", "0"],
    ["0", "180.001"],
    ["0", "-180.001"],
    ["not a location", "39"],
  ])("does not invent a selected pin for invalid pair (%s, %s)", (lat, lon) => {
    expect(parseMapCoordinates(lat, lon)).toBeNull();
  });
  it("bounds clicked latitude and wraps repeated world longitude", () => {
    expect(normalizeMapClick(91, 541)).toEqual({
      latitude: 90,
      longitude: -179,
    });
    expect(normalizeMapClick(-91, -541)).toEqual({
      latitude: -90,
      longitude: 179,
    });
    expect(normalizeMapClick(0, 0)).toEqual({ latitude: 0, longitude: 0 });
    expect(normalizeMapClick(-4.0435, 39.6682)?.longitude).toBeCloseTo(39.6682);
    expect(normalizeMapClick(NaN, 0)).toBeNull();
    expect(normalizeMapClick(0, Infinity)).toBeNull();
  });
});
