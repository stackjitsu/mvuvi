import { describe, expect, it } from "vitest";
import type { PhotoStorage } from "../../src/server/application/reports/photo-storage";
import { FieldInputService } from "../../src/server/application/field-inputs/service";
import type { FieldInputRepository } from "../../src/server/application/field-inputs/repository";

function serviceForCatchList(capture: (cursor: unknown) => void) {
  const repository: FieldInputRepository = {
    async findObservationByIdempotencyKey() {
      throw new Error("Not used in this test.");
    },
    async createObservation() {
      throw new Error("Not used in this test.");
    },
    async listObservations() {
      throw new Error("Not used in this test.");
    },
    async findObservationOwned() {
      throw new Error("Not used in this test.");
    },
    async findCatchByIdempotencyKey() {
      throw new Error("Not used in this test.");
    },
    async createCatch() {
      throw new Error("Not used in this test.");
    },
    async listCatches(_reporterId, _limit, cursor) {
      capture(cursor);
      return [];
    },
  };
  const photoStorage: PhotoStorage = {
    async write() {
      throw new Error("Not used in this test.");
    },
    async read() {
      return null;
    },
    async delete() {},
  };
  return new FieldInputService(repository, photoStorage);
}

describe("field input pagination", () => {
  it("decodes catch cursors using the occurredAt timestamp", async () => {
    let captured: unknown;
    const service = serviceForCatchList((cursor) => {
      captured = cursor;
    });
    const timestamp = "2026-10-27T06:00:00.000Z";
    const cursor = Buffer.from(
      JSON.stringify({ occurredAt: timestamp, id: "catch-1" }),
    ).toString("base64url");

    await service.listCatches("reporter-a", null, cursor);

    expect(captured).toEqual({
      occurredAt: new Date(timestamp),
      id: "catch-1",
    });
  });

  it("rejects a cursor with the wrong timestamp field", async () => {
    const service = serviceForCatchList(() => undefined);
    const cursor = Buffer.from(
      JSON.stringify({ submittedAt: "2026-10-27T06:00:00.000Z", id: "x" }),
    ).toString("base64url");

    await expect(
      service.listCatches("reporter-a", null, cursor),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
