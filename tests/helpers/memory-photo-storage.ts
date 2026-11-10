import { randomUUID } from "node:crypto";
import type { PhotoInput } from "../../src/server/application/shared/inputs";
import type {
  PhotoStorage,
  StoredPhoto,
} from "../../src/server/application/shared/photo-storage";

export class MemoryPhotoStorage implements PhotoStorage {
  readonly files = new Map<string, StoredPhoto>();

  async write(photo: PhotoInput): Promise<string> {
    const key = randomUUID();
    this.files.set(key, {
      bytes: new Uint8Array(photo.bytes),
      mediaType: photo.mediaType,
    });
    return key;
  }

  async read(storageKey: string): Promise<StoredPhoto | null> {
    return this.files.get(storageKey) ?? null;
  }

  async delete(storageKey: string): Promise<void> {
    this.files.delete(storageKey);
  }
}
