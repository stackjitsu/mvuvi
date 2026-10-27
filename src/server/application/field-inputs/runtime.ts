import { getReporterIdentity } from "@/server/auth/reporter-identity";
import type { PhotoStorage, StoredPhoto } from "../reports/photo-storage";
import { getRuntimePhotoStorage } from "../reports/photo-storage";
import type { PhotoInput } from "../reports/types";
import { createFieldInputApi } from "./http";
import { PrismaFieldInputRepository } from "./repository";
import { FieldInputService } from "./service";

const storage: PhotoStorage = {
  write(photo: PhotoInput): Promise<string> {
    return getRuntimePhotoStorage().write(photo);
  },
  read(storageKey: string): Promise<StoredPhoto | null> {
    return getRuntimePhotoStorage().read(storageKey);
  },
  delete(storageKey: string): Promise<void> {
    return getRuntimePhotoStorage().delete(storageKey);
  },
};

const fieldInputService = new FieldInputService(
  new PrismaFieldInputRepository(),
  storage,
);

export const fieldInputApi = createFieldInputApi({
  identity: getReporterIdentity,
  service: fieldInputService,
});
