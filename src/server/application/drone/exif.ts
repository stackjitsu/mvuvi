// Minimal, bounds-checked JPEG metadata reader for drone photos
// (docs/contracts/drone-waste-surveys-v1.md). Reads only what the survey
// needs: pixel size (SOF), EXIF DateTimeOriginal and GPS, and DJI XMP
// RelativeAltitude, GimbalPitchDegree and FlightYawDegree. Pure and
// dependency-free so the browser can preview the same result the server
// stores; the server always re-reads the file and never trusts client values.

export type DroneImageMetadata = {
  widthPx: number;
  heightPx: number;
  capturedAt: Date | null;
  latitude: number | null;
  longitude: number | null;
  relativeAltitudeM: number | null;
  gimbalPitchDeg: number | null;
  yawDeg: number | null;
  /** True when the file carried any of the fields above besides size. */
  hasMetadata: boolean;
};

/** Camera clocks carry no zone unless OffsetTimeOriginal is set; sites are in Kenya. */
export const DEFAULT_CAPTURE_OFFSET = "+03:00";

const EXIF_HEADER = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00]; // "Exif\0\0"
const XMP_HEADER = "http://ns.adobe.com/xap/1.0/\0";
const MAX_IFD_ENTRIES = 512;

/** Returns null when the bytes are not a JPEG with a readable frame header. */
export function readJpegMetadata(bytes: Uint8Array): DroneImageMetadata | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let width = 0;
  let height = 0;
  let exif: ExifFields = {};
  let xmp: string | null = null;
  let pos = 2;
  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) break;
    const marker = bytes[pos + 1];
    if (marker === 0xff) {
      pos += 1;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const length = (bytes[pos + 2] << 8) | bytes[pos + 3];
    if (length < 2 || pos + 2 + length > bytes.length) break;
    const segment = bytes.subarray(pos + 4, pos + 2 + length);
    if (marker === 0xe1) {
      if (startsWith(segment, EXIF_HEADER)) {
        exif = { ...exif, ...readTiff(segment.subarray(EXIF_HEADER.length)) };
      } else if (startsWithText(segment, XMP_HEADER) && xmp === null) {
        xmp = new TextDecoder("utf-8", { fatal: false }).decode(
          segment.subarray(XMP_HEADER.length),
        );
      }
    } else if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc &&
      segment.length >= 5 &&
      width === 0
    ) {
      height = (segment[1] << 8) | segment[2];
      width = (segment[3] << 8) | segment[4];
    }
    pos += 2 + length;
  }
  if (width < 1 || height < 1) return null;

  const dji = xmp ? readDjiXmp(xmp) : {};
  let latitude = exif.latitude ?? null;
  let longitude = exif.longitude ?? null;
  if (latitude === null || longitude === null) {
    latitude = dji.latitude ?? null;
    longitude = dji.longitude ?? null;
  }
  if (!validPosition(latitude, longitude)) {
    latitude = null;
    longitude = null;
  }
  const capturedAt = exif.dateTimeOriginal
    ? parseExifDate(exif.dateTimeOriginal, exif.offsetTimeOriginal)
    : null;
  const relativeAltitudeM = inRange(dji.relativeAltitude, -500, 10_000);
  const gimbalPitchDeg = inRange(dji.gimbalPitch, -90, 90);
  const yawDeg = inRange(dji.flightYaw, -360, 360);
  return {
    widthPx: width,
    heightPx: height,
    capturedAt,
    latitude,
    longitude,
    relativeAltitudeM,
    gimbalPitchDeg,
    yawDeg,
    hasMetadata:
      capturedAt !== null ||
      latitude !== null ||
      relativeAltitudeM !== null ||
      gimbalPitchDeg !== null ||
      yawDeg !== null,
  };
}

type ExifFields = {
  dateTimeOriginal?: string;
  offsetTimeOriginal?: string;
  latitude?: number | null;
  longitude?: number | null;
};

function readTiff(tiff: Uint8Array): ExifFields {
  if (tiff.length < 8) return {};
  const little = tiff[0] === 0x49 && tiff[1] === 0x49;
  const big = tiff[0] === 0x4d && tiff[1] === 0x4d;
  if (!little && !big) return {};
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const u16 = (offset: number) => view.getUint16(offset, little);
  const u32 = (offset: number) => view.getUint32(offset, little);
  if (u16(2) !== 42) return {};

  type Entry = { type: number; count: number; valueOffset: number };
  const sizes: Record<number, number> = {
    1: 1,
    2: 1,
    3: 2,
    4: 4,
    5: 8,
    7: 1,
    9: 4,
    10: 8,
    13: 4,
  };
  const readIfd = (offset: number): Map<number, Entry> => {
    const entries = new Map<number, Entry>();
    if (offset < 8 || offset + 2 > tiff.length) return entries;
    const count = u16(offset);
    if (count > MAX_IFD_ENTRIES || offset + 2 + count * 12 > tiff.length)
      return entries;
    for (let i = 0; i < count; i += 1) {
      const at = offset + 2 + i * 12;
      const type = u16(at + 2);
      const n = u32(at + 4);
      const size = sizes[type];
      if (!size || n > 65_535) continue;
      const total = size * n;
      const valueOffset = total <= 4 ? at + 8 : u32(at + 8);
      if (valueOffset + total > tiff.length) continue;
      entries.set(u16(at), { type, count: n, valueOffset });
    }
    return entries;
  };
  const ascii = (entry: Entry | undefined): string | undefined => {
    if (!entry || entry.type !== 2) return undefined;
    let text = "";
    for (let i = 0; i < entry.count; i += 1) {
      const code = tiff[entry.valueOffset + i];
      if (code === 0) break;
      text += String.fromCharCode(code);
    }
    return text.trim() || undefined;
  };
  const pointer = (entry: Entry | undefined): number | null =>
    entry && (entry.type === 4 || entry.type === 13) && entry.count === 1
      ? u32(entry.valueOffset)
      : null;
  const rationals = (entry: Entry | undefined): number[] | null => {
    if (!entry || entry.type !== 5 || entry.count < 1) return null;
    const values: number[] = [];
    for (let i = 0; i < entry.count; i += 1) {
      const numerator = u32(entry.valueOffset + i * 8);
      const denominator = u32(entry.valueOffset + i * 8 + 4);
      if (denominator === 0) return null;
      values.push(numerator / denominator);
    }
    return values;
  };

  const ifd0 = readIfd(u32(4));
  const fields: ExifFields = {};
  const exifPointer = pointer(ifd0.get(0x8769));
  if (exifPointer !== null) {
    const exifIfd = readIfd(exifPointer);
    fields.dateTimeOriginal = ascii(exifIfd.get(0x9003));
    fields.offsetTimeOriginal = ascii(exifIfd.get(0x9011));
  }
  const gpsPointer = pointer(ifd0.get(0x8825));
  if (gpsPointer !== null) {
    const gps = readIfd(gpsPointer);
    const toDegrees = (parts: number[] | null, ref: string | undefined) => {
      if (!parts || parts.length !== 3 || !ref) return null;
      const value = parts[0] + parts[1] / 60 + parts[2] / 3600;
      if (!Number.isFinite(value)) return null;
      return ref === "S" || ref === "W" ? -value : value;
    };
    fields.latitude = toDegrees(rationals(gps.get(2)), ascii(gps.get(1)));
    fields.longitude = toDegrees(rationals(gps.get(4)), ascii(gps.get(3)));
  }
  return fields;
}

type DjiFields = {
  relativeAltitude?: number | null;
  gimbalPitch?: number | null;
  flightYaw?: number | null;
  latitude?: number | null;
  longitude?: number | null;
};

/** Reads DJI `drone-dji:` values written as attributes or as elements. */
export function readDjiXmp(xmp: string): DjiFields {
  const read = (...names: string[]): number | null => {
    for (const name of names) {
      const attribute = new RegExp(
        `drone-dji:${name}\\s*=\\s*["']([^"'<>]{1,40})["']`,
      ).exec(xmp);
      const element = new RegExp(
        `<drone-dji:${name}>\\s*([^<]{1,40}?)\\s*</drone-dji:${name}>`,
      ).exec(xmp);
      const raw = attribute?.[1] ?? element?.[1];
      if (raw === undefined) continue;
      const value = Number(raw.trim());
      if (Number.isFinite(value)) return value;
    }
    return null;
  };
  return {
    relativeAltitude: read("RelativeAltitude"),
    gimbalPitch: read("GimbalPitchDegree"),
    flightYaw: read("FlightYawDegree"),
    latitude: read("GpsLatitude"),
    // Some DJI firmware spells it "GpsLongtitude".
    longitude: read("GpsLongitude", "GpsLongtitude"),
  };
}

/** "YYYY:MM:DD HH:MM:SS" plus an optional "+HH:MM" offset. */
export function parseExifDate(
  value: string,
  offset: string | undefined,
): Date | null {
  const match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(
    value,
  );
  if (!match) return null;
  const [, y, mo, d, h, mi, s] = match;
  const zone =
    offset && /^[+-]\d{2}:\d{2}$/.test(offset)
      ? offset
      : DEFAULT_CAPTURE_OFFSET;
  const year = Number(y);
  if (year < 2000 || year > 2100) return null;
  const date = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${zone}`);
  if (!Number.isFinite(date.getTime())) return null;
  // Reject rolled-over values such as 2026:02:31.
  const check = new Date(date.getTime() + zoneMinutes(zone) * 60_000);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== Number(mo) ||
    check.getUTCDate() !== Number(d)
  )
    return null;
  return date;
}

function zoneMinutes(zone: string): number {
  const sign = zone.startsWith("-") ? -1 : 1;
  const [hours, minutes] = zone.slice(1).split(":").map(Number);
  return sign * (hours * 60 + minutes);
}

function validPosition(
  latitude: number | null,
  longitude: number | null,
): boolean {
  if (latitude === null || longitude === null) return false;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return false;
  // Drones write 0,0 when they had no satellite fix.
  return !(latitude === 0 && longitude === 0);
}

function inRange(
  value: number | null | undefined,
  min: number,
  max: number,
): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : null;
}

function startsWith(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  return prefix.every((value, index) => bytes[index] === value);
}

function startsWithText(bytes: Uint8Array, prefix: string): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i += 1)
    if (bytes[i] !== prefix.charCodeAt(i)) return false;
  return true;
}
