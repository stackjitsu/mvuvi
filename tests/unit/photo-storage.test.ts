import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  getRuntimePhotoStorage,
  PrivateFilesystemPhotoStorage,
} from "../../src/server/application/reports/photo-storage";
import { JPEG_BYTES, validPhoto } from "./report-test-helpers";

describe("private filesystem photo storage", () => {
  it("stores readable files with private permissions and opaque keys", async () => {
    const root = await mkdtemp(join(tmpdir(), "mvuvi-photo-storage-test-"));
    try {
      const storage = new PrivateFilesystemPhotoStorage(root);
      const storageKey = await storage.write(validPhoto);
      const stored = await storage.read(storageKey);
      const rootMode = (await stat(root)).mode & 0o777;
      const fileMode = (await stat(join(root, storageKey))).mode & 0o777;

      expect(storageKey).not.toContain("/");
      expect(stored?.mediaType).toBe("image/jpeg");
      expect(Array.from(stored?.bytes ?? [])).toEqual(Array.from(JPEG_BYTES));
      expect(rootMode).toBe(0o700);
      expect(fileMode).toBe(0o600);
      await storage.delete(storageKey);
      expect(await readdir(root)).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("fails closed in production and rejects a development path under public/", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => getRuntimePhotoStorage()).toThrow(
      /production private photo-storage adapter/,
    );
    vi.unstubAllEnvs();

    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv(
      "MVUVI_PRIVATE_PHOTO_DIR",
      join(process.cwd(), "public", "photos"),
    );
    expect(() => getRuntimePhotoStorage()).toThrow(
      /cannot be stored under public/,
    );
    vi.unstubAllEnvs();
  });
});
