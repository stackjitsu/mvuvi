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
      if (
        url.origin === "https://tiles.stadiamaps.com" &&
        url.pathname === "/styles/osm_bright.json"
      ) {
        await route.fulfill({
          json: {
            version: 8,
            sources: {},
            layers: [
              {
                id: "fixture-background",
                type: "background",
                paint: { "background-color": "#e9f4f3" },
              },
            ],
          },
        });
      } else if (url.origin !== "http://127.0.0.1:3107") {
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
  await page
    .getByRole("combobox", {
      name: translate("en", "Select language"),
    })
    .selectOption(locale);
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
  test(`${locale}: fisher dashboard stays responsive (API fixture)`, async ({
    page,
    api,
  }) => {
    api.set("GET /api/v1/fisher/profile", async (route) => {
      await route.fulfill({ json: { name: "Preview Fisher", profile: null } });
    });
    api.set("GET /api/v1/landings", async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set("GET /api/v1/catches", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "synthetic-catch-1",
              occurredAt: "2026-10-29T09:00:00.000Z",
              submittedAt: "2026-10-29T09:10:00.000Z",
              speciesName: "Tuna",
              quantity: 12,
              unit: "kg",
              totalValueCents: null,
              currency: "KES",
              fishingArea: null,
              notes: null,
              location: null,
              submission: { status: "submitted" },
            },
          ],
          nextCursor: null,
        },
      });
    });
    api.set("GET /api/v1/coastal-brief", async (route) => {
      const url = new URL(route.request().url());
      const area = url.searchParams.get("area") ?? "mombasa";
      void area;
      await route.fulfill({
        json: {
          area,
          checkedAt: "2026-10-29T12:30:00.000Z",
          models: {
            marine: { status: "available", name: "ECMWF WAM" },
            weather: { status: "available", name: "ECMWF IFS" },
            distributor: { name: "Open-Meteo" },
          },
          hours: Array.from({ length: 6 }, (_, index) => ({
            validAt: `2026-10-29T${String(13 + index).padStart(2, "0")}:00:00.000Z`,
            marine: {
              waveHeightM: 1.2 + index / 10,
              waveDirectionDeg: 120,
              wavePeriodSec: 7.5,
            },
            weather: {
              airTemperatureC: 27,
              windSpeedKph: 11 + index,
              windDirectionDeg: 155,
              windGustsKph: 16,
              precipitationMm: 0.2,
            },
          })),
        },
      });
    });

    await page.goto("/fisher-dashboard-fixture");
    await language(page, locale);
    await expect(
      page.getByRole("heading", { name: t("My fishing dashboard") }),
    ).toBeVisible();
    await expect(page.getByText(t("Your BMU and KeFS details"))).toBeVisible();
    await expect(
      page.getByRole("heading", { name: t("My BMU landings and money") }),
    ).toBeVisible();
    await expect(
      page.getByText(
        t(
          "BMU landing records will appear here when the station links them to your account.",
        ),
      ),
    ).toBeVisible();
    await page.getByText(t("Edit my fisher details")).click();
    await expect(
      page.getByText(
        t(
          "Profile source: self-reported. No KeFS registry connection is active.",
        ),
      ),
    ).toBeVisible();
    await expect(page.getByText(t("Not enough data yet"))).toBeVisible();
    await expect(
      page.getByText(
        t(
          "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.",
        ),
      ),
    ).toBeVisible();

    for (const width of [390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await evidence(page, `${locale}-fisher-dashboard-${width}`);
    }
  });
  test(`${locale}: catch finance marks incomplete costs and saves a net result`, async ({
    page,
    api,
  }) => {
    let savedPayload: Record<string, unknown> | null = null;
    const batch = {
      id: "batch-preview-1",
      speciesName: "Demo mullet",
      netKg: 10,
      measurementSource: "manual",
      saleAmountCents: 150000,
      saleStatus: "received",
      costsComplete: false,
      costs: [] as Array<{
        id: string;
        category: string;
        amountCents: number;
        currency: string;
        note: string | null;
      }>,
      totalCostsCents: 0,
    };
    api.set("GET /api/v1/fisher/profile", async (route) => {
      await route.fulfill({ json: { name: "Preview Fisher", profile: null } });
    });
    api.set("GET /api/v1/landings", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "landing-preview-1",
              siteName: "Local demo station",
              occurredAt: "2026-11-05T02:50:00.000Z",
              reportedLate: false,
              status: "verified",
              vesselType: "Dhow",
              vesselLengthM: 7.5,
              registrationRef: "DEMO-VESSEL-001",
              crewSize: 3,
              gearType: "Gillnet",
              gearCount: 2,
              fishingGround: "Demo area",
              vesselOwnershipReference: "Demo fisher-owned",
              durationHours: 4.25,
              batches: [batch],
            },
          ],
        },
      });
    });
    api.set(
      "POST /api/v1/landings/landing-preview-1/batches/batch-preview-1/finance",
      async (route) => {
        savedPayload = route.request().postDataJSON() as Record<
          string,
          unknown
        >;
        batch.costsComplete = savedPayload.costsComplete === true;
        batch.costs = (
          savedPayload.costs as Array<{
            category: string;
            amountKes: number;
            note: string | null;
          }>
        ).map((cost, index) => ({
          id: `cost-${index}`,
          category: cost.category,
          amountCents: Math.round(cost.amountKes * 100),
          currency: "KES",
          note: cost.note,
        }));
        batch.totalCostsCents = batch.costs.reduce(
          (total, cost) => total + cost.amountCents,
          0,
        );
        await route.fulfill({ json: { ok: true } });
      },
    );

    await page.goto("/fisher-dashboard-fixture");
    await language(page, locale);
    await expect(page.getByText(t("Trip details"))).toBeVisible();
    await expect(
      page.getByText(`${t("Fishing ground")}: Demo area`),
    ).toBeVisible();
    await expect(page.getByText(t("Net result not complete"))).toBeVisible();
    await page.getByRole("button", { name: t("Add a cost") }).click();
    await page.getByLabel(t("Cost amount in KES")).fill("500");
    await page.getByLabel(t("I have entered all costs for this catch")).check();
    await page.getByRole("button", { name: t("Save sale and costs") }).click();
    await expect(page.getByText(t("Catch finances saved."))).toBeVisible();
    await expect
      .poll(() => savedPayload)
      .toMatchObject({
        saleStatus: "received",
        saleAmountKes: 1500,
        costsComplete: true,
      });
    await expect(page.getByText(/1,000\.00/).first()).toBeVisible();
    await evidence(page, `${locale}-catch-finance-after-save`);
  });
  test(`${locale}: BMU station records participant metadata, trip context, and pending catch weights`, async ({
    page,
    api,
  }) => {
    const participants: Array<Record<string, unknown>> = [];
    const landings: Array<Record<string, unknown>> = [];
    let participantPayload: Record<string, unknown> | null = null;
    let landingPayload: Record<string, unknown> | null = null;
    api.set("GET /api/v1/bmu/sites", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "site-demo",
              name: "Demo BMU station",
              capabilities: ["landing_attendant"],
            },
          ],
        },
      });
    });
    api.set("GET /api/v1/ops/sites/site-demo/participants", async (route) => {
      await route.fulfill({ json: { items: participants } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/landings", async (route) => {
      await route.fulfill({
        json: { items: landings, capabilities: ["landing_attendant"] },
      });
    });
    api.set("POST /api/v1/ops/sites/site-demo/participants", async (route) => {
      participantPayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      const participant = {
        id: "participant-demo",
        displayName: participantPayload.displayName,
        externalReference: "LOCAL-01",
        membershipState: "unverified",
        bmuMemberReference: participantPayload.bmuMemberReference,
        kefsFisherReference: participantPayload.kefsFisherReference,
        fishingLicenceReference: null,
        fishingLicenceState: "unknown",
        fishingLicenceValidUntil: null,
        profileSource: "bmu_station_entry_unverified",
        defaultVesselType: "Dhow",
        defaultVesselLengthM: 7.5,
        defaultVesselRegistrationRef: "DEMO-REG",
        defaultVesselOwnershipReference: "Demo fisher owned",
        defaultGearType: "Gillnet",
        defaultGearCount: 2,
        linkedToAccount: true,
      };
      participants.push(participant);
      await route.fulfill({ status: 201, json: { participant } });
    });
    api.set("POST /api/v1/ops/sites/site-demo/landings", async (route) => {
      landingPayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      const batches = landingPayload.batches as Array<Record<string, unknown>>;
      landings.unshift({
        id: "landing-demo",
        participant: {
          id: "participant-demo",
          displayName: "Demo Fisher",
          externalReference: "LOCAL-01",
          bmuMemberReference: "BMU-01",
          kefsFisherReference: "KEFS-01",
          fishingLicenceReference: null,
          membershipState: "unverified",
        },
        occurredAt: landingPayload.occurredAt,
        recordedAt: "2026-11-06T07:00:00.000Z",
        reportedLate: landingPayload.reportedLate,
        vesselType: landingPayload.vesselType,
        vesselLengthM: landingPayload.vesselLengthM,
        registrationRef: landingPayload.registrationRef,
        crewSize: landingPayload.crewSize,
        gearType: landingPayload.gearType,
        gearCount: landingPayload.gearCount,
        fishingGround: landingPayload.fishingGround,
        vesselOwnershipReference: landingPayload.vesselOwnershipReference,
        durationHours: landingPayload.durationHours,
        status: "pending",
        revision: 0,
        canVerify: false,
        batches: batches.map((batch, index) => ({
          id: `batch-${index}`,
          ...batch,
          measurementSource: "manual",
        })),
      });
      await route.fulfill({
        status: 201,
        json: { id: "landing-demo", status: "pending" },
      });
    });

    await page.goto("/bmu-fixture");
    await language(page, locale);
    await expect(
      page.getByRole("heading", { name: t("BMU landing station") }),
    ).toBeVisible();
    await page.getByText(t("Add fisher participant")).click();
    await page.getByLabel(t("Fisher name")).fill("Demo Fisher");
    await page
      .getByLabel(t("Mvuvi account email (optional link)"))
      .fill("demo-fisher@example.test");
    await page.getByLabel(t("BMU member reference")).fill("BMU-01");
    await page.getByLabel(t("KeFS fisher reference")).fill("KEFS-01");
    await page.getByRole("button", { name: t("Add participant") }).click();
    await expect(
      page.getByText(
        t("Participant added. Membership and licence remain unverified."),
      ),
    ).toBeVisible();
    await expect
      .poll(() => participantPayload)
      .toMatchObject({
        displayName: "Demo Fisher",
        bmuMemberReference: "BMU-01",
        kefsFisherReference: "KEFS-01",
      });
    await expect(page.getByText("BMU-01")).toBeVisible();
    await expect(
      page.getByText(
        t(
          "Leave missing trip details blank; do not turn unknown values into zero.",
        ),
      ),
    ).toBeVisible();

    await page.getByLabel(t("Landing date and time")).fill("2026-11-06T10:00");
    await page.getByLabel(t("Crew size")).fill("3");
    await page.getByLabel(t("Fishing ground")).fill("Demo fishing ground");
    await page.getByLabel(t("Duration (hours)")).fill("4.5");
    await page
      .getByLabel(t("Species name or local fish type"))
      .fill("Demo reef fish");
    await page.getByLabel(t("Gross weight (kg; optional)")).fill("13");
    await page.getByLabel(t("Tare weight (kg; optional)")).fill("0.5");
    await page
      .getByRole("button", { name: t("Save landing for checking") })
      .click();
    await expect(
      page.getByText(t("Landing saved as pending verification.")),
    ).toBeVisible();
    await expect
      .poll(() => landingPayload)
      .toMatchObject({
        crewSize: 3,
        fishingGround: "Demo fishing ground",
        durationHours: 4.5,
        batches: [
          {
            speciesName: "Demo reef fish",
            grossKg: 13,
            tareKg: 0.5,
            netKg: 12.5,
          },
        ],
      });
    await expect(page.getByText("Demo reef fish")).toBeVisible();
    await expect(
      page.getByText(
        t("A different authorised checker must verify this landing."),
      ),
    ).toBeVisible();
  });
  test(`${locale}: human-reviewed waste evidence can prepare and download a referral without sending it`, async ({
    page,
    api,
  }) => {
    let prepared = false;
    let referralPosts = 0;
    const survey = {
      id: "survey-demo",
      surveyReference: "DEMO-WASTE-01",
      sha256: "a".repeat(64),
      capturedAt: null,
      cameraLatitude: null,
      cameraLongitude: null,
      observationLatitude: -4.05,
      observationLongitude: 39.67,
      observationPositionStatus: "estimated",
      observationAccuracyMeters: 25,
      reviewStatus: "reviewed",
      reviewedAt: "2026-11-06T07:00:00.000Z",
      reviewSummary: "Synthetic human review note.",
      createdAt: "2026-11-06T06:00:00.000Z",
      uploaderId: "synthetic-uploader",
      referral: null as { id: string; status: string } | null,
    };
    api.set("GET /api/v1/ops/sites", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "site-environment",
              name: "Demo coastal site",
              capabilities: ["environment_operator", "environment_reviewer"],
            },
          ],
        },
      });
    });
    api.set("GET /api/v1/ops/sites/site-environment/surveys", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              ...survey,
              referral: prepared
                ? { id: "referral-demo", status: "prepared" }
                : null,
            },
          ],
        },
      });
    });
    api.set(
      "GET /api/v1/ops/sites/site-environment/surveys/survey-demo/photo",
      async (route) => {
        await route.fulfill({ body: syntheticPhoto, contentType: "image/png" });
      },
    );
    api.set(
      "POST /api/v1/ops/sites/site-environment/surveys/survey-demo/referral",
      async (route) => {
        referralPosts += 1;
        const body = route.request().postDataJSON() as Record<string, unknown>;
        expect(body).toMatchObject({
          recipientCategory: "local_authority",
          summary: "Reviewed synthetic waste evidence for local follow-up.",
        });
        prepared = true;
        await route.fulfill({
          status: 201,
          json: { id: "referral-demo", status: "prepared" },
        });
      },
    );
    api.set(
      "GET /api/v1/ops/sites/site-environment/surveys/survey-demo/referral",
      async (route) => {
        await route.fulfill({
          body: JSON.stringify({
            schemaVersion: "mvuvi-referral-v1",
            referral: { status: "prepared_only_not_sent" },
          }),
          headers: {
            "Content-Type": "application/json",
            "Content-Disposition": "attachment; filename=demo-referral.json",
          },
        });
      },
    );

    await page.goto("/environment-fixture");
    await language(page, locale);
    await expect(page.getByText("DEMO-WASTE-01")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: t("Prepare referral package") }),
    ).toBeVisible();
    await page
      .getByLabel(t("Recipient category"))
      .selectOption("local_authority");
    await page
      .getByLabel(t("Referral summary"))
      .fill("Reviewed synthetic waste evidence for local follow-up.");
    await page
      .getByRole("button", { name: t("Prepare referral package") })
      .click();
    await expect(
      page.getByText(t("Referral package prepared. No message was sent.")),
    ).toBeVisible();
    await expect(
      page.getByText(t("Referral package prepared — not sent")),
    ).toBeVisible();
    await expect.poll(() => referralPosts).toBe(1);
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByRole("link", { name: t("Download prepared referral package") })
      .click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("demo-referral.json");
    expect(referralPosts).toBe(1);
  });
  test(`${locale}: USSD and fisheries concept simulations stay local and responsive`, async ({
    page,
    api,
  }) => {
    void api;
    await page.goto("/__concept_fixture__");
    await language(page, locale);
    await expect(
      page.getByRole("heading", { name: t("More ways to take part") }),
    ).toBeVisible();

    await page.getByRole("button", { name: t("Check demo points") }).click();
    await expect(page.getByText("120", { exact: true })).toBeVisible();
    await expect(
      page.getByText(t("demo points"), { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: new RegExp(t("Back to menu")) })
      .click();
    await page.getByRole("button", { name: t("Report pollution") }).click();
    await page.locator("#ussd-coast-area").selectOption("kilifi");
    await page.getByRole("button", { name: new RegExp(t("Continue")) }).click();
    await expect(
      page.getByText(t("Kilifi coast"), { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: new RegExp(t("Finish simulation")) })
      .click();
    await expect(
      page.getByText(
        t(
          "Nothing was transmitted or saved. No Mvuvi report or reward was created.",
        ),
      ),
    ).toBeVisible();

    await page
      .getByRole("button", { name: t("Record sample in simulation") })
      .click();
    await expect(
      page.getByText(t("Demo state only. This sample was not stored or sent.")),
    ).toBeVisible();
    await page
      .locator("#simulated-species-name")
      .fill("Synthetic local fish name");
    await page.getByRole("button", { name: t("Try note") }).click();
    await expect(
      page.getByText(
        t("Local demo note added; it will clear when you leave or reload."),
      ),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator("#simulated-species-name")).toHaveValue("");
    await expect(
      page.getByText(
        t("Local demo note added; it will clear when you leave or reload."),
      ),
    ).toHaveCount(0);

    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await evidence(page, `${locale}-community-sim-${width}`);
    }
  });

  test(`${locale}: public coastal entry is responsive at phone, tablet and desktop widths`, async ({
    page,
    api,
  }) => {
    void api; // Keep the strict no-external-request fixture active.
    await page.goto("/");
    await language(page, locale);
    await expect(
      page.getByRole("heading", {
        name: t("Simpler fish landings. Better coastal waste evidence."),
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: t("Report coastal waste"), exact: true }),
    ).toBeVisible();

    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(
        page.getByRole("heading", {
          name: t("Simpler fish landings. Better coastal waste evidence."),
        }),
      ).toBeVisible();
      await evidence(page, `${locale}-public-entry-${width}`);
    }
  });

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
      .getByRole("button", { name: t("Create Mvuvi account"), exact: true })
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
      .getByRole("button", { name: t("Create Mvuvi account"), exact: true })
      .click();
    await expect(page.getByRole("status")).toHaveText(
      t(
        "If this email can be registered, a verification link is on its way. Open it to activate your Mvuvi account, then sign in. BMU or environmental staff access is assigned separately.",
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

for (const locale of ["en", "sw"] as const) {
  const t = (key: MessageKey, values?: Record<string, string | number>) =>
    translate(locale, key, values);
  test(`${locale}: reviewer map keeps forecasts separate and notices newly eligible issue cells`, async ({
    page,
    api,
  }) => {
    await page.addInitScript((selectedLocale) => {
      localStorage.setItem("mvuvi-locale", selectedLocale);
    }, locale);

    let issueRequests = 0;
    api.set("GET /api/v1/reviewer/issues/grid", async (route) => {
      issueRequests += 1;
      const url = new URL(route.request().url());
      const toMonth = url.searchParams.get("toMonth") ?? "2026-10";
      await route.fulfill({
        json: {
          fromMonth: url.searchParams.get("fromMonth") ?? "2025-11",
          toMonth,
          timeZone: "Africa/Nairobi",
          gridSizeMeters: 1_000,
          minimumDistinctReporters: 5,
          cells:
            issueRequests < 2
              ? []
              : [
                  {
                    cellId: "synthetic-cell-01",
                    month: toMonth,
                    layer: "waste_pending",
                    reportCount: 6,
                    distinctReporterCount: 5,
                    bounds: {
                      west: 39.6,
                      south: -4.2,
                      east: 39.61,
                      north: -4.19,
                    },
                  },
                ],
        },
      });
    });
    let forecastRequests = 0;
    api.set("GET /api/v1/reviewer/coastal-brief", async (route) => {
      forecastRequests += 1;
      if (forecastRequests > 1) {
        await route.fulfill({ status: 503, json: { error: "UNAVAILABLE" } });
        return;
      }
      await route.fulfill({
        json: {
          checkedAt: "2026-10-30T12:00:00.000Z",
          refreshAfterSeconds: 1_800,
          areas: ["mombasa", "kilifi", "kwale", "lamu"].map((area) => ({
            area,
            status: "available",
            brief: {
              area,
              checkedAt: "2026-10-30T12:00:00.000Z",
              models: {
                marine: { status: "available", name: "ECMWF WAM" },
                weather: { status: "available", name: "ECMWF IFS" },
                distributor: { name: "Open-Meteo" },
              },
              hours: [
                {
                  validAt: "2026-10-30T13:00:00.000Z",
                  marine: {
                    waveHeightM: 1.2,
                    waveDirectionDeg: 120,
                    wavePeriodSec: 7.5,
                  },
                  weather: {
                    airTemperatureC: 27,
                    windSpeedKph: 11,
                    windDirectionDeg: 155,
                    windGustsKph: 16,
                    precipitationMm: 0.2,
                  },
                },
              ],
            },
          })),
        },
      });
    });

    await page.goto("/__reviewer_map_fixture__");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(
      page.getByRole("heading", {
        name: t("Latest coastal forecast by broad area"),
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: t("Mombasa coast") }),
    ).toBeVisible();
    const mombasaForecast = page
      .getByRole("heading", { name: t("Mombasa coast") })
      .locator("..");
    await expect(mombasaForecast).toContainText(/1[.,]2 m/);
    await expect(mombasaForecast).toContainText(/11(?:[.,]0)? km\/h/);
    await expect(
      page.getByText(
        t("Forecast refreshes every 30 minutes while this map is visible."),
      ),
    ).toBeVisible();
    await expect(
      page.getByText(
        t(
          "Satellite imagery and climate datasets are not connected. No imagery is shown until an approved Google Earth Engine project and source are available.",
        ),
      ),
    ).toBeVisible();
    const noticeText = t(
      "A new hotspot cell now meets the reporting threshold.",
    );
    const notice = page.getByRole("status").filter({ hasText: noticeText });
    await expect(notice).toHaveCount(0);
    await expect(page.locator(".maplibregl-canvas")).toBeVisible();
    const reportCellsLayer = page.getByLabel(
      t("Privacy-thresholded report cells"),
    );
    const forecastMarkersLayer = page.getByLabel(
      t("Broad-area forecast markers"),
    );
    const satelliteLayer = page.getByLabel(
      t("Satellite imagery — not connected"),
    );
    await expect(reportCellsLayer).toBeChecked();
    await expect(forecastMarkersLayer).toBeChecked();
    await expect(satelliteLayer).toBeDisabled();
    await forecastMarkersLayer.uncheck();
    await expect(forecastMarkersLayer).not.toBeChecked();
    await forecastMarkersLayer.check();

    await page.getByRole("button", { name: t("Refresh issue data") }).click();
    await expect(notice).toBeVisible();
    await expect(
      page.getByText(
        t("This notice is in-app only and is not a safety alert."),
      ),
    ).toBeVisible();
    await expect(
      page.getByText(
        t(
          "It marks submitted reports or observations, not a confirmed incident.",
        ),
      ),
    ).toBeVisible();

    await page.getByRole("button", { name: t("Refresh forecast") }).click();
    await expect(
      page.getByText(t("Refresh failed; the displayed forecast may be stale.")),
    ).toBeVisible();
    await expect(mombasaForecast).toContainText(/1[.,]2 m/);

    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await evidence(page, `${locale}-reviewer-live-map-${width}`);
    }
    expect(issueRequests).toBeGreaterThanOrEqual(2);
  });
}

for (const locale of ["en", "sw"] as const) {
  const t = (key: MessageKey, values?: Record<string, string | number>) =>
    translate(locale, key, values);

  test(`${locale}: public judge demo is local, interactive, and responsive`, async ({
    page,
  }) => {
    const prohibitedRequests: string[] = [];
    await page.addInitScript((selectedLocale) => {
      localStorage.setItem("mvuvi-locale", selectedLocale);
    }, locale);
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (
        url.origin !== "http://127.0.0.1:3107" ||
        url.pathname.startsWith("/api/")
      ) {
        prohibitedRequests.push(`${request.method()} ${url.href}`);
      }
    });

    await page.goto("/");
    await page
      .getByRole("link", { name: t("Try the interactive judge demo") })
      .click();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(
      page.getByRole("heading", { name: t("Mvuvi field-to-response demo") }),
    ).toBeVisible();
    await expect(
      page.getByText(t("NO SIGN-IN"), { exact: true }),
    ).toBeVisible();

    await page.getByRole("tab", { name: t("Feature-phone USSD") }).click();
    await page.getByRole("button", { name: t("Report pollution") }).click();
    await page.getByLabel(t("Coast area")).selectOption("kilifi");
    await page.getByRole("button", { name: `1 · ${t("Continue")}` }).click();
    await expect(page.getByText(t("Kilifi coast"))).toBeVisible();
    await page
      .getByRole("button", { name: `1 · ${t("Finish simulation")}` })
      .click();
    await expect(
      page.getByText(
        t(
          "Nothing was transmitted or saved. No Mvuvi report or reward was created.",
        ),
      ),
    ).toBeVisible();

    await page.getByRole("tab", { name: t("Fisheries station") }).click();
    await expect(page.getByText(/27\.4/)).toBeVisible();
    await page
      .getByRole("button", { name: t("Generate next synthetic reading") })
      .click();
    await expect(page.getByText(/26\.9/)).toBeVisible();
    await page
      .getByRole("button", { name: t("Record sample in simulation") })
      .click();
    await expect(
      page.getByText(t("Demo state only. This sample was not stored or sent.")),
    ).toBeVisible();
    await page.getByLabel(t("Common/local name")).fill("Demo name");
    await page.getByRole("button", { name: t("Try note") }).click();
    await expect(
      page.getByText(
        t("Local demo note added; it will clear when you leave or reload."),
      ),
    ).toBeVisible();

    await page.getByRole("tab", { name: t("Agency workload") }).click();
    await page.getByRole("button", { name: /SIM-CASE-002/ }).click();
    await page
      .getByLabel(t("Route to (simulation only)"))
      .selectOption("Public agency desk (simulation)");
    await page
      .getByRole("button", { name: t("Acknowledge demo case") })
      .click();
    await expect(
      page.getByText(t("Simulated acknowledgement received")).first(),
    ).toBeVisible();
    await expect(page.getByText("2", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: t("Record simulated response") })
      .click();
    await page.getByRole("button", { name: t("Close demo case") }).click();
    await expect(page.getByText("1", { exact: true })).toBeVisible();
    await evidence(page, `${locale}-judge-agency-workload`);
    await page.getByRole("button", { name: t("Reset all demo cases") }).click();
    await expect(page.getByText("3", { exact: true })).toBeVisible();

    await page.getByRole("tab", { name: t("GIS layer explorer") }).click();
    await page.getByRole("button", { name: t("Satellite access") }).click();
    await expect(
      page.getByRole("heading", { name: t("Satellite layer not connected") }),
    ).toBeVisible();
    await expect(
      page.getByText(t("No imagery request is made from this demo.")),
    ).toBeVisible();

    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await evidence(page, `${locale}-judge-demo-${width}`);
    }
    expect(prohibitedRequests).toEqual([]);
  });
}
