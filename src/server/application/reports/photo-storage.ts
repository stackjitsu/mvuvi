import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { lstat, mkdir, open, readFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, parse, relative, resolve, sep } from "node:path";
import { detectPhotoMediaType } from "./photo-signature";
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
      const mediaType = detectPhotoMediaType(bytes);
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
    const filesystemRoot = parse(this.root).root;
    if (this.root === filesystemRoot) {
      throw new Error(
        "Private photo-storage root cannot be the filesystem root.",
      );
    }
    const parts = this.root
      .slice(filesystemRoot.length)
      .split(sep)
      .filter(Boolean);
    let current = filesystemRoot;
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
      if (
        process.platform !== "win32" &&
        current === this.root &&
        (entry.mode & 0o077) !== 0
      ) {
        throw new Error(
          "Private photo-storage directory permissions must be 0700.",
        );
      }
    }
  }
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
