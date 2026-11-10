import { validationError } from "./errors";

export type LocationSource = "manual_entry" | "browser_geolocation";

export type PhotoInput = {
  bytes: Uint8Array;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
};

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_MULTIPART_BYTES = MAX_PHOTO_BYTES + 64 * 1024;

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseIdempotencyKey(value: string | null): string {
  if (!value || !UUID_V4.test(value)) {
    throw validationError({
      "Idempotency-Key": ["Provide a UUIDv4 idempotency key."],
    });
  }
  return value.toLowerCase();
}
