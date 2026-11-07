import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  identity: vi.fn(),
  assignment: vi.fn(),
  survey: vi.fn(),
  find: vi.fn(),
  create: vi.fn(),
  read: vi.fn(),
  classify: vi.fn(),
  config: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  prisma: {
    siteAssignment: { findUnique: m.assignment },
    environmentalSurvey: { findFirst: m.survey },
    environmentalAnalysis: { findUnique: m.find, create: m.create },
  },
}));
vi.mock("@/server/auth/reporter-identity", () => ({
  getReporterIdentity: m.identity,
  ReporterAuthorizationError: class extends Error {
    status = 401;
  },
}));
vi.mock("@/server/application/reports/photo-storage", () => ({
  getRuntimePhotoStorage: () => ({ read: m.read }),
}));
vi.mock("@/server/ml-adapter/client", () => ({
  HttpMlClassificationClient: class {
    classify = m.classify;
  },
}));
vi.mock("@/server/ml-adapter/config", () => ({ readMlClientConfig: m.config }));

import { POST } from "@/app/api/v1/ops/sites/[siteId]/surveys/[surveyId]/analysis/route";
const context = {
  params: Promise.resolve({ siteId: "site-1", surveyId: "survey-1" }),
};
const request = () =>
  new Request("http://localhost/", {
    method: "POST",
    headers: { "Idempotency-Key": "analysis-key-1" },
  });
const bytes = new Uint8Array([1, 2, 3]);
const hash = createHash("sha256").update(bytes).digest("hex");

beforeEach(() => {
  vi.clearAllMocks();
  m.identity.mockResolvedValue({ userId: "operator" });
  m.assignment.mockResolvedValue({ capabilities: ["environment_operator"] });
  m.survey.mockResolvedValue({
    id: "survey-1",
    originalStorageKey: "private",
    sha256: hash,
  });
  m.find.mockResolvedValue(null);
  m.read.mockResolvedValue({ bytes, mediaType: "image/png" });
  m.config.mockReturnValue({ mode: "live" });
  m.classify.mockResolvedValue({
    outcome: "no_match",
    labels: [],
    model: { id: "actual-model", version: "v1" },
  });
  m.create.mockResolvedValue({
    id: "analysis-1",
    result: { outcome: "no_match" },
    createdAt: new Date(),
  });
});

describe("site-scoped survey analysis", () => {
  it("blocks wrong-site capability before reading an original", async () => {
    m.assignment.mockResolvedValue({ capabilities: ["landing_attendant"] });
    expect((await POST(request(), context)).status).toBe(403);
    expect(m.read).not.toHaveBeenCalled();
  });
  it("rejects missing or changed original before sending to a model", async () => {
    m.read.mockResolvedValue({
      bytes: new Uint8Array([9]),
      mediaType: "image/png",
    });
    expect((await POST(request(), context)).status).toBe(409);
    expect(m.classify).not.toHaveBeenCalled();
  });
  it("does not silently use mock mode", async () => {
    m.config.mockReturnValue({ mode: "mock" });
    expect((await POST(request(), context)).status).toBe(503);
    expect(m.classify).not.toHaveBeenCalled();
  });
  it("persists a real-contract result against the original and replays a request key", async () => {
    expect((await POST(request(), context)).status).toBe(201);
    expect(m.classify).toHaveBeenCalledWith(
      expect.objectContaining({
        reportId: "survey-1",
        image: { bytes, mediaType: "image/png" },
      }),
    );
    expect(m.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          surveyId: "survey-1",
          requestedById: "operator",
          imageSha256: hash,
          requestKey: "analysis-key-1",
          result: expect.objectContaining({ outcome: "no_match" }),
        }),
      }),
    );
    m.find.mockResolvedValue({
      id: "analysis-1",
      result: { outcome: "no_match" },
      createdAt: new Date(),
    });
    expect((await POST(request(), context)).status).toBe(200);
    expect(m.classify).toHaveBeenCalledTimes(1);
  });
  it("reports model failures without altering the survey or human review", async () => {
    m.classify.mockRejectedValue(new Error("offline"));
    expect((await POST(request(), context)).status).toBe(503);
    expect(m.create).not.toHaveBeenCalled();
  });
});
