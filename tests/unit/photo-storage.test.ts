import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  getRuntimePhotoStorage,
  PrivateFilesystemPhotoStorage,
} from "../../src/server/application/shared/photo-storage";
import type { PhotoInput } from "../../src/server/application/shared/inputs";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]);
const validPhoto: PhotoInput = { bytes: JPEG_BYTES, mediaType: "image/jpeg" };

const signaturePhotos: { name: string; photo: PhotoInput }[] = [
  { name: "JPEG", photo: validPhoto },
  {
    name: "PNG",
    photo: {
      bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      mediaType: "image/png",
    },
  },
  {
    name: "WebP",
    photo: {
      bytes: new Uint8Array([
        0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
      ]),
      mediaType: "image/webp",
    },
  },
];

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
      // POSIX enforces the private mode bits; Windows ignores chmod semantics.
      if (process.platform !== "win32") {
        expect(rootMode).toBe(0o700);
        expect(fileMode).toBe(0o600);
      }
      await storage.delete(storageKey);
      expect(await readdir(root)).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it.each(signaturePhotos)(
    "reads stored $name signatures",
    async ({ photo }) => {
      const root = await mkdtemp(join(tmpdir(), "mvuvi-photo-signature-test-"));
      try {
        const storage = new PrivateFilesystemPhotoStorage(root);
        const storageKey = await storage.write(photo);
        const stored = await storage.read(storageKey);

        expect(stored?.mediaType).toBe(photo.mediaType);
        expect(Array.from(stored?.bytes ?? [])).toEqual(
          Array.from(photo.bytes),
        );
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  it("fails closed in production and rejects a development path under public/", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("MVUVI_LOCAL_REVIEW_FILESYSTEM_STORAGE", "");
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

  it("allows production-mode filesystem photos only with explicit loopback review settings", async () => {
    const root = await mkdtemp(join(tmpdir(), "mvuvi-local-review-photos-"));
    try {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("MVUVI_LOCAL_REVIEW_FILESYSTEM_STORAGE", "true");
      vi.stubEnv("MVUVI_PRIVATE_PHOTO_DIR", root);
      vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");

      const storage = getRuntimePhotoStorage();
      const key = await storage.write(validPhoto);
      const stored = await storage.read(key);
      expect(stored?.mediaType).toBe("image/jpeg");
      expect(Array.from(stored?.bytes ?? [])).toEqual(Array.from(JPEG_BYTES));
      await storage.delete(key);
    } finally {
      vi.unstubAllEnvs();
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects the local filesystem opt-in when auth is not loopback", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("MVUVI_LOCAL_REVIEW_FILESYSTEM_STORAGE", "true");
    vi.stubEnv(
      "MVUVI_PRIVATE_PHOTO_DIR",
      join(tmpdir(), "mvuvi-private-photos"),
    );
    vi.stubEnv(
      "BETTER_AUTH_URL",
      "https://occurring-province-screw-reliable.trycloudflare.com",
    );
    expect(() => getRuntimePhotoStorage()).toThrow(/loopback BETTER_AUTH_URL/);
    vi.unstubAllEnvs();
  });
});
