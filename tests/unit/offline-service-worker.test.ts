import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const serviceWorkerSource = readFileSync(
  new URL("../../public/service-worker.js", import.meta.url),
  "utf8",
);

function createServiceWorker(
  fetchImplementation: typeof fetch,
  cacheStorage = {
    match: vi.fn(),
    open: vi.fn(),
    keys: vi.fn(),
  },
) {
  const handlers = new Map<string, (event: unknown) => void>();
  const self = {
    addEventListener(type: string, callback: (event: unknown) => void) {
      handlers.set(type, callback);
    },
    location: { origin: "https://mvuvi.test" },
  };

  runInNewContext(serviceWorkerSource, {
    Headers,
    Request,
    Response,
    URL,
    caches: cacheStorage,
    fetch: fetchImplementation,
    self,
  });

  const handleFetch = handlers.get("fetch");
  if (!handleFetch) throw new Error("The service worker has no fetch handler.");
  return { cacheStorage, handleFetch };
}

async function navigateOffline(path: string): Promise<Response> {
  const { handleFetch } = createServiceWorker(async () => {
    throw new Error("network unavailable");
  });
  let response: Promise<Response> | undefined;
  handleFetch({
    request: {
      method: "GET",
      mode: "navigate",
      url: new URL(path, "https://mvuvi.test").href,
    },
    respondWith(value: Promise<Response>) {
      response = value;
    },
  });
  if (!response) throw new Error("The navigation was not intercepted.");
  return response;
}

function navigationRequest(path: string): Request {
  const request = new Request(`https://mvuvi.test${path}`);
  Object.defineProperty(request, "mode", { value: "navigate" });
  return request;
}

describe("offline service-worker navigation fallback", () => {
  it("redirects an offline root launch to the generic cached-shell route", async () => {
    const { handleFetch } = createServiceWorker(async () => {
      throw new Error("network unavailable");
    });
    let response: Promise<Response> | undefined;

    handleFetch({
      request: navigationRequest("/"),
      respondWith(value: Promise<Response>) {
        response = value;
      },
    });

    expect(response).toBeDefined();
    const result = await response;
    expect(result?.status).toBe(302);
    expect(result?.headers.get("location")).toBe("https://mvuvi.test/offline");
  });

  it("keeps the generic offline shell route reachable from its cached response", async () => {
    const cachedShell = new Response("generic offline shell");
    const cacheStorage = {
      match: vi.fn().mockResolvedValue(cachedShell),
      open: vi.fn(),
      keys: vi.fn(),
    };
    const { handleFetch } = createServiceWorker(async () => {
      throw new Error("network unavailable");
    }, cacheStorage);
    let response: Promise<Response> | undefined;

    handleFetch({
      request: navigationRequest("/offline"),
      respondWith(value: Promise<Response>) {
        response = value;
      },
    });

    expect(response).toBeDefined();
    expect(await (await response)?.text()).toBe("generic offline shell");
    expect(cacheStorage.match).toHaveBeenCalledWith("/offline");
  });

  it("preserves the network response for an online root launch without caching it", async () => {
    const cacheStorage = {
      match: vi.fn(),
      open: vi.fn(),
      keys: vi.fn(),
    };
    const fetchImplementation = vi.fn(
      async () => new Response("sign-in redirect"),
    );
    const { handleFetch } = createServiceWorker(
      fetchImplementation,
      cacheStorage,
    );
    let response: Promise<Response> | undefined;

    handleFetch({
      request: navigationRequest("/"),
      respondWith(value: Promise<Response>) {
        response = value;
      },
    });

    expect(response).toBeDefined();
    expect(await (await response)?.text()).toBe("sign-in redirect");
    expect(fetchImplementation).toHaveBeenCalledOnce();
    expect(cacheStorage.open).not.toHaveBeenCalled();
    expect(cacheStorage.match).not.toHaveBeenCalled();
  });

  it("opens the requested local draft in the cached offline workspace", async () => {
    const response = await navigateOffline("/reports/new?draftId=draft-123");

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "https://mvuvi.test/offline?draftId=draft-123",
    );
  });

  it("turns an offline create-draft navigation into a local draft", async () => {
    const response = await navigateOffline("/reports/new");

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "https://mvuvi.test/offline?new=1",
    );
  });
});

describe("offline service-worker privacy boundary", () => {
  it.each(["/sign-in", "/register", "/forgot-password", "/reset-password"])(
    "does not intercept or cache auth page %s",
    (path) => {
      const cacheStorage = {
        match: vi.fn(),
        open: vi.fn(),
        keys: vi.fn(),
      };
      const { handleFetch } = createServiceWorker(vi.fn(), cacheStorage);
      let intercepted = false;

      handleFetch({
        request: navigationRequest(path),
        respondWith() {
          intercepted = true;
        },
      });

      expect(intercepted).toBe(false);
      expect(cacheStorage.open).not.toHaveBeenCalled();
    },
  );

  it("does not cache a private reporter page response", async () => {
    const cache = { match: vi.fn(), put: vi.fn() };
    const cacheStorage = {
      match: vi.fn(),
      open: vi.fn().mockResolvedValue(cache),
      keys: vi.fn(),
    };
    const { handleFetch } = createServiceWorker(
      async () =>
        new Response("private report history", {
          headers: { "Cache-Control": "private, max-age=3600" },
        }),
      cacheStorage,
    );
    let response: Promise<Response> | undefined;

    handleFetch({
      request: navigationRequest("/dashboard"),
      respondWith(value: Promise<Response>) {
        response = value;
      },
    });

    expect(response).toBeDefined();
    expect((await response)?.headers.get("cache-control")).toBe(
      "private, no-store",
    );
    expect(cacheStorage.open).not.toHaveBeenCalled();
    expect(cache.put).not.toHaveBeenCalled();
  });

  it.each(["/api/v1/reports", "/api/v1/reports/report-private/photo"])(
    "does not intercept or cache private data at %s",
    (path) => {
      const cacheStorage = {
        match: vi.fn(),
        open: vi.fn(),
        keys: vi.fn(),
      };
      const { handleFetch } = createServiceWorker(vi.fn(), cacheStorage);
      let intercepted = false;

      handleFetch({
        request: new Request(`https://mvuvi.test${path}`),
        respondWith() {
          intercepted = true;
        },
      });

      expect(intercepted).toBe(false);
      expect(cacheStorage.open).not.toHaveBeenCalled();
    },
  );

  it("may cache a static build asset without caching API or report data", async () => {
    const cache = {
      match: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
    };
    const cacheStorage = {
      match: vi.fn(),
      open: vi.fn().mockResolvedValue(cache),
      keys: vi.fn(),
    };
    const fetchImplementation = vi.fn(async () => new Response("build asset"));
    const { handleFetch } = createServiceWorker(
      fetchImplementation,
      cacheStorage,
    );
    let response: Promise<Response> | undefined;

    handleFetch({
      request: new Request("https://mvuvi.test/_next/static/chunks/app.js"),
      respondWith(value: Promise<Response>) {
        response = value;
      },
    });

    expect(response).toBeDefined();
    expect(await (await response)?.text()).toBe("build asset");
    expect(cache.put).toHaveBeenCalledOnce();
    expect(cacheStorage.open).toHaveBeenCalledWith("mvuvi-offline-shell-v1");
    expect(fetchImplementation).toHaveBeenCalledOnce();
  });
});
