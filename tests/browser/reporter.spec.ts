import { test as base, expect, type Page, type Route } from "@playwright/test";
import {
  translate,
  type Locale,
  type MessageKey,
} from "../../src/features/locale/messages";

// Every API response in this suite is a fixture, not authenticated integration.
const test = base.extend<{
  api: Map<string, (route: Route) => Promise<void>>;
}>({
  api: async ({ context }, provide) => {
    const handlers = new Map<string, (route: Route) => Promise<void>>();
    const unexpected: string[] = [];
    await context.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== "http://127.0.0.1:3107") {
        unexpected.push(`${request.method()} ${url.origin}${url.pathname}`);
        await route.abort();
      } else if (url.pathname.startsWith("/api/")) {
        const handler = handlers.get(`${request.method()} ${url.pathname}`);
        if (handler) await handler(route);
        else {
          unexpected.push(`${request.method()} ${url.pathname}`);
          await route.abort();
        }
      } else await route.continue();
    });
    await provide(handlers);
    expect(
      unexpected,
      "No unfixture'd API or external HTTP request may escape",
    ).toEqual([]);
  },
});

async function evidence(page: Page, name: string) {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await page.screenshot({
    path: test.info().outputPath(`synthetic-${name}.png`),
    fullPage: true,
  });
  await test.info().attach(`synthetic-${name}`, {
    path: test.info().outputPath(`synthetic-${name}.png`),
    contentType: "image/png",
  });
}

async function language(page: Page, locale: Locale) {
  await page.getByRole("combobox").selectOption(locale);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

// Seed only the real offline workspace's remembered account ID, never a session
// or credential. The product creates the IndexedDB schema before this helper runs.
async function rememberOfflineReporter(page: Page, userId: string) {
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

// A generated single-pixel PNG, not a user photo or external image.
const syntheticPhoto = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);

for (const locale of ["en", "sw"] as const) {
  const t = (key: MessageKey) => translate(locale, key);
  test(`${locale}: account forms validate, register, reject sign-in and request recovery (API fixtures)`, async ({
    page,
    api,
  }) => {
    let registration: unknown;
    api.set("POST /api/auth/sign-up/email", async (route) => {
      registration = route.request().postDataJSON();
      await route.fulfill({
        json: {
          token: null,
          user: {
            id: "synthetic-reporter",
            email: "reporter@example.test",
            name: "Synthetic Reporter",
            emailVerified: false,
            role: "reporter",
          },
        },
      });
    });
    api.set("POST /api/auth/sign-in/email", async (route) => {
      await route.fulfill({
        status: 403,
        json: { code: "EMAIL_NOT_VERIFIED", message: "Email not verified" },
      });
    });
    api.set("POST /api/auth/request-password-reset", async (route) => {
      expect(route.request().postDataJSON().email).toBe(
        "reporter@example.test",
      );
      await route.fulfill({ json: { status: true } });
    });
    await page.goto("/register");
    await language(page, locale);
    await expect(
      page.getByRole("heading", {
        name: locale === "en" ? "Join Mvuvi" : "Jiunge na Mvuvi",
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: t("Create reporter account"), exact: true })
      .click();
    await expect(page.locator("#register-email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(registration).toBeUndefined();
    await page.locator("#register-name").fill("Synthetic Reporter");
    await page.locator("#register-email").fill("reporter@example.test");
    await page.locator("#register-password").fill("synthetic-browser-password");
    await page
      .getByRole("button", { name: t("Create reporter account"), exact: true })
      .click();
    await expect(page.getByRole("status")).toHaveText(
      t(
        "If this email can be registered, a verification link is on its way. Open it to activate your reporter account, then sign in.",
      ),
    );
    expect(registration).toMatchObject({
      name: "Synthetic Reporter",
      email: "reporter@example.test",
      callbackURL: "/verify-email",
    });
    expect(registration).not.toHaveProperty("role");
    await evidence(page, `${locale}-registration-fixture`);
    await page.getByRole("link", { name: t("Sign in"), exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await page.locator("#sign-in-email").fill("reporter@example.test");
    await page.locator("#sign-in-password").fill("synthetic-browser-password");
    await page.getByRole("button", { name: t("Sign in"), exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(
      t(
        "Verify your email before signing in. Check your inbox for the verification link.",
      ),
    );
    await page.getByRole("link", { name: t("Forgot password?") }).click();
    await page.locator("#reset-request-email").fill("reporter@example.test");
    await page.getByRole("button", { name: t("Send reset link") }).click();
    await expect(page.getByRole("status")).toHaveText(
      t(
        "If an account matches that address, a password-reset link has been sent.",
      ),
    );
    await evidence(page, `${locale}-recovery-fixture`);
  });

  test(`${locale}: map stays opt-in and offline/WebGL failures keep coordinate controls usable (no provider access)`, async ({
    page,
    api,
  }) => {
    void api; // Activates the suite's strict no-external-request fixture.
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: Parameters<typeof original>
      ) {
        if (String(args[0]).includes("webgl")) return null;
        return original.apply(this, args);
      } as typeof original;
    });
    await page.goto("/offline");
    // This heading only appears after the offline account check has hydrated.
    // Wait before selecting a locale so slow initial hydration cannot reset it.
    await expect(
      page.getByRole("heading", {
        name: "No reporter account is available offline",
      }),
    ).toBeVisible({ timeout: 30_000 });
    await language(page, locale);
    await expect(
      page.getByRole("heading", {
        name: t("No reporter account is available offline"),
      }),
    ).toBeVisible({ timeout: 30_000 });
    await rememberOfflineReporter(page, "synthetic-map-reporter");
    await expect(page.locator("html")).toHaveAttribute("lang", locale, {
      timeout: 30_000,
    });
    const createDraft = page.getByRole("link", {
      name: t("Create a local draft"),
      exact: true,
    });
    await expect(createDraft).toBeVisible({ timeout: 30_000 });
    await createDraft.click();
    const openMap = page.getByRole("button", {
      name: t("Open map"),
      exact: true,
    });
    await expect(openMap).toBeEnabled({ timeout: 30_000 });
    const mapFallback = page.getByRole("alert").filter({
      hasText: t(
        "The map is unavailable. Check your connection or enter coordinates manually. GPS is still available.",
      ),
    });
    await expect(page.locator(".maplibregl-map")).toHaveCount(0);
    await expect(page.locator("#latitude")).toHaveValue("");
    await expect(page.locator("#longitude")).toHaveValue("");
    await page.evaluate(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        get: () => false,
      });
      window.dispatchEvent(new Event("offline"));
    });
    // Losing connectivity before opt-in must not invent a map failure/alert.
    await expect(mapFallback).toHaveCount(0);
    await page
      .getByRole("button", { name: t("Open map"), exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({
        hasText: t(
          "The map is unavailable. Check your connection or enter coordinates manually. GPS is still available.",
        ),
      }),
    ).toBeVisible();
    await expect(page.locator(".maplibregl-map")).toHaveCount(0);
    await page.locator("#latitude").fill("0");
    await page.locator("#longitude").fill("0");
    await page.evaluate(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        get: () => true,
      });
      window.dispatchEvent(new Event("online"));
    });
    // Reconnection clears only map failure and never opens a map.
    await expect(mapFallback).toHaveCount(0);
    await expect(page.locator(".maplibregl-map")).toHaveCount(0);
    await page
      .getByRole("button", { name: t("Open map"), exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({
        hasText: t(
          "The map is unavailable. Check your connection or enter coordinates manually. GPS is still available.",
        ),
      }),
    ).toBeVisible();
    await expect(page.locator(".maplibregl-map")).toHaveCount(0);
    await expect(page.locator("#latitude")).toHaveValue("0");
    await expect(page.locator("#longitude")).toHaveValue("0");
    await expect(
      page.getByRole("button", { name: t("Use my current location") }),
    ).toBeEnabled();
  });

  test(`${locale}: GPS is opt-in, editable, confirmed, and submitted with provenance (API fixture)`, async ({
    page,
    context,
    api,
  }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({
      latitude: -4.0435,
      longitude: 39.6682,
      accuracy: 18.4,
    });
    let submittedReport: Record<string, unknown> | undefined;
    api.set("POST /api/v1/reports", async (route) => {
      const form = await new Response(
        Uint8Array.from(route.request().postDataBuffer() ?? []),
        {
          headers: {
            "content-type": route.request().headers()["content-type"],
          },
        },
      ).formData();
      submittedReport = JSON.parse(String(form.get("report")));
      await route.fulfill({
        status: 201,
        json: {
          id: "synthetic-gps-report",
          submission: { status: "submitted" },
          classification: {
            status: "queued",
            attempts: 0,
            suggestion: null,
            lastError: null,
            retryAvailable: false,
          },
        },
      });
    });

    await page.goto("/offline");
    await language(page, locale);
    await rememberOfflineReporter(page, "synthetic-gps-reporter");
    await page
      .getByRole("link", { name: t("Create a local draft"), exact: true })
      .click();
    await page.locator("#report-photo").setInputFiles({
      name: "synthetic-pixel.png",
      mimeType: "image/png",
      buffer: syntheticPhoto,
    });
    await page.locator("#observed-at").fill("2026-01-02T12:30");

    await page
      .getByRole("button", { name: t("Use my current location") })
      .click();
    await expect(page.locator("#latitude")).toHaveValue("-4.0435");
    await expect(page.locator("#longitude")).toHaveValue("39.6682");
    await expect(page.locator("fieldset [role='status']")).toContainText(
      "18 m",
    );
    await expect(page.getByRole("checkbox")).not.toBeChecked();

    await page.locator("#longitude").fill("39.6683");
    await expect(page.locator("fieldset [role='status']")).toHaveCount(0);
    await page
      .getByRole("button", { name: t("Use my current location") })
      .click();
    await expect(page.locator("#longitude")).toHaveValue("39.6682");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: t("Submit this draft") }).click();
    await expect(page.getByRole("status")).toContainText(
      t("Your report was submitted."),
    );
    expect(submittedReport).toMatchObject({
      location: {
        latitude: -4.0435,
        longitude: 39.6682,
        confirmed: true,
        source: "browser_geolocation",
        accuracyMeters: 18.4,
      },
    });
  });

  test(`${locale}: draft persists photo and fields, blocks offline submit, isolates remembered accounts, retries explicitly (API fixture)`, async ({
    page,
    context,
    api,
  }) => {
    const submissions: Array<{
      key: string | undefined;
      report: unknown;
      photoSize: number;
    }> = [];
    api.set("POST /api/v1/reports", async (route) => {
      const request = route.request();
      const form = await new Response(
        Uint8Array.from(request.postDataBuffer() ?? []),
        {
          headers: { "content-type": request.headers()["content-type"] },
        },
      ).formData();
      const photo = form.get("photo");
      expect(photo).toBeInstanceOf(File);
      submissions.push({
        key: request.headers()["idempotency-key"],
        report: JSON.parse(String(form.get("report"))),
        photoSize: photo instanceof File ? photo.size : 0,
      });
      if (submissions.length === 1)
        await route.abort("failed"); // Ambiguous network failure.
      else
        await route.fulfill({
          status: 201,
          json: {
            id: "synthetic-report-001",
            submission: { status: "submitted" },
            classification: {
              status: "queued",
              attempts: 0,
              suggestion: null,
              lastError: null,
              retryAvailable: false,
            },
          },
        });
    });
    await page.goto("/offline");
    await language(page, locale);
    await expect(
      page.getByRole("heading", {
        name: t("No reporter account is available offline"),
      }),
    ).toBeVisible();
    await rememberOfflineReporter(page, "synthetic-account-a");
    await page
      .getByRole("link", { name: t("Create a local draft"), exact: true })
      .click();
    const submit = page.getByRole("button", {
      name: t("Submit this draft"),
      exact: true,
    });
    await submit.click();
    await expect(page.locator("#report-photo")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(submissions).toHaveLength(0);
    await page.locator("#report-photo").setInputFiles({
      name: "synthetic-pixel.png",
      mimeType: "image/png",
      buffer: syntheticPhoto,
    });
    await page.locator("#observed-at").fill("2026-01-02T12:30");
    await page.locator("#latitude").fill("0");
    await page.locator("#longitude").fill("0");
    await page.getByRole("checkbox").check();
    await page.locator("#longitude").fill("1");
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await page.getByRole("checkbox").check();
    await page
      .locator("#description")
      .fill("SYNTHETIC ONLY — browser fixture observation");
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
    const draftLink = page.getByRole("link", {
      name: "SYNTHETIC ONLY — browser fixture observation",
      exact: true,
    });
    const draftHref = await draftLink.getAttribute("href");
    expect(draftHref).toContain("draftId=");
    await rememberOfflineReporter(page, "synthetic-account-b");
    await expect(
      page.getByText(t("No unsent local drafts."), { exact: true }),
    ).toBeVisible();
    await page.goto(draftHref!);
    await expect(page.locator("main").getByRole("alert")).toContainText(
      t("This local draft is unavailable for the signed-in account."),
    );
    await rememberOfflineReporter(page, "synthetic-account-a");
    await expect(page.locator("#description")).toHaveValue(
      "SYNTHETIC ONLY — browser fixture observation",
    );
    await expect(
      page.getByRole("img", {
        name: t("Preview of the photo selected for this report"),
      }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator("#longitude")).toHaveValue("1");
    await expect(page.getByRole("checkbox")).toBeChecked();
    await context.setOffline(true);
    await expect(submit).toBeDisabled();
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
    await evidence(page, `${locale}-saved-draft-offline`);
    expect(submissions).toHaveLength(0);
    await context.setOffline(false);
    await expect(submit).toBeEnabled();
    expect(submissions).toHaveLength(0); // Reconnect must not silently send.
    await submit.click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(
      t(
        "We could not submit the report. Check your connection and try again; your form data has been kept.",
      ),
    );
    await expect(page.locator("#description")).toHaveValue(
      "SYNTHETIC ONLY — browser fixture observation",
    );
    await submit.click();
    await expect(page.getByRole("status")).toContainText(
      t("Your report was submitted."),
    );
    await expect(page.getByRole("status")).toContainText(
      `${t("Classification")}: ${t("Queued")}`,
    );
    expect(submissions).toHaveLength(2);
    expect(submissions[0].key).toMatch(/^[0-9a-f-]{36}$/);
    expect(submissions[1]).toEqual(submissions[0]);
    expect(submissions[0].report).toMatchObject({
      observedAt: "2026-01-02T09:30:00.000Z",
      location: {
        latitude: 0,
        longitude: 1,
        confirmed: true,
        source: "manual_entry",
        accuracyMeters: null,
      },
    });
    expect(submissions[0].photoSize).toBe(syntheticPhoto.length);
    await evidence(page, `${locale}-submitted-queued-api-fixture`);
    await page
      .getByRole("link", { name: t("Back to saved drafts"), exact: true })
      .click();
    await expect(
      page.getByText(t("No unsent local drafts."), { exact: true }),
    ).toBeVisible();
  });
}
