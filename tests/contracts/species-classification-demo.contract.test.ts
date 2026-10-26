import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const identityMocks = vi.hoisted(() => ({ getReporterIdentity: vi.fn() }));

vi.mock("@/server/auth/reporter-identity", () => ({
  ReporterAuthorizationError: class ReporterAuthorizationError extends Error {
    constructor(
      readonly status: 401 | 403,
      message: string,
    ) {
      super(message);
    }
  },
  getReporterIdentity: identityMocks.getReporterIdentity,
}));

import { POST } from "@/app/api/species/classify/route";

const responseBody = {
  contractVersion: "1",
  outcome: "completed",
  suggestions: [{ label: "Siganus sutor", score: 0.72, rank: 1 }],
  scoreSemantics: "uncalibrated_classifier_score",
  model: {
    id: "demo",
    version: "abc",
    encoder: "bioclip",
    classes: [],
    device: "cpu",
  },
  processedAt: "2026-10-26T10:00:00Z",
  durationMs: 12,
  note: "single fish only",
};

function requestWithImage(): Request {
  const form = new FormData();
  form.append(
    "image",
    new File([new Uint8Array([1, 2, 3])], "fish.jpg", { type: "image/jpeg" }),
  );
  return new Request("http://localhost/api/species/classify", {
    method: "POST",
    body: form,
  });
}

describe("fish species demo application contract", () => {
  beforeEach(() => {
    vi.stubEnv("ML_SERVICE_URL", "http://127.0.0.1:8000");
    vi.stubEnv("ML_SERVICE_TOKEN", "server-only-secret");
    identityMocks.getReporterIdentity.mockResolvedValue({
      userId: "reporter-1",
      email: "reporter@example.test",
      role: "reporter",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("proxies one photo to the separate species service without persisting it", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(responseBody));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(requestWithImage());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({
      suggestions: [{ label: "Siganus sutor", rank: 1 }],
      scoreSemantics: "uncalibrated_classifier_score",
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:8000/v1/species/classify");
    expect(new Headers(options.headers).get("authorization")).toBe(
      "Bearer server-only-secret",
    );
    expect(options.cache).toBe("no-store");
    const upstreamForm = options.body as FormData;
    expect(upstreamForm.get("topK")).toBe("3");
    expect(upstreamForm.get("contractVersion")).toBe("1");
  });

  it("rejects anonymous requests before contacting the model service", async () => {
    const AuthorizationError = (await import("@/server/auth/reporter-identity"))
      .ReporterAuthorizationError;
    identityMocks.getReporterIdentity.mockRejectedValue(
      new AuthorizationError(401, "Authentication is required."),
    );
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(requestWithImage());
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed classifier responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          contractVersion: "1",
          suggestions: [{ label: "Fish", score: 2, rank: 1 }],
        }),
      ),
    );

    const response = await POST(requestWithImage());
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("INVALID_RESPONSE");
  });
});
