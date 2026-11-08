// Approximate ground area for drone photos (drone-waste-surveys-v1, "Ground
// area"). Always labelled approximate in the UI. Pure functions.

export type CameraPreset = {
  sensorWidthMm: number;
  sensorHeightMm: number;
  focalLengthMm: number;
  imageWidthPx: number;
  imageHeightPx: number;
};

/** Nadir means gimbal pitch between -80 and -90 degrees, inclusive. */
export const NADIR_PITCH_MIN_DEG = -90;
export const NADIR_PITCH_MAX_DEG = -80;
/** A photo whose aspect differs from the preset by more than this is not that camera's full frame. */
export const ASPECT_TOLERANCE = 0.02;
export const DEFAULT_TILE_COLUMNS = 4;
export const DEFAULT_TILE_ROWS = 3;

export function isNadir(gimbalPitchDeg: number | null | undefined): boolean {
  return (
    typeof gimbalPitchDeg === "number" &&
    Number.isFinite(gimbalPitchDeg) &&
    gimbalPitchDeg >= NADIR_PITCH_MIN_DEG &&
    gimbalPitchDeg <= NADIR_PITCH_MAX_DEG
  );
}

/**
 * GSD in metres per pixel:
 * (sensorWidthMm x altitudeM) / (focalLengthMm x imageWidthPx).
 * Uses the photo's own pixel width so a downscaled copy of the full frame
 * still gives the right ground size per pixel.
 */
export function groundSampleDistanceM(
  preset: Pick<CameraPreset, "sensorWidthMm" | "focalLengthMm">,
  altitudeM: number,
  imageWidthPx: number,
): number | null {
  if (
    !(altitudeM > 0) ||
    !(imageWidthPx > 0) ||
    !(preset.sensorWidthMm > 0) ||
    !(preset.focalLengthMm > 0)
  )
    return null;
  const gsd =
    (preset.sensorWidthMm * altitudeM) / (preset.focalLengthMm * imageWidthPx);
  return Number.isFinite(gsd) ? gsd : null;
}

export type ImageArea = {
  /** Metres per pixel, or null when area cannot be estimated. */
  gsdM: number | null;
  footprintSqm: number | null;
  /** Why area is null; null when it was estimated. */
  reason: "no_preset" | "no_altitude" | "not_nadir" | "aspect_mismatch" | null;
};

export function imageGroundArea(input: {
  preset: CameraPreset | null;
  widthPx: number;
  heightPx: number;
  relativeAltitudeM: number | null;
  gimbalPitchDeg: number | null;
}): ImageArea {
  const none = (reason: ImageArea["reason"]): ImageArea => ({
    gsdM: null,
    footprintSqm: null,
    reason,
  });
  if (!input.preset) return none("no_preset");
  if (input.relativeAltitudeM === null || !(input.relativeAltitudeM > 0))
    return none("no_altitude");
  if (!isNadir(input.gimbalPitchDeg)) return none("not_nadir");
  const presetAspect = input.preset.imageWidthPx / input.preset.imageHeightPx;
  const aspect = input.widthPx / input.heightPx;
  if (Math.abs(aspect - presetAspect) / presetAspect > ASPECT_TOLERANCE)
    return none("aspect_mismatch");
  const gsdM = groundSampleDistanceM(
    input.preset,
    input.relativeAltitudeM,
    input.widthPx,
  );
  if (gsdM === null) return none("no_altitude");
  return {
    gsdM,
    footprintSqm: input.widthPx * gsdM * (input.heightPx * gsdM),
    reason: null,
  };
}

export type TileRect = {
  row: number;
  col: number;
  x: number;
  y: number;
  widthPx: number;
  heightPx: number;
  areaSqm: number | null;
};

/**
 * Fixed pixel rectangles over the original image (default 4 columns x 3
 * rows). Edges are integer pixels; the last row/column absorbs remainders,
 * so the tiles cover the image exactly once.
 */
export function tileGrid(
  widthPx: number,
  heightPx: number,
  gsdM: number | null,
  columns = DEFAULT_TILE_COLUMNS,
  rows = DEFAULT_TILE_ROWS,
): TileRect[] {
  const tiles: TileRect[] = [];
  for (let row = 0; row < rows; row += 1) {
    const y = Math.floor((row * heightPx) / rows);
    const bottom = Math.floor(((row + 1) * heightPx) / rows);
    for (let col = 0; col < columns; col += 1) {
      const x = Math.floor((col * widthPx) / columns);
      const right = Math.floor(((col + 1) * widthPx) / columns);
      const w = right - x;
      const h = bottom - y;
      tiles.push({
        row,
        col,
        x,
        y,
        widthPx: w,
        heightPx: h,
        areaSqm: gsdM === null ? null : w * h * gsdM * gsdM,
      });
    }
  }
  return tiles;
}
