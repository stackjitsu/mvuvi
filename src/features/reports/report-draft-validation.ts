const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_DESCRIPTION_CODE_POINTS = 1_000;
const SUPPORTED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type ReportFormField =
  | "photo"
  | "observedAt"
  | "latitude"
  | "longitude"
  | "locationConfirmation"
  | "description";

export type ReportFormErrors = Partial<Record<ReportFormField, string>>;

export function validateReportDraftFields({
  photo,
  observedAt,
  latitude,
  longitude,
  confirmedLocation,
  description,
}: {
  photo: File | null;
  observedAt: string;
  latitude: string;
  longitude: string;
  confirmedLocation: boolean;
  description: string;
}): ReportFormErrors {
  const errors: ReportFormErrors = {};

  if (!photo) {
    errors.photo = "Choose one JPEG, PNG, or WebP photo.";
  } else if (photo.size > MAX_PHOTO_BYTES) {
    errors.photo = "Choose a photo no larger than 10 MiB.";
  } else if (!isSupportedPhoto(photo)) {
    errors.photo = "Choose a JPEG, PNG, or WebP photo.";
  }

  const observedDate = new Date(observedAt);
  if (!observedAt || Number.isNaN(observedDate.getTime())) {
    errors.observedAt = "Enter the date and time you observed this.";
  }

  const lat = Number(latitude);
  if (!latitude || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    errors.latitude = "Enter a latitude between −90 and 90.";
  }

  const lon = Number(longitude);
  if (!longitude || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    errors.longitude = "Enter a longitude between −180 and 180.";
  }

  if (!confirmedLocation) {
    errors.locationConfirmation =
      "Confirm that these coordinates are correct for this observation.";
  }

  if ([...description].length > MAX_DESCRIPTION_CODE_POINTS) {
    errors.description =
      "Description must be 1,000 Unicode code points or fewer.";
  }

  return errors;
}

export function isSupportedPhoto(file: File): boolean {
  if (SUPPORTED_MEDIA_TYPES.has(file.type.toLowerCase())) return true;
  if (file.type) return false;

  return /\.(?:jpe?g|png|webp)$/iu.test(file.name);
}
