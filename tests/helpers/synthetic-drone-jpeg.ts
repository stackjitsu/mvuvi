// SYNTHETIC test fixture builder. Produces small JPEG-structured byte arrays
// with synthetic EXIF (DateTimeOriginal, GPS) and DJI-style XMP
// (drone-dji:RelativeAltitude, GimbalPitchDegree, FlightYawDegree). These
// are not real drone photos: the scan data is a placeholder, so they are not
// meant to be decoded as pictures. No real drone photo is committed.

export type SyntheticDroneJpegOptions = {
  width?: number;
  height?: number;
  latitude?: number;
  longitude?: number;
  dateTimeOriginal?: string;
  offsetTimeOriginal?: string;
  relativeAltitude?: string;
  gimbalPitch?: string;
  flightYaw?: string;
  xmpLatitude?: string;
  xmpLongitudeTypo?: string;
  xmpForm?: "attribute" | "element";
  bigEndian?: boolean;
  /** Extra bytes to make files of different hashes / sizes. */
  padding?: number;
  /** Omit the frame header (SOF) to simulate a broken file. */
  omitFrame?: boolean;
};

type Entry = { tag: number; type: number; count: number; data: Uint8Array };

function ascii(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length + 1);
  for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i);
  return bytes;
}

function buildIfd(
  entries: Entry[],
  offset: number,
  little: boolean,
): Uint8Array {
  const headerSize = 2 + entries.length * 12 + 4;
  const extra = entries.reduce(
    (sum, entry) => sum + (entry.data.length > 4 ? entry.data.length : 0),
    0,
  );
  const out = new Uint8Array(headerSize + extra);
  const view = new DataView(out.buffer);
  view.setUint16(0, entries.length, little);
  let dataOffset = headerSize;
  entries.forEach((entry, index) => {
    const at = 2 + index * 12;
    view.setUint16(at, entry.tag, little);
    view.setUint16(at + 2, entry.type, little);
    view.setUint32(at + 4, entry.count, little);
    if (entry.data.length <= 4) out.set(entry.data, at + 8);
    else {
      view.setUint32(at + 8, offset + dataOffset, little);
      out.set(entry.data, dataOffset);
      dataOffset += entry.data.length;
    }
  });
  view.setUint32(2 + entries.length * 12, 0, little);
  return out;
}

function u32(value: number, little: boolean): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, little);
  return out;
}

function rationals(values: Array<[number, number]>, little: boolean) {
  const out = new Uint8Array(values.length * 8);
  const view = new DataView(out.buffer);
  values.forEach(([n, d], index) => {
    view.setUint32(index * 8, n, little);
    view.setUint32(index * 8 + 4, d, little);
  });
  return out;
}

function dms(value: number): Array<[number, number]> {
  const abs = Math.abs(value);
  const degrees = Math.floor(abs);
  const minutesFloat = (abs - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = (minutesFloat - minutes) * 60;
  return [
    [degrees, 1],
    [minutes, 1],
    [Math.round(seconds * 10000), 10000],
  ];
}

function tiff(options: SyntheticDroneJpegOptions): Uint8Array | null {
  const little = !options.bigEndian;
  const exifEntries: Entry[] = [];
  if (options.dateTimeOriginal)
    exifEntries.push({
      tag: 0x9003,
      type: 2,
      count: options.dateTimeOriginal.length + 1,
      data: ascii(options.dateTimeOriginal),
    });
  if (options.offsetTimeOriginal)
    exifEntries.push({
      tag: 0x9011,
      type: 2,
      count: options.offsetTimeOriginal.length + 1,
      data: ascii(options.offsetTimeOriginal),
    });
  const gpsEntries: Entry[] = [];
  if (options.latitude !== undefined && options.longitude !== undefined) {
    gpsEntries.push(
      {
        tag: 1,
        type: 2,
        count: 2,
        data: ascii(options.latitude < 0 ? "S" : "N"),
      },
      {
        tag: 2,
        type: 5,
        count: 3,
        data: rationals(dms(options.latitude), little),
      },
      {
        tag: 3,
        type: 2,
        count: 2,
        data: ascii(options.longitude < 0 ? "W" : "E"),
      },
      {
        tag: 4,
        type: 5,
        count: 3,
        data: rationals(dms(options.longitude), little),
      },
    );
  }
  if (!exifEntries.length && !gpsEntries.length) return null;
  const pointerCount =
    (exifEntries.length ? 1 : 0) + (gpsEntries.length ? 1 : 0);
  const ifd0Offset = 8;
  const ifd0Size = 2 + pointerCount * 12 + 4;
  let next = ifd0Offset + ifd0Size;
  const blobs: Uint8Array[] = [];
  const pointers: Entry[] = [];
  if (exifEntries.length) {
    const blob = buildIfd(exifEntries, next, little);
    pointers.push({ tag: 0x8769, type: 4, count: 1, data: u32(next, little) });
    blobs.push(blob);
    next += blob.length;
  }
  if (gpsEntries.length) {
    const blob = buildIfd(gpsEntries, next, little);
    pointers.push({ tag: 0x8825, type: 4, count: 1, data: u32(next, little) });
    blobs.push(blob);
    next += blob.length;
  }
  const header = new Uint8Array(8);
  const view = new DataView(header.buffer);
  header[0] = little ? 0x49 : 0x4d;
  header[1] = header[0];
  view.setUint16(2, 42, little);
  view.setUint32(4, ifd0Offset, little);
  return concat([header, buildIfd(pointers, ifd0Offset, little), ...blobs]);
}

function xmp(options: SyntheticDroneJpegOptions): string | null {
  const fields: Array<[string, string]> = [];
  if (options.relativeAltitude !== undefined)
    fields.push(["RelativeAltitude", options.relativeAltitude]);
  if (options.gimbalPitch !== undefined)
    fields.push(["GimbalPitchDegree", options.gimbalPitch]);
  if (options.flightYaw !== undefined)
    fields.push(["FlightYawDegree", options.flightYaw]);
  if (options.xmpLatitude !== undefined)
    fields.push(["GpsLatitude", options.xmpLatitude]);
  if (options.xmpLongitudeTypo !== undefined)
    fields.push(["GpsLongtitude", options.xmpLongitudeTypo]);
  if (!fields.length) return null;
  const body =
    options.xmpForm === "element"
      ? `<rdf:Description rdf:about="SYNTHETIC" xmlns:drone-dji="http://www.dji.com/drone-dji/1.0/">${fields
          .map(
            ([name, value]) =>
              `<drone-dji:${name}>${value}</drone-dji:${name}>`,
          )
          .join("")}</rdf:Description>`
      : `<rdf:Description rdf:about="SYNTHETIC" xmlns:drone-dji="http://www.dji.com/drone-dji/1.0/" ${fields
          .map(([name, value]) => `drone-dji:${name}="${value}"`)
          .join(" ")}/>`;
  return `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">${body}</rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
}

function segment(marker: number, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(4 + payload.length);
  out[0] = 0xff;
  out[1] = marker;
  out[2] = ((payload.length + 2) >> 8) & 0xff;
  out[3] = (payload.length + 2) & 0xff;
  out.set(payload, 4);
  return out;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function syntheticDroneJpeg(
  options: SyntheticDroneJpegOptions = {},
): Uint8Array {
  const width = options.width ?? 4000;
  const height = options.height ?? 3000;
  const parts: Uint8Array[] = [new Uint8Array([0xff, 0xd8])];
  const exif = tiff(options);
  if (exif)
    parts.push(
      segment(
        0xe1,
        concat([new Uint8Array([0x45, 0x78, 0x69, 0x66, 0, 0]), exif]),
      ),
    );
  const packet = xmp(options);
  if (packet)
    parts.push(
      segment(
        0xe1,
        new TextEncoder().encode(`http://ns.adobe.com/xap/1.0/\0${packet}`),
      ),
    );
  // A comment segment labels the bytes as synthetic.
  parts.push(
    segment(
      0xfe,
      new TextEncoder().encode(
        `SYNTHETIC MVUVI TEST IMAGE${"#".repeat(options.padding ?? 0)}`,
      ),
    ),
  );
  if (!options.omitFrame)
    parts.push(
      segment(
        0xc0,
        new Uint8Array([
          8,
          (height >> 8) & 0xff,
          height & 0xff,
          (width >> 8) & 0xff,
          width & 0xff,
          3,
          1,
          0x22,
          0,
          2,
          0x11,
          1,
          3,
          0x11,
          1,
        ]),
      ),
    );
  parts.push(
    segment(0xda, new Uint8Array([3, 1, 0, 2, 0x11, 3, 0x11, 0, 0x3f, 0])),
    new Uint8Array([0x00, 0x00, 0x00, 0x00]),
    new Uint8Array([0xff, 0xd9]),
  );
  return concat(parts);
}

/** DJI-like nadir photo over the synthetic demo route (SYNTHETIC). */
export function syntheticNadirPhoto(
  overrides: SyntheticDroneJpegOptions = {},
): Uint8Array {
  return syntheticDroneJpeg({
    width: 5472,
    height: 3648,
    latitude: -4.0436,
    longitude: 39.6683,
    dateTimeOriginal: "2026:11:01 07:30:00",
    relativeAltitude: "+40.00",
    gimbalPitch: "-90.0",
    flightYaw: "+12.5",
    ...overrides,
  });
}
