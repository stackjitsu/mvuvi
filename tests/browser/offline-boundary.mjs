import { createServer, request } from "node:http";

// HTTP boundary outside the product: no API/auth/private document reaches Next,
// even when a worker-owned fetch bypasses Playwright routing.
export function createOfflineBoundary(upstreamPort) {
  return createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1:3108");
    const probe = [
      "/api/v1/reports/synthetic-cache-probe",
      "/api/v1/reports/synthetic-cache-probe/photo",
    ].includes(url.pathname);
    if (req.method === "GET" && probe) {
      const photo = url.pathname.endsWith("/photo");
      res.writeHead(200, {
        "Content-Type": photo ? "image/png" : "application/json",
        "Cache-Control": "private, no-store",
        "X-Mvuvi-Test-Boundary": "synthetic-fixture-not-authenticated-backend",
      });
      res.end(
        photo
          ? Buffer.from(
              "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
              "base64",
            )
          : JSON.stringify({
              fixture: "SYNTHETIC PRIVATE PROBE",
              path: url.pathname,
            }),
      );
      return;
    }
    const allowed =
      req.method === "GET" &&
      (url.pathname === "/offline" ||
        url.pathname === "/service-worker.js" ||
        /^\/_next\/static\/[A-Za-z0-9_./-]+$/u.test(url.pathname));
    if (!allowed) {
      res.writeHead(403, { "Cache-Control": "private, no-store" });
      res.end("Synthetic test boundary: route not forwarded");
      return;
    }
    const upstream = request(
      {
        hostname: "127.0.0.1",
        port: upstreamPort,
        path: req.url,
        method: "GET",
        headers: req.headers,
      },
      (response) => {
        res.writeHead(response.statusCode, {
          ...response.headers,
          // Constrain worker-owned requests as well as page requests.
          "Content-Security-Policy":
            "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; worker-src 'self'",
        });
        response.pipe(res);
      },
    );
    upstream.on("error", () => {
      res.writeHead(503);
      res.end("Isolated Next server not ready");
    });
    upstream.end();
  });
}
