import { createHash, randomBytes } from "node:crypto";

// Per-device bearer credentials. Only the sha256 hash is stored; the plain
// value is returned once when a BMU user pairs the device. The credential has
// 256 bits of entropy, so a fast hash is sufficient (no password stretching).
const PREFIX = "mvt_";

export function generateDeviceCredential(): {
  credential: string;
  credentialHash: string;
} {
  const credential = `${PREFIX}${randomBytes(32).toString("base64url")}`;
  return { credential, credentialHash: hashDeviceCredential(credential) };
}

export function hashDeviceCredential(credential: string): string {
  return createHash("sha256").update(credential, "utf8").digest("hex");
}
