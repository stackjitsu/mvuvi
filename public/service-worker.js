const OFFLINE_CACHE = "mvuvi-offline-shell-v1";
const OFFLINE_PATH = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(cacheOfflineShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) =>
                name.startsWith("mvuvi-offline-shell-") &&
                name !== OFFLINE_CACHE,
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    if (url.pathname === OFFLINE_PATH) {
      event.respondWith(offlineShellResponse(request));
      return;
    }

    if (url.pathname === "/") {
      event.respondWith(rootDocumentOrOffline(request));
      return;
    }

    if (isPrivateReporterPath(url.pathname)) {
      event.respondWith(privatePageOrOffline(request));
      return;
    }
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheStaticAsset(request));
  }
});

async function cacheOfflineShell() {
  const cache = await caches.open(OFFLINE_CACHE);
  const response = await fetch(OFFLINE_PATH, { cache: "reload" });
  if (!response.ok) throw new Error("The offline shell could not be cached.");
  await cache.put(OFFLINE_PATH, response.clone());

  const html = await response.text();
  const assets = new Set();
  for (const match of html.matchAll(
    /(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/gu,
  )) {
    const asset = new URL(match[1], self.location.origin);
    if (asset.origin === self.location.origin) assets.add(asset.href);
  }
  await Promise.all(
    [...assets].map((asset) => cache.add(asset).catch(() => undefined)),
  );
}

async function rootDocumentOrOffline(request) {
  try {
    return await fetch(new Request(request, { cache: "no-store" }));
  } catch {
    return Response.redirect(new URL(OFFLINE_PATH, self.location.origin), 302);
  }
}

async function offlineShellResponse(request) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response.ok) return response;
  } catch {
    // The cached shell contains no reporter identity or server report data.
  }
  const cached = await caches.match(OFFLINE_PATH);
  return (
    cached ??
    new Response("Offline draft shell is not available.", { status: 503 })
  );
}

async function privatePageOrOffline(request) {
  try {
    const response = await fetch(new Request(request, { cache: "no-store" }));
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "private, no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch {
    const requestUrl = new URL(request.url);
    const offlineUrl = new URL(OFFLINE_PATH, self.location.origin);
    if (requestUrl.pathname === "/reports/new") {
      const draftId = requestUrl.searchParams.get("draftId");
      if (draftId) {
        offlineUrl.searchParams.set("draftId", draftId);
      } else {
        offlineUrl.searchParams.set("new", "1");
      }
    }
    return Response.redirect(offlineUrl, 302);
  }
}

async function cacheStaticAsset(request) {
  const cache = await caches.open(OFFLINE_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

function isPrivateReporterPath(pathname) {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/reports" ||
    pathname.startsWith("/reports/")
  );
}
