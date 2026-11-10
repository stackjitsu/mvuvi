const SUPPORTED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function isSupportedPhoto(file: File): boolean {
  if (SUPPORTED_MEDIA_TYPES.has(file.type.toLowerCase())) return true;
  if (file.type) return false;

  return /\.(?:jpe?g|png|webp)$/iu.test(file.name);
}
