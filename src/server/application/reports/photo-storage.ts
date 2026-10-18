import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { lstat, mkdir, open, readFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import type { PhotoInput } from "./types";

export type StoredPhoto = {
  bytes: Uint8Array;
  mediaType: PhotoInput["mediaType"];
};

export interface PhotoStorage {
  write(photo: PhotoInput): Promise<string>;
  read(storageKey: string): Promise<StoredPhoto | null>;
  delete(storageKey: string): Promise<void>;
}

const STORAGE_KEY =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertStorageKey(storageKey: string): void {
  if (!STORAGE_KEY.test(storageKey)) {
    throw new Error("Invalid private photo storage key.");
  }
}

function storagePath(root: string, storageKey: string): string {
  assertStorageKey(storageKey);
  return join(root, storageKey);
}

export class PrivateFilesystemPhotoStorage implements PhotoStorage {
  private readonly root: string;
  private initialization?: Promise<void>;

  constructor(root: string) {
    this.root = resolve(root);
  }

  async write(photo: PhotoInput): Promise<string> {
    await this.ensureDirectory();
    const storageKey = randomUUID();
    const path = storagePath(this.root, storageKey);
    const file = await open(
      path,
      constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY,
      0o600,
    );
    try {
      await file.writeFile(photo.bytes);
      await file.sync();
      await file.close();
    } catch (error) {
      await file.close().catch(() => undefined);
      await unlink(path).catch(() => undefined);
      throw error;
    }
    return storageKey;
  }

  async read(storageKey: string): Promise<StoredPhoto | null> {
    await this.ensureDirectory();
    try {
      const bytes = await readFile(storagePath(this.root, storageKey));
      const mediaType = detectStoredPhotoType(bytes);
      if (!mediaType) throw new Error("Stored photo has an invalid signature.");
      return { bytes, mediaType };
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") return null;
      throw error;
    }
  }

  async delete(storageKey: string): Promise<void> {
    await this.ensureDirectory();
    try {
      await unlink(storagePath(this.root, storageKey));
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") return;
      throw error;
    }
  }

  private ensureDirectory(): Promise<void> {
    this.initialization ??= this.createPrivateDirectory();
    return this.initialization;
  }

  private async createPrivateDirectory(): Promise<void> {
    if (this.root === sep) {
      throw new Error(
        "Private photo-storage root cannot be the filesystem root.",
      );
    }
    const parts = this.root.split(sep).filter(Boolean);
    let current: string = sep;
    for (const part of parts) {
      current = join(/* turbopackIgnore: true */ current, part);
      let entry;
      try {
        entry = await lstat(current);
      } catch (error) {
        if (!isNodeError(error) || error.code !== "ENOENT") throw error;
        try {
          await mkdir(current, { mode: 0o700 });
        } catch (createError) {
          if (!isNodeError(createError) || createError.code !== "EEXIST") {
            throw createError;
          }
        }
        entry = await lstat(current);
      }
      if (entry.isSymbolicLink() || !entry.isDirectory()) {
        throw new Error(
          "Private photo-storage path must not traverse symlinks or files.",
        );
      }
      if (current === this.root && (entry.mode & 0o077) !== 0) {
        throw new Error(
          "Private photo-storage directory permissions must be 0700.",
        );
      }
    }
  }
}

function detectStoredPhotoType(
  bytes: Uint8Array,
): PhotoInput["mediaType"] | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  );
}

let developmentStorage: PhotoStorage | undefined;

export function getRuntimePhotoStorage(): PhotoStorage {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "A production private photo-storage adapter must be configured before report routes can run.",
    );
  }

  const root = resolve(
    /* turbopackIgnore: true */
    process.env.MVUVI_PRIVATE_PHOTO_DIR ??
      join(tmpdir(), "mvuvi-private-photos"),
  );
  const publicRoot = resolve(process.cwd(), "public");
  const relativeToPublic = relative(publicRoot, root);
  if (
    relativeToPublic === "" ||
    (!isAbsolute(relativeToPublic) &&
      relativeToPublic !== ".." &&
      !relativeToPublic.startsWith(`..${sep}`))
  ) {
    throw new Error("Private report photos cannot be stored under public/.");
  }

  developmentStorage ??= new PrivateFilesystemPhotoStorage(root);
  return developmentStorage;
}
