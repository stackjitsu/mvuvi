import { test, expect, type Page } from "@playwright/test";
import { translate, type MessageKey } from "../../src/features/locale/messages";

async function controlledWorkspace(page: Page) {
  await page.goto("/offline");
  await expect(
    page.getByRole("heading", {
      name: "No reporter account is available offline",
    }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((done) =>
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => done(),
          { once: true },
        ),
      );
    }
  });
  expect(
    await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
  ).toBe("http://127.0.0.1:3108/service-worker.js");
}

// A remembered ID is only local workspace scope, never an authenticated session.
async function remember(page: Page, userId: string) {
  await page.evaluate(async (id) => {
    await new Promise<void>((done, reject) => {
      const request = indexedDB.open("mvuvi-reporter-drafts", 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("settings", "readwrite");
        tx.objectStore("settings").put({ key: "active-reporter", userId: id });
        tx.oncomplete = () => {
          db.close();
          done();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
  }, userId);
  await page.reload();
}

const photo = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);

test("real worker serves document reload and root/private navigation offline", async ({
  page,
  context,
}) => {
  await controlledWorkspace(page);
  await context.setOffline(true);
  const response = await page.reload();
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(
    page.getByRole("heading", {
      name: "No reporter account is available offline",
    }),
  ).toBeVisible();
  for (const route of ["/", "/dashboard", "/reports/synthetic-unsubmitted"]) {
    await page.goto(route);
    await expect(page).toHaveURL("http://127.0.0.1:3108/offline");
    await expect(
      page.getByRole("heading", {
        name: "No reporter account is available offline",
      }),
    ).toBeVisible();
  }
});

test("draft text and photo recover after offline reload and draftId fallback, scoped to remembered reporter", async ({
  page,
  context,
}, info) => {
  const locale = info.project.name === "offline-mobile" ? "sw" : "en";
  const t = (key: MessageKey) => translate(locale, key);
  await controlledWorkspace(page);
  await page.getByRole("combobox").selectOption(locale);
  await remember(page, "synthetic-offline-a");
  await context.setOffline(true);
  await page.goto("/reports/new");
  await expect(page).toHaveURL("http://127.0.0.1:3108/offline?new=1");
  await page.locator("#description").fill("SYNTHETIC ONLY — offline recovery");
  await page.locator("#report-photo").setInputFiles({
    name: "synthetic-pixel.png",
    mimeType: "image/png",
    buffer: photo,
  });
  await page.locator("#latitude").fill("0");
  await page.locator("#longitude").fill("1");
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: t("Save draft on this device") })
    .click();
  await expect(
    page.getByText(
      t("Saved on this device. You can close the app and reopen it later."),
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("link", { name: t("Back to saved drafts"), exact: true })
    .click();
  const href = await page
    .getByRole("link", {
      name: "SYNTHETIC ONLY — offline recovery",
      exact: true,
    })
    .getAttribute("href");
  const draftId = new URL(href!, page.url()).searchParams.get("draftId");
  expect(draftId).toBeTruthy();
  await page.goto(`/reports/new?draftId=${draftId}`);
  await expect(page).toHaveURL(
    `http://127.0.0.1:3108/offline?draftId=${draftId}`,
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.locator("#description")).toHaveValue(
    "SYNTHETIC ONLY — offline recovery",
  );
  await expect(page.locator("#longitude")).toHaveValue("1");
  await expect(page.getByRole("checkbox")).toBeChecked();
  const preview = page.getByRole("img", {
    name: t("Preview of the photo selected for this report"),
  });
  await expect(preview).toBeVisible();
  await expect
    .poll(() =>
      preview.evaluate((img: HTMLImageElement) => ({
        loaded: img.complete,
        width: img.naturalWidth,
        height: img.naturalHeight,
      })),
    )
    .toEqual({ loaded: true, width: 1, height: 1 });
  await expect(
    page.getByRole("button", { name: t("Submit this draft"), exact: true }),
  ).toBeDisabled();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  const screenshot = info.outputPath(
    `synthetic-${locale}-recovered-offline.png`,
  );
  await page.screenshot({ path: screenshot, fullPage: true });
  await info.attach(`synthetic-${locale}-recovered-offline`, {
    path: screenshot,
    contentType: "image/png",
  });
  await remember(page, "synthetic-offline-b");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    t("This local draft is unavailable for the signed-in account."),
  );
  await expect(page.locator("#description")).toHaveCount(0);
  await expect(preview).toHaveCount(0);
  await remember(page, "synthetic-offline-a");
  await expect(page.locator("#description")).toHaveValue(
    "SYNTHETIC ONLY — offline recovery",
  );
  await expect(preview).toBeVisible();
});

test("worker caches only generic shell and static assets, never private document/API/photo fixtures", async ({
  page,
  context,
}) => {
  await controlledWorkspace(page);
  await remember(page, "synthetic-offline-a");
  await page.goto("/offline?new=1");
  await page.locator("#description").fill("SYNTHETIC ONLY — offline recovery");
  await page.locator("#report-photo").setInputFiles({
    name: "synthetic-pixel.png",
    mimeType: "image/png",
    buffer: photo,
  });
  await page.getByRole("button", { name: "Save draft on this device" }).click();
  await expect(
    page.getByText(
      "Saved on this device. You can close the app and reopen it later.",
      { exact: true },
    ),
  ).toBeVisible();
  const privateDocument = await page.goto("/reports/synthetic-private-probe");
  expect(privateDocument?.status()).toBe(403);
  expect(privateDocument?.headers()["cache-control"]).toBe("private, no-store");
  await page.goto("/offline");
  const probes = [
    "/api/v1/reports/synthetic-cache-probe",
    "/api/v1/reports/synthetic-cache-probe/photo",
  ];
  for (const path of probes) {
    const result = await page.evaluate(async (url) => {
      const response = await fetch(url, { cache: "no-store" });
      return {
        status: response.status,
        fixture: response.headers.get("x-mvuvi-test-boundary"),
        policy: response.headers.get("cache-control"),
        type: response.headers.get("content-type"),
        bytes: (await response.arrayBuffer()).byteLength,
      };
    }, path);
    expect(result).toMatchObject({
      status: 200,
      fixture: "synthetic-fixture-not-authenticated-backend",
      policy: "private, no-store",
    });
    expect(result.type).toBe(
      path.endsWith("/photo") ? "image/png" : "application/json",
    );
    expect(result.bytes).toBeGreaterThan(0);
  }
  const entries = await page.evaluate(async () => {
    const result = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const response = await cache.match(request);
        result.push({
          name,
          url: request.url,
          cookie: response?.headers.get("set-cookie"),
          shell:
            new URL(request.url).pathname === "/offline"
              ? await response?.text()
              : null,
        });
      }
    }
    return result;
  });
  expect(
    entries.some((entry) => new URL(entry.url).pathname === "/offline"),
  ).toBe(true);
  expect(
    entries.some((entry) =>
      new URL(entry.url).pathname.startsWith("/_next/static/"),
    ),
  ).toBe(true);
  for (const entry of entries) {
    const url = new URL(entry.url);
    expect(url.origin).toBe("http://127.0.0.1:3108");
    expect(
      url.pathname === "/offline" || url.pathname.startsWith("/_next/static/"),
      `Forbidden cache entry: ${entry.url}`,
    ).toBe(true);
    expect(entry.cookie).toBeNull();
    if (entry.shell) {
      expect(url.search).toBe("");
      expect(entry.shell).not.toContain("SYNTHETIC PRIVATE PROBE");
      expect(entry.shell).not.toContain("synthetic-offline-a");
      expect(entry.shell).not.toContain("SYNTHETIC ONLY — offline recovery");
    }
  }
  await context.setOffline(true);
  for (const path of probes) {
    expect(
      await page.evaluate(async (url) => {
        try {
          await fetch(url, { cache: "no-store" });
          return "served";
        } catch {
          return "unavailable";
        }
      }, path),
      `Private fixture must not be available offline: ${path}`,
    ).toBe("unavailable");
  }
});
