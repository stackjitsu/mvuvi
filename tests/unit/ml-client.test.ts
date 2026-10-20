import { createServer, type Server } from "node:http";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { HttpMlClassificationClient } from "../../src/server/ml-adapter/client";
import type { MlClassificationRequest } from "../../src/server/ml-adapter/contract";
import { MlServiceError } from "../../src/server/ml-adapter/errors";

const root = resolve(import.meta.dirname, "../..");
const completed = JSON.parse(
  readFileSync(
    resolve(root, "tests/fixtures/ml-classification/completed.json"),
    "utf8",
  ),
);

const request: MlClassificationRequest = {
  requestId: "0f4f4a52-5b5e-4f1f-9d5e-2b6a9c1e7a11",
  reportId: "4d1f8a4e-7f3c-4a8e-9b2e-1c0d5e6f7a22",
  image: {
    bytes: new Uint8Array([0xff, 0xd8, 0xff, 0x01]),
    mediaType: "image/jpeg",
  },
};

const servers: Server[] = [];

async function listen(
  handler: (
    body: string,
  ) =>
    | { status: number; body: unknown }
    | Promise<{ status: number; body: unknown }>,
): Promise<{ url: string; bodies: string[] }> {
  const bodies: string[] = [];
  const server = createServer(async (incoming, outgoing) => {
    const chunks: Buffer[] = [];
    for await (const chunk of incoming) chunks.push(Buffer.from(chunk));
    const body = Buffer.concat(chunks).toString("utf8");
    bodies.push(body);
    const result = await handler(body);
    outgoing.writeHead(result.status, { "Content-Type": "application/json" });
    outgoing.end(JSON.stringify(result.body));
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Test server did not bind to a port.");
  }
  return { url: `http://127.0.0.1:${address.port}`, bodies };
}

function client(url: string, overrides?: { timeoutMs?: number }) {
  return new HttpMlClassificationClient({
    baseUrl: url,
    token: "test-token",
    timeoutMs: overrides?.timeoutMs ?? 2_000,
    modelId: "mvuvi-v3-waste-ft",
  });
}

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((done) => {
          server.closeAllConnections();
          server.close(() => done());
        }),
    ),
  );
});

describe("HTTP ML adapter", () => {
  it("sends authenticated multipart metadata and parses a completed result", async () => {
    const { url, bodies } = await listen(() => ({
      status: 200,
      body: completed,
    }));

    const result = await client(url).classify(request);

    expect(result.outcome).toBe("completed");
    expect(result.labels[0]?.label).toBe("waste");
    expect(bodies[0]).toContain("requestId");
    expect(bodies[0]).toContain(request.requestId);
    expect(bodies[0]).toContain("modelId");
    expect(bodies[0]).toContain("mvuvi-v3-waste-ft");
    expect(bodies[0]).toContain("contractVersion");
  });

  it("accepts needs_review and no_match as completed contract outcomes", async () => {
    const needsReview = await listen(() => ({
      status: 200,
      body: { ...completed, outcome: "needs_review" },
    }));
    const noMatch = await listen(() => ({
      status: 200,
      body: { ...completed, outcome: "no_match", labels: [], detections: [] },
    }));

    await expect(
      client(needsReview.url).classify(request),
    ).resolves.toMatchObject({ outcome: "needs_review" });
    await expect(client(noMatch.url).classify(request)).resolves.toMatchObject({
      outcome: "no_match",
      labels: [],
    });
  });

  it("maps an invalid-input response to a non-retryable service error", async () => {
    const { url } = await listen(() => ({
      status: 422,
      body: {
        error: {
          code: "INVALID_IMAGE",
          message: "The uploaded image could not be decoded.",
          retryable: false,
        },
      },
    }));

    await expect(client(url).classify(request)).rejects.toMatchObject({
      code: "INVALID_IMAGE",
      retryable: false,
      httpStatus: 422,
    });
  });

  it("maps overload to a retryable service error", async () => {
    const { url } = await listen(() => ({
      status: 503,
      body: {
        error: {
          code: "SERVICE_OVERLOADED",
          message: "Try later.",
          retryable: true,
        },
      },
    }));

    await expect(client(url).classify(request)).rejects.toMatchObject({
      code: "SERVICE_OVERLOADED",
      retryable: true,
    });
  });

  it("rejects malformed or mismatched success responses", async () => {
    const malformed = await listen(() => ({
      status: 200,
      body: { ...completed, labels: [{ label: "waste", score: 2 }] },
    }));
    const mismatched = await listen(() => ({
      status: 200,
      body: { ...completed, requestId: "different-request" },
    }));

    await expect(client(malformed.url).classify(request)).rejects.toMatchObject(
      {
        code: "INVALID_RESPONSE",
        retryable: true,
      },
    );
    await expect(
      client(mismatched.url).classify(request),
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
      retryable: false,
    });
  });

  it("times out with a retryable error", async () => {
    const { url } = await listen(
      () =>
        new Promise((done) => {
          setTimeout(() => done({ status: 200, body: completed }), 1_000);
        }),
    );

    await expect(
      client(url, { timeoutMs: 50 }).classify(request),
    ).rejects.toMatchObject({
      code: "REQUEST_TIMEOUT",
      retryable: true,
    });
  });

  it("reports an unreachable service as retryable", async () => {
    const { url } = await listen(() => ({ status: 200, body: completed }));
    const port = Number(new URL(url).port);
    await new Promise<void>((done) => {
      const server = servers.pop();
      server?.closeAllConnections();
      server?.close(() => done());
    });

    await expect(
      new HttpMlClassificationClient({
        baseUrl: `http://127.0.0.1:${port}`,
        token: "test-token",
        timeoutMs: 500,
      }).classify(request),
    ).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      retryable: true,
    });
  });

  it("never exposes the token in an error message", async () => {
    const { url } = await listen(() => ({
      status: 401,
      body: {
        error: {
          code: "AUTHENTICATION_REQUIRED",
          message: "A bearer token is required.",
          retryable: false,
        },
      },
    }));

    const error = await client(url)
      .classify(request)
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(MlServiceError);
    expect((error as Error).message).not.toContain("test-token");
  });
});
