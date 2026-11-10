import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  batch: vi.fn(),
  find: vi.fn(),
  first: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  classify: vi.fn(),
  config: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  prisma: {
    siteAssignment: { findUnique: m.assignment },
    landingBatch: { findFirst: m.batch },
    speciesAnalysis: {
      findUnique: m.find,
      findFirst: m.first,
      create: m.create,
      updateMany: m.update,
    },
  },
}));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
vi.mock("@/app/api/species/classify/route", () => ({ POST: m.classify }));
vi.mock("@/server/ml-adapter/config", () => ({ readMlClientConfig: m.config }));
import {
  GET,
  PATCH,
  POST,
} from "@/app/api/v1/ops/sites/[siteId]/batches/[batchId]/species-analysis/route";

const context = {
  params: Promise.resolve({ siteId: "site-1", batchId: "batch-1" }),
};
const result = {
  contractVersion: "1",
  scoreSemantics: "uncalibrated_classifier_score",
  model: { id: "fish", version: "v1" },
  suggestions: [{ label: "Species A", score: 0.4, rank: 1 }],
};
function imageRequest() {
  const form = new FormData();
  form.set(
    "image",
    new File([new Uint8Array([0xff, 0xd8, 0xff, 0x00])], "fish.jpg", {
      type: "image/jpeg",
    }),
  );
  return new Request("http://localhost/", {
    method: "POST",
    headers: { "Idempotency-Key": "species-test" },
    body: form,
  });
}
function selection(name = "Species A", mode = "candidate") {
  return new Request("http://localhost/", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      analysisId: "analysis-1",
      selectedName: name,
      selectionMode: mode,
    }),
  });
}
beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "attendant" });
  m.assignment.mockResolvedValue({ capabilities: ["landing_attendant"] });
  m.batch.mockResolvedValue({
    id: "batch-1",
    landing: { status: "pending", recorderId: "attendant" },
  });
  m.find.mockResolvedValue(null);
  m.config.mockReturnValue({ mode: "live" });
  m.classify.mockImplementation(() => Promise.resolve(Response.json(result)));
  m.create.mockResolvedValue({ id: "analysis-1", result });
  m.first.mockResolvedValue({ result, selectedAt: null });
  m.update.mockResolvedValue({ count: 1 });
});
describe("species suggestions on pending station batches", () => {
  it("requires site access and blocks writes to another recorder or a verified landing", async () => {
    m.assignment.mockResolvedValue({
      capabilities: ["assistance_coordinator"],
    });
    expect((await GET(new Request("http://localhost/"), context)).status).toBe(
      403,
    );
    m.assignment.mockResolvedValue({ capabilities: ["landing_attendant"] });
    m.batch.mockResolvedValue({
      id: "batch-1",
      landing: { status: "verified", recorderId: "attendant" },
    });
    expect((await POST(imageRequest(), context)).status).toBe(409);
    m.batch.mockResolvedValue({
      id: "batch-1",
      landing: { status: "pending", recorderId: "other" },
    });
    expect((await PATCH(selection(), context)).status).toBe(409);
    expect(m.classify).not.toHaveBeenCalled();
  });
  it("persists model suggestion metadata without retaining the image", async () => {
    expect((await POST(imageRequest(), context)).status).toBe(201);
    expect(m.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          batchId: "batch-1",
          requestedById: "attendant",
          requestKey: "species-test",
          result: expect.objectContaining(result),
          imageSha256: expect.any(String),
        }),
      }),
    );
    expect(JSON.stringify(m.create.mock.calls[0])).not.toContain("fish.jpg");
  });
  it("does not use mock results and rejects invalid model metadata", async () => {
    m.config.mockReturnValue({ mode: "mock" });
    expect((await POST(imageRequest(), context)).status).toBe(503);
    expect(m.classify).not.toHaveBeenCalled();
    m.config.mockReturnValue({ mode: "live" });
    m.classify.mockResolvedValue(Response.json({ ...result, model: {} }));
    expect((await POST(imageRequest(), context)).status).toBe(502);
    expect(m.create).not.toHaveBeenCalled();
  });
  it("accepts only an actual candidate or explicitly manual choice and does not update the batch", async () => {
    expect((await PATCH(selection("Other"), context)).status).toBe(400);
    expect((await PATCH(selection(), context)).status).toBe(200);
    expect(m.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          batchId: "batch-1",
          selectedAt: null,
          batch: {
            isCurrent: true,
            landing: { status: "pending", recorderId: "attendant" },
          },
        }),
        data: expect.objectContaining({
          selectedName: "Species A",
          selectionMode: "candidate",
          selectedById: "attendant",
        }),
      }),
    );
    m.update.mockResolvedValue({ count: 0 });
    expect((await PATCH(selection("Other", "manual"), context)).status).toBe(
      409,
    );
  });
});
