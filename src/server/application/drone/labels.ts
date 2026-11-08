// YOLO-format training labels from checked human counts, for retraining a
// future detector (drone-waste-surveys-v1). ML stays off in v1; this only
// exports what people counted.

import { WASTE_CATEGORIES, type CountPoint, type TileState } from "./counts";

/**
 * People place points, not boxes. Each point becomes a fixed-size square
 * box centred on it; the export README says so.
 */
export const LABEL_BOX_PX = 32;

export type LabelImage = {
  id: string;
  sha256: string;
  widthPx: number;
  heightPx: number;
  tiles: Array<{ state: TileState; points: CountPoint[]; hasCounts: boolean }>;
};

export type LabelPlan = {
  included: Array<{ imageId: string; sha256: string; lines: string[] }>;
  excluded: Array<{
    imageId: string;
    sha256: string;
    reason: "not_fully_checked" | "unusable_tile" | "counts_without_points";
  }>;
};

/** "class cx cy w h", normalised to the image, 6 decimals. */
export function yoloLine(
  point: CountPoint,
  widthPx: number,
  heightPx: number,
  boxPx = LABEL_BOX_PX,
): string {
  const half = boxPx / 2;
  const left = Math.max(0, point.x - half);
  const right = Math.min(widthPx, point.x + half);
  const top = Math.max(0, point.y - half);
  const bottom = Math.min(heightPx, point.y + half);
  const classId = WASTE_CATEGORIES.indexOf(point.category);
  const f = (value: number) => value.toFixed(6);
  return [
    classId,
    f((left + right) / 2 / widthPx),
    f((top + bottom) / 2 / heightPx),
    f((right - left) / widthPx),
    f((bottom - top) / heightPx),
  ].join(" ");
}

/**
 * An image is exported only when every tile is checked and agreed, and every
 * counted item has a point; otherwise unlabelled waste would teach a
 * detector that waste is background.
 */
export function planLabelExport(images: LabelImage[]): LabelPlan {
  const plan: LabelPlan = { included: [], excluded: [] };
  for (const image of images) {
    if (image.tiles.some((tile) => tile.state === "agreed_unusable")) {
      plan.excluded.push({
        imageId: image.id,
        sha256: image.sha256,
        reason: "unusable_tile",
      });
      continue;
    }
    if (
      image.tiles.length === 0 ||
      image.tiles.some((tile) => tile.state !== "agreed")
    ) {
      plan.excluded.push({
        imageId: image.id,
        sha256: image.sha256,
        reason: "not_fully_checked",
      });
      continue;
    }
    if (
      image.tiles.some((tile) => tile.hasCounts && tile.points.length === 0)
    ) {
      plan.excluded.push({
        imageId: image.id,
        sha256: image.sha256,
        reason: "counts_without_points",
      });
      continue;
    }
    plan.included.push({
      imageId: image.id,
      sha256: image.sha256,
      lines: image.tiles.flatMap((tile) =>
        tile.points.map((point) =>
          yoloLine(point, image.widthPx, image.heightPx),
        ),
      ),
    });
  }
  return plan;
}

export function labelReadme(input: {
  flightNumber: string;
  includesImages: boolean;
}): string {
  return [
    `Mvuvi drone waste labels for flight ${input.flightNumber}`,
    "",
    "Format: YOLO (one labels/<image>.txt per image; 'class cx cy w h', normalised).",
    `Classes (classes.txt order): ${WASTE_CATEGORIES.join(", ")}.`,
    `Boxes are fixed ${LABEL_BOX_PX} x ${LABEL_BOX_PX} px squares centred on points placed by people; they are not drawn outlines.`,
    "Only images whose every tile was counted twice by different people, with agreeing counts, are included.",
    input.includesImages
      ? "Images are included: the exporting person confirmed they contain no identifiable people."
      : "Images are not included. Match labels to originals with images.txt (sha256).",
    "Counts are human counts. No machine-learning output is included.",
    "",
  ].join("\n");
}
