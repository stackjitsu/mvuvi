import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { classifySpeciesPhoto } from "@/server/ml-adapter/species";

const responseBody = {
  contractVersion: "1",
  outcome: "completed",
  suggestions: [{ label: "Siganus sutor", score: 0.72, rank: 1 }],
  scoreSemantics: "uncalibrated_classifier_score",
  model: {
    id: "fish",
    version: "abc",
    encoder: "bioclip",
    classes: [],
    device: "cpu",
  },
  processedAt: "2026-10-26T10:00:00Z",
  durationMs: 12,
  note: "single fish only",
};

const photo = () =>
  new File([new Uint8Array([1, 2, 3])], "fish.jpg", { type: "image/jpeg" });

describe("fish species service contract", () => {
  beforeEach(() => {
    vi.stubEnv("ML_MODE", "live");
    vi.stubEnv("ML_SERVICE_URL", "http://127.0.0.1:8000");
    vi.stubEnv("ML_SERVICE_TOKEN", "server-only-secret");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("forwards one photo to the separate species service with the server token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(responseBody));
    vi.stubGlobal("fetch", fetchMock);

    const outcome = await classifySpeciesPhoto(photo());
    expect(outcome).toMatchObject({
      ok: true,
      body: {
        suggestions: [{ label: "Siganus sutor", rank: 1 }],
        scoreSemantics: "uncalibrated_classifier_score",
      },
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

  it("reports an unreachable service as unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await classifySpeciesPhoto(photo())).toMatchObject({
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
    });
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

    expect(await classifySpeciesPhoto(photo())).toMatchObject({
      ok: false,
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });
});
