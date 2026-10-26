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

import { POST } from "@/app/api/image-analysis/classify/route";

const wasteResponse = {
  contractVersion: "1",
  requestId: "",
  reportId: "",
  outcome: "completed",
  labels: [
    {
      label: "waste",
      score: 0.8,
      scoreSemantics: "max_detection_confidence",
      detectionCount: 2,
    },
  ],
  detections: [],
  model: {
    id: "waste-model",
    name: "Waste",
    version: "test",
    trainedAt: null,
    task: "detect",
    classes: ["waste"],
    imageSize: 640,
    checksumSha256: "a".repeat(64),
    metrics: null,
  },
  processedAt: "2026-10-26T10:00:00Z",
  durationMs: 10,
};

const fishResponse = {
  contractVersion: "1",
  suggestions: [{ label: "Siganus sutor", score: 0.72, rank: 1 }],
  scoreSemantics: "uncalibrated_classifier_score",
  model: {
    id: "species-demo",
    version: "test",
    encoder: "bioclip",
    classes: ["Siganus sutor"],
    device: "cpu",
  },
  processedAt: "2026-10-26T10:00:00Z",
  durationMs: 10,
  note: "single fish only",
};

function requestWithPhoto(type = "image/jpeg"): Request {
  const form = new FormData();
  form.append(
    "image",
    new File([new Uint8Array([7, 8, 9])], "private-name.jpg", { type }),
  );
  return new Request("http://localhost/api/image-analysis/classify", {
    method: "POST",
    body: form,
  });
}

function serviceFetch(
  options: {
    wasteResponseBody?: unknown;
    fishResponseBody?: unknown;
    wasteStatus?: number;
  } = {},
) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const form = init?.body as FormData;
    if (url.endsWith("/v1/classify")) {
      if (options.wasteStatus) {
        return Response.json(
          { error: { code: "SERVICE_UNAVAILABLE", message: "unavailable" } },
          { status: options.wasteStatus },
        );
      }
      return Response.json(
        options.wasteResponseBody ?? {
          ...wasteResponse,
          requestId: form.get("requestId"),
          reportId: form.get("reportId"),
        },
      );
    }
    if (url.endsWith("/v1/species/classify")) {
      return Response.json(options.fishResponseBody ?? fishResponse);
    }
    throw new Error(`Unexpected model endpoint: ${url}`);
  });
}

describe("two-model same-photo demo contract", () => {
  beforeEach(() => {
    vi.stubEnv("ML_SERVICE_URL", "http://127.0.0.1:8000");
    vi.stubEnv("ML_SERVICE_TOKEN", "server-only-secret");
    vi.stubEnv("ML_MODE", "mock");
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

  it("calls both live model endpoints with the same image and keeps results separate", async () => {
    const fetchMock = serviceFetch();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(requestWithPhoto());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const payload = await response.json();
    expect(payload.persistence).toBe("none");
    expect(payload.waste).toMatchObject({
      status: "completed",
      result: { labels: [{ label: "waste" }] },
    });
    expect(payload.fish).toMatchObject({
      status: "completed",
      result: { suggestions: [{ label: "Siganus sutor" }] },
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const calls = fetchMock.mock.calls;
    const wasteCall = calls.find(([url]) =>
      String(url).endsWith("/v1/classify"),
    );
    const fishCall = calls.find(([url]) =>
      String(url).endsWith("/v1/species/classify"),
    );
    expect(wasteCall).toBeDefined();
    expect(fishCall).toBeDefined();
    const wasteOptions = wasteCall?.[1] as RequestInit;
    const fishOptions = fishCall?.[1] as RequestInit;
    for (const options of [wasteOptions, fishOptions]) {
      expect(new Headers(options.headers).get("authorization")).toBe(
        "Bearer server-only-secret",
      );
      expect(options.cache).toBe("no-store");
    }
    expect(
      new Headers(wasteOptions.headers).get("X-Mvuvi-Contract-Version"),
    ).toBe("1");

    const wasteForm = wasteOptions.body as FormData;
    const fishForm = fishOptions.body as FormData;
    const wasteImage = wasteForm.get("image") as Blob;
    const fishImage = fishForm.get("image") as Blob;
    expect(Array.from(new Uint8Array(await wasteImage.arrayBuffer()))).toEqual([
      7, 8, 9,
    ]);
    expect(Array.from(new Uint8Array(await fishImage.arrayBuffer()))).toEqual([
      7, 8, 9,
    ]);
    expect(wasteForm.get("reportId")).not.toBeNull();
    expect(wasteForm.get("reportId")).not.toBe(payload.requestId);
    expect(fishForm.get("topK")).toBe("3");
  });

  it("returns the fish result when waste inference fails", async () => {
    vi.stubGlobal("fetch", serviceFetch({ wasteStatus: 503 }));

    const response = await POST(requestWithPhoto());
    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.waste.status).toBe("failed");
    expect(payload.fish).toMatchObject({
      status: "completed",
      result: { suggestions: [{ label: "Siganus sutor" }] },
    });
  });

  it("returns the waste result when the fish service returns malformed data", async () => {
    vi.stubGlobal(
      "fetch",
      serviceFetch({ fishResponseBody: { invalid: true } }),
    );

    const response = await POST(requestWithPhoto());
    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.waste.status).toBe("completed");
    expect(payload.fish.status).toBe("failed");
  });

  it("rejects anonymous requests before either model is called", async () => {
    const AuthorizationError = (await import("@/server/auth/reporter-identity"))
      .ReporterAuthorizationError;
    identityMocks.getReporterIdentity.mockRejectedValue(
      new AuthorizationError(401, "Authentication is required."),
    );
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(requestWithPhoto());
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects unsupported media types before either model is called", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(requestWithPhoto("image/gif"));
    expect(response.status).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
