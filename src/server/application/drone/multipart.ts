import { DroneApiError } from "./http";

// Bounded multipart reading for drone image uploads, following the report
// intake validation: check Content-Length first, then stop reading the body
// as soon as it passes the limit, before FormData parsing buffers it.

export const MAX_DRONE_IMAGE_BYTES = 25 * 1024 * 1024;
export const MAX_DRONE_MULTIPART_BYTES = MAX_DRONE_IMAGE_BYTES + 64 * 1024;

function tooLarge() {
  return new DroneApiError(
    413,
    "IMAGE_TOO_LARGE",
    "Each drone image must be 25 MB or smaller.",
  );
}

function unreadable() {
  return new DroneApiError(
    400,
    "INVALID_FORM",
    "The multipart request could not be read.",
  );
}

export async function readBoundedFormData(
  request: Request,
  maxBytes = MAX_DRONE_MULTIPART_BYTES,
): Promise<FormData> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;"))
    throw new DroneApiError(
      400,
      "INVALID_FORM",
      "Submit a multipart/form-data request.",
    );
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    if (!/^\d+$/.test(declared)) throw unreadable();
    if (BigInt(declared) > BigInt(maxBytes)) {
      await request.body?.cancel().catch(() => undefined);
      throw tooLarge();
    }
  }
  const reader = request.body?.getReader();
  if (!reader) throw unreadable();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (total + value.byteLength > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw tooLarge();
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } catch (error) {
    if (error instanceof DroneApiError) throw error;
    await reader.cancel().catch(() => undefined);
    throw unreadable();
  } finally {
    reader.releaseLock();
  }
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  try {
    return await new Request(request.url, {
      method: request.method,
      headers,
      body: Buffer.concat(chunks, total),
    }).formData();
  } catch {
    throw unreadable();
  }
}
