import { it, expect } from "vitest";
import { createServer, type Server } from "node:http";
import { createOfflineBoundary } from "../browser/offline-boundary.mjs";

async function listen(server: Server) {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No TCP port");
  return address.port;
}
async function close(server: Server) {
  server.closeAllConnections();
  await new Promise<void>((done, reject) =>
    server.close((error) => (error ? reject(error) : done())),
  );
}

it("offline HTTP boundary forwards only public assets, labels synthetic probes and refuses every backend operation", async () => {
  const seen: string[] = [];
  const upstream = createServer((req, res) => {
    seen.push(req.url!);
    res.end("synthetic upstream asset");
  });
  const boundary = createOfflineBoundary(await listen(upstream));
  const origin = `http://127.0.0.1:${await listen(boundary)}`;
  try {
    for (const path of [
      "/offline",
      "/service-worker.js",
      "/_next/static/chunks/example.js",
    ]) {
      const response = await fetch(origin + path);
      expect(await response.text()).toBe("synthetic upstream asset");
      expect(response.headers.get("content-security-policy")).toContain(
        "connect-src 'self'",
      );
    }
    for (const path of [
      "/api/auth/get-session",
      "/api/v1/reports",
      "/dashboard",
      "/reports/new",
      "/_next/static/%2f..%2fapi/v1/reports",
    ]) {
      expect((await fetch(origin + path)).status).toBe(403);
    }
    expect((await fetch(origin + "/offline", { method: "POST" })).status).toBe(
      403,
    );
    for (const path of [
      "/api/v1/reports/synthetic-cache-probe",
      "/api/v1/reports/synthetic-cache-probe/photo",
    ]) {
      const response = await fetch(origin + path);
      expect(response.headers.get("x-mvuvi-test-boundary")).toBe(
        "synthetic-fixture-not-authenticated-backend",
      );
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      if (path.endsWith("/photo")) {
        expect(response.headers.get("content-type")).toBe("image/png");
        expect((await response.arrayBuffer()).byteLength).toBe(68);
      } else {
        expect(await response.json()).toMatchObject({
          fixture: "SYNTHETIC PRIVATE PROBE",
        });
      }
      expect((await fetch(origin + path, { method: "POST" })).status).toBe(403);
    }
    expect(seen).toEqual([
      "/offline",
      "/service-worker.js",
      "/_next/static/chunks/example.js",
    ]);
  } finally {
    await close(boundary);
    await close(upstream);
  }
});
