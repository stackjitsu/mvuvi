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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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

// Trips and SOS load with the BMU workspace; specs not about trips get empty data.
function mockEmptyTrips(
  api: Map<string, (route: Route) => Promise<void>>,
  siteId: string,
) {
  api.set(`GET /api/v1/bmu/sites/${siteId}/trips`, async (route) => {
    await route.fulfill({
      json: { items: [], incidents: [], unassigned: { count: 0, items: [] } },
    });
  });
  api.set(`GET /api/v1/bmu/sites/${siteId}/vessels`, async (route) => {
    await route.fulfill({ json: { items: [] } });
  });
  api.set(`GET /api/v1/bmu/sites/${siteId}/zone-alerts`, async (route) => {
    await route.fulfill({ json: { items: [] } });
  });
  mockAnalytics(api, siteId);
}

// Trip analytics load when the Trips tab opens. Default: no trips counted.
function emptyGroup() {
  return {
    trips: 0,
    hours: 0,
    simulatedTrips: 0,
    enoughTrips: false,
    species: [],
  };
}
function mockAnalytics(
  api: Map<string, (route: Route) => Promise<void>>,
  siteId: string,
  fixture: {
    cpue?: Record<string, unknown>;
    grounds?: Record<string, unknown>;
  } = {},
) {
  api.set(`GET /api/v1/bmu/sites/${siteId}/analytics/cpue`, async (route) => {
    await route.fulfill({
      json: {
        period: { from: "2025-11-09", to: "2026-11-08" },
        filters: { species: null, vesselId: null },
        site: emptyGroup(),
        byMonth: [],
        byVessel: [],
        counts: {
          tripsInPeriod: 0,
          openTrips: 0,
          includedTrips: 0,
          excludedTrips: 0,
          excludedWithoutLanding: 0,
          excludedInvalidHours: 0,
          unverifiedLandingTrips: 0,
          simulatedTrips: 0,
        },
        minTrips: 5,
        speciesOptions: [],
        simulated: false,
        truncated: false,
        ...fixture.cpue,
      },
    });
  });
  api.set(
    `GET /api/v1/bmu/sites/${siteId}/analytics/grounds`,
    async (route) => {
      await route.fulfill({
        json: {
          period: { from: "2025-11-09", to: "2026-11-08" },
          filters: { species: null },
          scope: "shared",
          cells: [],
          minVessels: 3,
          suppressedCells: 0,
          totalCells: 0,
          positionsCounted: 0,
          tripsWithPositions: 0,
          simulatedPositions: 0,
          cellDegrees: 0.01,
          tripsInPeriod: 0,
          simulated: false,
          truncated: false,
          ...fixture.grounds,
        },
      });
    },
  );
}

for (const locale of ["en", "sw"] as const) {
  const t = (key: MessageKey, values?: Record<string, string | number>) =>
    translate(locale, key, values);
  test(`${locale}: fisher dashboard stays responsive (API fixture)`, async ({
    page,
    api,
  }) => {
    api.set("GET /api/v1/fisher/profile", async (route) => {
      await route.fulfill({ json: { name: "Preview Fisher", profile: null } });
    });
    api.set("GET /api/v1/assistance", async (route) => {
      await route.fulfill({ json: { items: [] } });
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
      page.getByRole("heading", { name: t("My fishing overview") }),
    ).toBeVisible();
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
    await expect(page.getByText(t("My details"))).toBeVisible();
    await expect(
      page.getByText(t("Not enough data yet")).first(),
    ).toBeVisible();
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
  test(`${locale}: fisher sees checked landing, trip and sale details read-only`, async ({
    page,
    api,
  }) => {
    // Fisher finance editing is switched off until an assisted-finance
    // workflow exists, so no finance POST is fixtured: any attempt to save
    // would escape the strict fixture and fail the test.
    api.set("GET /api/v1/coastal-brief", async (route) => {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    });
    api.set("GET /api/v1/fisher/profile", async (route) => {
      await route.fulfill({ json: { name: "Preview Fisher", profile: null } });
    });
    api.set("GET /api/v1/assistance", async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set("GET /api/v1/landings", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "landing-preview-1",
              reference: "LDG-2026-00007",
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
              batches: [
                {
                  id: "batch-preview-1",
                  speciesName: "Demo mullet",
                  netKg: 10,
                  measurementSource: "manual",
                  saleAmountCents: 150000,
                  saleStatus: "received",
                  saleReceivedAt: "2026-11-05T10:00:00.000Z",
                  costsComplete: false,
                  costs: [],
                  totalCostsCents: 0,
                },
              ],
            },
          ],
        },
      });
    });

    await page.goto("/fisher-dashboard-fixture");
    await language(page, locale);
    await expect(page.getByText("LDG-2026-00007").first()).toBeVisible();
    await expect(page.getByText(t("Checked by the BMU"))).toBeVisible();
    await page.getByText(t("Show details")).click();
    await expect(page.getByText("Demo area")).toBeVisible();
    await expect(
      page.getByText(t("Money received on"), { exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/1,500\.00/).first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: t("Save sale and costs") }),
    ).toHaveCount(0);
    await evidence(page, `${locale}-fisher-landing-read-only`);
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
    api.set("GET /api/v1/coastal-brief", async (route) => {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/participants", async (route) => {
      await route.fulfill({ json: { items: participants } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/landings", async (route) => {
      await route.fulfill({
        json: { items: landings, capabilities: ["landing_attendant"] },
      });
    });
    mockEmptyTrips(api, "site-demo");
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
        json: {
          id: "landing-demo",
          status: "pending",
          reference: "LDG-2026-00001",
        },
      });
    });

    await page.goto("/bmu-fixture");
    await language(page, locale);
    await expect(
      page.getByRole("heading", { level: 1, name: "Demo BMU station" }),
    ).toBeVisible();
    await page.getByText(t("Add fisher participant")).click();
    await page.getByLabel(t("Fisher name")).fill("Demo Fisher");
    await page
      .getByLabel(t("Mvuvi account email (optional link)"))
      .fill("demo-fisher@example.test");
    await page.getByLabel(t("BMU member reference")).fill("BMU-01");
    await page.getByLabel(t("KeFS fisher reference")).fill("KEFS-01");
    await page
      .locator("form")
      .getByRole("button", { name: t("Add participant") })
      .click();
    await expect(
      page
        .getByText(
          t(
            "Participant saved. Account link status is shown explicitly; membership and licence remain unverified.",
          ),
        )
        .first(),
    ).toBeVisible();
    await expect
      .poll(() => participantPayload)
      .toMatchObject({
        displayName: "Demo Fisher",
        bmuMemberReference: "BMU-01",
        kefsFisherReference: "KEFS-01",
      });

    // One page: participant, trip, species and weights, then save.
    // The new participant is preselected.
    await expect(page.getByLabel(t("Fisher participant"))).toHaveValue(
      "participant-demo",
    );
    // Trip context; unknown values stay blank.
    await page.getByLabel(t("Landing date and time")).fill("2026-11-06T10:00");
    await page.getByLabel(t("Fishing ground")).fill("Demo fishing ground");
    await page.getByText(t("More trip details")).click();
    await page.getByLabel(t("Crew size")).fill("3");
    await page.getByLabel(t("Duration (hours)")).fill("4.5");
    // Species and weights; net is derived from gross minus tare.
    await page
      .getByLabel(t("Species name or local fish type"))
      .fill("Demo reef fish");
    await page.getByLabel(t("Gross weight (kg; optional)")).fill("13");
    await page.getByLabel(t("Tare weight (kg; optional)")).fill("0.5");
    const summary = page.getByRole("complementary", {
      name: t("Landing summary"),
    });
    await expect(summary.getByText("12.5 " + t("kg")).first()).toBeVisible();
    await page
      .getByRole("button", { name: t("Save landing for checking") })
      .click();
    await expect(
      page
        .getByText(
          t("{reference} saved on the server and added to Needs checking.", {
            reference: "LDG-2026-00001",
          }),
        )
        .first(),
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
  });
  test(`${locale}: BMU trips show simulated SOS first, acknowledge without rescue claims, and link a landing`, async ({
    page,
    api,
  }) => {
    const now = Date.now();
    const iso = (offsetMinutes: number) =>
      new Date(now + offsetMinutes * 60_000).toISOString();
    let acknowledged = false;
    let ackKey: string | null = null;
    let linkPayload: Record<string, unknown> | null = null;
    const trip = {
      id: "trip-demo",
      reference: "TRP-2026-00001",
      vesselId: "vessel-demo",
      vessel: {
        id: "vessel-demo",
        label: "DHOW-001",
        registrationRef: "DEMO-REG",
      },
      siteId: "site-demo",
      status: "dispatched",
      dispatchedAt: iso(-120),
      expectedReturnAt: iso(240),
      returnedAt: null,
      closedAt: null,
      closeReason: null,
      landingId: null,
      crewSize: 3,
      gearType: "Handline",
      gearCount: 2,
      hoursAtSea: null,
      simulated: true,
      lastPosition: null,
      openSosCount: 1,
    };
    const incident = () => ({
      id: "incident-demo",
      tripId: "trip-demo",
      vesselId: "vessel-demo",
      vessel: { label: "DHOW-001", registrationRef: "DEMO-REG" },
      deviceId: "wokwi-gps-001",
      incidentId: "sos-00000065-23000",
      state: acknowledged ? "acknowledged" : "open",
      simulated: true,
      openedAt: iso(-10),
      lastEventAt: iso(-5),
      lastPosition: {
        latitude: -4.05992,
        longitude: 39.71006,
        fixCapturedAt: iso(-6),
        positionAgeAtReceiptMs: 16011,
      },
      acknowledgedAt: acknowledged ? iso(0) : null,
      acknowledgedByName: acknowledged ? "Demo Attendant" : null,
      cancelledAt: null,
    });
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
    api.set("GET /api/v1/coastal-brief", async (route) => {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/participants", async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/landings", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "landing-demo",
              reference: "LDG-2026-00009",
              participant: {
                id: "participant-demo",
                displayName: "Demo Fisher",
              },
              occurredAt: iso(-1),
              recordedAt: iso(-1),
              reportedLate: false,
              status: "pending",
              revision: 0,
              batches: [],
              reviewEvents: [],
            },
          ],
          capabilities: ["landing_attendant"],
        },
      });
    });
    mockAnalytics(api, "site-demo");
    api.set("GET /api/v1/bmu/sites/site-demo/trips", async (route) => {
      await route.fulfill({
        json: {
          items: [
            linkPayload
              ? { ...trip, status: "returned", landingId: "landing-demo" }
              : trip,
          ],
          incidents: [incident()],
          unassigned: { count: 0, items: [] },
        },
      });
    });
    api.set("GET /api/v1/bmu/sites/site-demo/vessels", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "vessel-demo",
              label: "DHOW-001",
              registrationRef: "DEMO-REG",
              vesselType: "Dhow",
              active: true,
              owner: null,
              tracker: {
                deviceId: "wokwi-gps-001",
                source: "wokwi_simulated",
                simulated: true,
                pairedAt: iso(-200),
              },
              openTripId: linkPayload ? null : "trip-demo",
            },
          ],
        },
      });
    });
    api.set(
      "GET /api/v1/bmu/sites/site-demo/trips/trip-demo",
      async (route) => {
        await route.fulfill({
          json: {
            trip: linkPayload ? { ...trip, status: "returned" } : trip,
            route: [
              {
                eventId: "gps-00000065-1",
                kind: "position",
                latitude: -4.05992,
                longitude: 39.71006,
                fixCapturedAt: iso(-30),
                capturedAt: iso(-30),
                receivedAt: iso(-30),
                positionAgeAtReceiptMs: 1001,
                fresh: true,
                simulated: true,
              },
            ],
            routeTruncated: false,
            eventCount: 2,
            incidents: [incident()],
            landing: null,
            cpue: null,
          },
        });
      },
    );
    api.set(
      "POST /api/v1/bmu/sites/site-demo/sos/incident-demo/acknowledge",
      async (route) => {
        ackKey = route.request().headers()["idempotency-key"] ?? null;
        acknowledged = true;
        await route.fulfill({ json: { incident: incident(), replay: false } });
      },
    );
    // Protected-area evidence on the synthetic demo zone (never a real boundary).
    let zoneReview: { action: string; reason?: string } | null = null;
    const zoneAlert = () => ({
      id: "zone-alert-demo",
      tripId: "trip-demo",
      tripReference: "TRP-2026-00001",
      vessel: {
        id: "vessel-demo",
        label: "DHOW-001",
        registrationRef: "DEMO-REG",
      },
      area: {
        id: "area-demo",
        name: "Demo protected zone (synthetic)",
        source: "synthetic_demo",
        wdpaId: null,
        designation: "Synthetic demo zone",
        iucnCategory: null,
        realm: "marine",
        synthetic: true,
        sourceVersion: "fixture-v1",
        licence: "Synthetic test geometry.",
        attribution: "Synthetic — made for Mvuvi tests; not from WDPA.",
      },
      firstCapturedAt: iso(-30),
      lastCapturedAt: iso(-30),
      pointCount: 1,
      simulated: true,
      state: zoneReview ? "dismissed_with_reason" : "open",
      reviewedAt: zoneReview ? iso(0) : null,
      reviewedByName: zoneReview ? "Demo Attendant" : null,
      reason: zoneReview?.reason ?? null,
      newPointsSinceReview: false,
    });
    api.set("GET /api/v1/bmu/sites/site-demo/zone-alerts", async (route) => {
      await route.fulfill({ json: { items: [zoneAlert()] } });
    });
    api.set(
      "GET /api/v1/bmu/sites/site-demo/trips/trip-demo/zone-alerts",
      async (route) => {
        await route.fulfill({
          json: {
            items: [
              {
                ...zoneAlert(),
                geometry: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [39.7, -4.07],
                      [39.72, -4.07],
                      [39.72, -4.05],
                      [39.7, -4.05],
                      [39.7, -4.07],
                    ],
                  ],
                },
                points: [
                  {
                    eventId: "gps-00000065-1",
                    latitude: -4.05992,
                    longitude: 39.71006,
                    fixCapturedAt: iso(-30),
                    simulated: true,
                  },
                ],
              },
            ],
            pointsTruncated: false,
          },
        });
      },
    );
    api.set(
      "POST /api/v1/bmu/sites/site-demo/zone-alerts/zone-alert-demo/review",
      async (route) => {
        expect(route.request().headers()["idempotency-key"]).toBeTruthy();
        zoneReview = route.request().postDataJSON() as typeof zoneReview;
        await route.fulfill({ json: { alert: zoneAlert(), replay: false } });
      },
    );
    api.set(
      "POST /api/v1/bmu/sites/site-demo/trips/trip-demo/landing",
      async (route) => {
        linkPayload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          json: {
            tripId: "trip-demo",
            reference: "TRP-2026-00001",
            status: "returned",
            landingId: "landing-demo",
            replay: false,
          },
        });
      },
    );

    await page.goto("/bmu-fixture");
    await language(page, locale);
    const alerts = page.getByRole("region", {
      name: t("SOS alerts from this BMU's vessels"),
    });
    await expect(alerts).toBeVisible();
    // SOS comes before the station tabs.
    const alertsBox = await alerts.boundingBox();
    const tabsBox = await page
      .getByRole("tablist", { name: t("BMU station sections") })
      .boundingBox();
    expect(alertsBox && tabsBox && alertsBox.y < tabsBox.y).toBe(true);
    await expect(alerts.getByText(t("Simulated"))).toBeVisible();
    await expect(alerts.getByText("-4.05992, 39.71006")).toBeVisible();
    await expect(
      alerts.getByText(
        t(
          "Mvuvi does not contact rescue services or send alerts outside this screen. Acknowledging records only that someone at this BMU has seen the alert. Follow your BMU's own emergency procedure.",
        ),
      ),
    ).toBeVisible();
    await alerts
      .getByRole("button", { name: t("Acknowledge: I have seen this alert") })
      .click();
    await expect(
      alerts.getByText(t("SOS — acknowledged at BMU")),
    ).toBeVisible();
    expect(ackKey).toBeTruthy();
    await expect(
      page.getByText(/rescue (is|has been) dispatched/i),
    ).toHaveCount(0);

    await page.getByRole("tab", { name: new RegExp(t("Trips")) }).click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: t("Trips"),
        exact: true,
      }),
    ).toBeVisible();
    const zones = page.getByRole("region", {
      name: t("Protected-area alerts"),
    });
    await expect(
      zones.getByText(
        t("Reported positions inside {area}", {
          area: "Demo protected zone (synthetic)",
        }),
      ),
    ).toBeVisible();
    await expect(
      zones.getByText(
        t(
          "Synthetic demo zone for testing. Not a real protected-area boundary.",
        ),
      ),
    ).toBeVisible();
    await zones.getByText(t("Dismiss with a reason")).click();
    await zones.getByRole("button", { name: t("GPS error") }).click();
    await zones.getByRole("button", { name: t("Save dismissal") }).click();
    await expect
      .poll(() => zoneReview)
      .toEqual({ action: "dismiss", reason: t("GPS error") });
    await expect(zones.getByText(t("Dismissed with reason"))).toBeVisible();
    // Evidence wording only: no illegality or enforcement/agency claims.
    await expect(
      zones.getByText(/illegal|violation|kinyume cha sheria|KWS|KeFS/i),
    ).toHaveCount(0);

    await page.getByRole("button", { name: /TRP-2026-00001/ }).click();
    await expect(
      page.getByRole("heading", { name: "DHOW-001 · DEMO-REG" }),
    ).toBeVisible();
    await expect(page.getByText(t("Reported route"))).toBeVisible();
    const tripZones = page.getByRole("region", {
      name: t("Protected areas on this trip"),
    });
    await expect(
      tripZones.getByRole("table").getByText("-4.05992, 39.71006"),
    ).toBeVisible();
    await expect(tripZones.getByText(t("Synthetic")).first()).toBeVisible();
    await page
      .getByLabel(t("Link to a recorded landing"))
      .selectOption("landing-demo");
    await page
      .getByRole("button", { name: t("Link landing and close trip") })
      .click();
    await expect.poll(() => linkPayload).toEqual({ landingId: "landing-demo" });
    await evidence(page, `${locale}-bmu-trips-sos`);
  });
  test(`${locale}: BMU trip analytics show CPUE with its base and suppressed grounds (API fixture)`, async ({
    page,
    api,
  }) => {
    const cpueQueries: string[] = [];
    const groundsQueries: string[] = [];
    api.set("GET /api/v1/bmu/sites", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "site-demo",
              name: "Demo BMU station",
              capabilities: ["landing_checker"],
            },
          ],
        },
      });
    });
    api.set("GET /api/v1/coastal-brief", async (route) => {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/participants", async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/landings", async (route) => {
      await route.fulfill({
        json: { items: [], capabilities: ["landing_checker"] },
      });
    });
    mockEmptyTrips(api, "site-demo");
    const species = (kg: number, hours: number, trips: number) => ({
      speciesName: "Demo octopus",
      netKg: kg,
      kgPerHour: Math.round((kg / hours) * 1000) / 1000,
      tripsWithSpecies: trips,
    });
    const group = (trips: number, hours: number, kg: number) => ({
      trips,
      hours,
      simulatedTrips: trips,
      enoughTrips: trips >= 5,
      species: [species(kg, hours, trips)],
    });
    mockAnalytics(api, "site-demo", {
      cpue: {
        site: group(3, 12, 18),
        byMonth: [
          { month: "2026-09", ...group(1, 4, 6) },
          { month: "2026-10", ...group(2, 8, 12) },
        ],
        byVessel: [
          {
            vesselId: "vessel-demo",
            vessel: { label: "DHOW-001", registrationRef: "DEMO-REG" },
            ...group(3, 12, 18),
          },
        ],
        counts: {
          tripsInPeriod: 5,
          openTrips: 1,
          includedTrips: 3,
          excludedTrips: 1,
          excludedWithoutLanding: 1,
          excludedInvalidHours: 0,
          unverifiedLandingTrips: 0,
          simulatedTrips: 3,
        },
        speciesOptions: ["Demo octopus"],
        simulated: true,
      },
      grounds: {
        cells: [
          {
            id: "-406:3971",
            latIndex: -406,
            lonIndex: 3971,
            south: -4.06,
            west: 39.71,
            north: -4.05,
            east: 39.72,
            vessels: 3,
            positions: 12,
            hoursShare: 6.5,
            simulated: true,
          },
        ],
        suppressedCells: 4,
        totalCells: 5,
        positionsCounted: 20,
        simulatedPositions: 20,
        simulated: true,
      },
    });
    // Record the queries the screen sends; answers stay the fixture above.
    const cpueHandler = api.get(
      "GET /api/v1/bmu/sites/site-demo/analytics/cpue",
    )!;
    api.set("GET /api/v1/bmu/sites/site-demo/analytics/cpue", async (route) => {
      cpueQueries.push(new URL(route.request().url()).search);
      await cpueHandler(route);
    });
    const groundsHandler = api.get(
      "GET /api/v1/bmu/sites/site-demo/analytics/grounds",
    )!;
    api.set(
      "GET /api/v1/bmu/sites/site-demo/analytics/grounds",
      async (route) => {
        groundsQueries.push(new URL(route.request().url()).search);
        await groundsHandler(route);
      },
    );

    await page.goto("/bmu-fixture");
    await language(page, locale);
    await page.getByRole("tab", { name: new RegExp(t("Trips")) }).click();
    const analytics = page.getByRole("region", { name: t("Trip analytics") });
    await expect(analytics).toBeVisible();
    await expect(
      analytics.getByText(
        t(
          "CPUE changes from month to month need many trips before they mean anything. Weather, gear, crew and how many boats went out all change the figure.",
        ),
      ),
    ).toBeVisible();
    // Below 5 trips: the ratio is replaced, the base stays visible.
    await expect(analytics.getByRole("status").first()).toContainText(
      t("Not enough trips"),
    );
    await expect(
      analytics.getByText(
        t(
          "{count} finished trips have no linked landing (or no valid hours at sea) and are left out of CPUE.",
          { count: 1 },
        ),
      ),
    ).toBeVisible();
    const speciesTable = analytics.getByRole("table", {
      name: t("CPUE by species"),
    });
    await expect(speciesTable.getByRole("row").nth(1)).toContainText(
      "Demo octopus",
    );
    await expect(speciesTable.getByRole("row").nth(1)).toContainText(
      t("Not enough trips"),
    );
    await expect(
      analytics.getByRole("img", {
        name: t("{species}: kg per hour by month", {
          species: "Demo octopus",
        }),
      }),
    ).toBeVisible();
    await expect(analytics.getByText(t("Simulated")).first()).toBeVisible();
    await expect(
      analytics.getByText(
        t(
          "{count} cells with fewer than {min} vessels are hidden to protect fishers' grounds.",
          { count: 4, min: 3 },
        ),
      ),
    ).toBeVisible();
    await expect(
      analytics.getByRole("table", { name: t("Fishing grounds") }),
    ).toContainText("-4.06…-4.05");
    await expect(
      page.getByText(/stock (is|status)|healthy stock|overfish/i),
    ).toHaveCount(0);
    expect(groundsQueries[0]).toContain("minVessels=3");

    // The own-vessel view asks for every cell and warns before sharing.
    await analytics.getByLabel(t("Grounds view")).selectOption("home");
    await analytics.getByLabel(t("Species")).selectOption("Demo octopus");
    await analytics.getByRole("button", { name: t("Show analytics") }).click();
    await expect.poll(() => groundsQueries.length).toBe(2);
    expect(groundsQueries[1]).toContain("minVessels=1");
    expect(groundsQueries[1]).toContain("species=Demo+octopus");
    expect(cpueQueries[1]).toContain("species=Demo+octopus");

    // Map is opt-in; it either draws or falls back to the table.
    await analytics.getByRole("button", { name: t("Open map") }).click();
    await expect(
      analytics
        .getByLabel(t("Fishing grounds map"))
        .or(
          analytics.getByText(
            t("The map is unavailable. The cells are listed in the table."),
          ),
        ),
    ).toBeVisible();
    await evidence(page, `${locale}-bmu-trip-analytics`);
  });
  test(`${locale}: BMU checker finds a landing by number, filters and loads more (API fixture)`, async ({
    page,
    api,
  }) => {
    const landingFixture = (n: number) => ({
      id: `landing-${n}`,
      reference: `LDG-2026-${String(n).padStart(5, "0")}`,
      participant: {
        id: "participant-demo",
        displayName: `Synthetic Fisher ${n}`,
        externalReference: null,
        bmuMemberReference: null,
        kefsFisherReference: null,
        fishingLicenceReference: null,
        membershipState: "unverified",
        linkedToAccount: false,
      },
      occurredAt: "2026-11-06T07:00:00.000Z",
      recordedAt: "2026-11-06T07:30:00.000Z",
      reportedLate: false,
      vesselType: null,
      vesselLengthM: null,
      registrationRef: null,
      crewSize: null,
      gearType: null,
      gearCount: null,
      fishingGround: null,
      vesselOwnershipReference: null,
      durationHours: null,
      status: "verified",
      revision: 1,
      canVerify: false,
      canCorrect: false,
      canAnalyseSpecies: false,
      reviewEvents: [],
      batches: [
        {
          id: `batch-${n}`,
          speciesName: "Demo reef fish",
          grossKg: null,
          tareKg: null,
          netKg: 5,
          measurementSource: "manual",
          createdAt: "2026-11-06T07:30:00.000Z",
        },
      ],
    });
    const listQueries: string[] = [];
    mockEmptyTrips(api, "site-demo");
    api.set("GET /api/v1/bmu/sites", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "site-demo",
              name: "Demo BMU station",
              capabilities: ["landing_checker"],
            },
          ],
        },
      });
    });
    api.set("GET /api/v1/ops/sites/site-demo/participants", async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set("GET /api/v1/ops/sites/site-demo/landings", async (route) => {
      const params = new URL(route.request().url()).searchParams;
      const number = params.get("number");
      if (number !== null) {
        // The server resolves the site-scoped number; 7 exists here.
        const found = ["LDG-2026-00007", "ldg-2026-7", "7"].includes(number);
        await route.fulfill({
          json: { items: found ? [landingFixture(7)] : [], nextCursor: null },
        });
        return;
      }
      listQueries.push(params.toString());
      const page = params.get("cursor") ? [landingFixture(1)] : [];
      await route.fulfill({
        json: {
          items: params.get("cursor")
            ? page
            : [landingFixture(3), landingFixture(2)],
          hasMore: !params.get("cursor") && params.has("limit"),
          nextCursor:
            !params.get("cursor") && params.has("limit") ? "next-page" : null,
          capabilities: ["landing_checker"],
        },
      });
    });

    await page.goto("/bmu-fixture");
    await language(page, locale);
    await page.getByRole("tab", { name: t("Records and history") }).click();
    const lookup = page.getByRole("search");
    await lookup
      .getByLabel(t("Landing number, for example LDG-2026-00007 or 7"))
      .fill("not a number");
    await lookup.getByRole("button", { name: t("Find"), exact: true }).click();
    await expect(
      lookup.getByText(
        t("Enter a landing number such as LDG-2026-00007, or just 7."),
      ),
    ).toBeVisible();
    await lookup
      .getByLabel(t("Landing number, for example LDG-2026-00007 or 7"))
      .fill("ldg-2026-7");
    await lookup.getByRole("button", { name: t("Find"), exact: true }).click();
    await expect(lookup.getByText("Synthetic Fisher 7")).toBeVisible();
    await lookup
      .getByLabel(t("Landing number, for example LDG-2026-00007 or 7"))
      .fill("LDG-2026-00099");
    await lookup.getByRole("button", { name: t("Find"), exact: true }).click();
    await expect(
      lookup.getByText(
        t("No record {number} was found at this site.", {
          number: "LDG-2026-00099",
        }),
      ),
    ).toBeVisible();

    await page.getByLabel(t("Landing status")).selectOption("verified");
    await page.getByLabel(t("Species contains")).fill("reef");
    await page.getByRole("button", { name: t("Apply filters") }).click();
    await expect
      .poll(() => listQueries.at(-1))
      .toBe("status=verified&species=reef&limit=25");
    await page.getByRole("button", { name: t("Load more records") }).click();
    await expect(page.getByText("Synthetic Fisher 1")).toBeVisible();
    expect(listQueries.at(-1)).toContain("cursor=next-page");
    await expect(
      page.getByRole("button", { name: t("Load more records") }),
    ).toHaveCount(0);
    await evidence(page, `${locale}-bmu-lookup-filters`);
  });
  test(`${locale}: human-reviewed waste evidence can prepare and download a referral without sending it`, async ({
    page,
    api,
  }) => {
    let prepared = false;
    let referralPosts = 0;
    const survey = {
      id: "survey-demo",
      officialNumber: "ENV-2026-00004",
      fieldReference: "DEMO-WASTE-01",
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
      referral: null,
    };
    const referral = {
      id: "referral-demo",
      officialNumber: "REF-2026-00002",
      status: "prepared",
      recipientCategory: "local_authority",
      summary: "Reviewed synthetic waste evidence for local follow-up.",
      createdAt: "2026-11-06T08:00:00.000Z",
    };
    // The workspace shows the coastal outlook; an unavailable forecast keeps
    // the test independent of weather fixtures.
    api.set("GET /api/v1/coastal-brief", async (route) => {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    });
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
    api.set(
      "GET /api/v1/ops/sites/site-environment/bin-telemetry",
      async (route) => {
        await route.fulfill({ json: { items: [] } });
      },
    );
    api.set("GET /api/v1/ops/sites/site-environment/surveys", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              ...survey,
              referral: prepared ? referral : null,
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
          json: referral,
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
            "Content-Disposition":
              "attachment; filename=mvuvi-referral-REF-2026-00002.json",
          },
        });
      },
    );

    await page.goto("/environment-fixture");
    await language(page, locale);
    await page.getByRole("button", { name: t("Evidence records") }).click();
    await page
      .locator("summary")
      .filter({ hasText: t("Reviewed") })
      .click();
    await expect(page.getByText("ENV-2026-00004").first()).toBeVisible();
    await expect(page.getByText("DEMO-WASTE-01").first()).toBeVisible();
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
    await expect(page.getByText("REF-2026-00002").first()).toBeVisible();
    await expect(page.getByText(t("Prepared, not yet sent"))).toBeVisible();
    await expect.poll(() => referralPosts).toBe(1);
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByRole("link", {
        name: t("Download referral package {number}", {
          number: "REF-2026-00002",
        }),
      })
      .click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(
      "mvuvi-referral-REF-2026-00002.json",
    );
    expect(referralPosts).toBe(1);
  });
  test(`${locale}: drone tiles are counted by one person and checked blind by another (API fixture, ML off)`, async ({
    page,
    api,
  }) => {
    const site = "site-environment";
    const drone = `/api/v1/ops/sites/${site}/drone`;
    const countBodies: Array<Record<string, unknown>> = [];
    let counted = false;
    // SYNTHETIC flight, route and tile; the image is a generated 1 px PNG.
    const flight = {
      id: "flight-1",
      officialNumber: "FLT-2026-00001",
      routeId: "route-1",
      routeRevision: 1,
      route: { id: "route-1", name: "Synthetic shore route", revision: 1 },
      adHoc: false,
      cameraPresetId: "preset-dji-phantom-4-pro",
      flownAt: "2026-11-01T04:30:00.000Z",
      pilotName: "Synthetic pilot",
      permitReference: null,
      weatherNote: null,
      status: "ready_for_counting",
      imageCount: 1,
      createdAt: "2026-11-01T05:00:00.000Z",
    };
    const tile = {
      id: "tile-1",
      imageId: "image-1",
      row: 0,
      col: 1,
      x: 1368,
      y: 0,
      widthPx: 1368,
      heightPx: 1216,
      areaSqm: 200.5,
      countedByMe: false,
      image: {
        id: "image-1",
        widthPx: 5472,
        heightPx: 3648,
        gsdCmPerPx: 1.1,
        metadataSource: "exif_xmp",
        capturedAt: "2026-11-01T04:31:00.000Z",
      },
    };
    api.set("GET /api/v1/coastal-brief", async (route) => {
      await route.fulfill({ status: 503, json: { error: "unavailable" } });
    });
    api.set("GET /api/v1/ops/sites", async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: site,
              name: "Demo coastal site",
              capabilities: ["environment_operator", "environment_reviewer"],
            },
          ],
        },
      });
    });
    api.set(`GET /api/v1/ops/sites/${site}/bin-telemetry`, async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set(`GET /api/v1/ops/sites/${site}/surveys`, async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set(`GET ${drone}/camera-presets`, async (route) => {
      await route.fulfill({
        json: {
          items: [
            {
              id: "preset-dji-phantom-4-pro",
              label: "DJI Phantom 4 Pro / Pro V2.0 (FC6310)",
              sensorWidthMm: 13.2,
              sensorHeightMm: 8.8,
              focalLengthMm: 8.8,
              imageWidthPx: 5472,
              imageHeightPx: 3648,
              source: "manufacturer_spec",
              sourceNote: null,
            },
          ],
        },
      });
    });
    api.set(`GET ${drone}/routes`, async (route) => {
      await route.fulfill({ json: { items: [] } });
    });
    api.set(`GET ${drone}/flights`, async (route) => {
      await route.fulfill({ json: { items: [flight] } });
    });
    api.set(`GET ${drone}/flights/flight-1`, async (route) => {
      await route.fulfill({
        json: {
          flight,
          cameraPreset: {
            id: flight.cameraPresetId,
            label: "DJI Phantom 4 Pro",
          },
          images: [],
          tileStates: {
            uncounted: counted ? 0 : 1,
            needs_check: counted ? 1 : 0,
            disagree: 0,
            agreed: 0,
            agreed_unusable: 0,
          },
          referrals: [],
        },
      });
    });
    api.set(`GET ${drone}/flights/flight-1/tiles`, async (route) => {
      const state = new URL(route.request().url()).searchParams.get("state");
      const items =
        state === "uncounted" && !counted
          ? [{ ...tile, state: "uncounted" }]
          : state === "needs_check" && counted
            ? [{ ...tile, state: "needs_check" }]
            : [];
      await route.fulfill({
        json: { flightStatus: "counting", state, total: items.length, items },
      });
    });
    api.set(
      `GET ${drone}/flights/flight-1/images/image-1/file`,
      async (route) => {
        await route.fulfill({ body: syntheticPhoto, contentType: "image/png" });
      },
    );
    api.set(`POST ${drone}/tiles/tile-1/counts`, async (route) => {
      expect(route.request().headers()["idempotency-key"]).toBeTruthy();
      const body = route.request().postDataJSON() as Record<string, unknown>;
      countBodies.push(body);
      const round = countBodies.length === 1 ? 1 : 2;
      if (round === 1) counted = true;
      await route.fulfill({
        status: 201,
        json: {
          count: {
            id: `count-${round}`,
            round,
            createdAt: "2026-11-01T06:00:00Z",
          },
          tileState: round === 1 ? "needs_check" : "agreed",
          flightStatus: round === 1 ? "counting" : "counted",
          replay: false,
        },
      });
    });

    await page.goto("/environment-fixture");
    await language(page, locale);
    await page.getByRole("button", { name: t("Drone waste surveys") }).click();
    // The flight form shows the permit requirement; the permit is optional.
    await expect(
      page.getByText(
        t(
          "Flights in Kenya need KCAA authorisation under the 2020 drone regulations, and KWS permission over marine parks and reserves. Mvuvi stores the permit reference you type; it does not check or grant permits.",
        ),
      ),
    ).toBeVisible();
    await expect(
      page.getByLabel(t("Permit reference (optional)")),
    ).not.toHaveAttribute("required", "");
    await expect(page.getByText("FLT-2026-00001").first()).toBeVisible();

    // First count: one bottle and one foam piece on a fixed pixel tile.
    await page.getByRole("button", { name: t("Count tiles") }).click();
    const plate = page.getByRole("button", {
      name: t("Place a {category} here", { category: t("Plastic bottle") }),
    });
    await expect(plate).toBeVisible();
    await expect(
      page.getByText(t("Tile row {row}, column {col}", { row: 1, col: 2 })),
    ).toBeVisible();
    await plate.click({ position: { x: 20, y: 20 } });
    await page
      .getByRole("radio", { name: new RegExp(escapeRegExp(t("Foam"))) })
      .click();
    await page
      .getByRole("button", {
        name: t("Place a {category} here", { category: t("Foam") }),
      })
      .click({ position: { x: 40, y: 30 } });
    await page
      .getByRole("button", {
        name: t("Save count ({count} items)", { count: 2 }),
      })
      .click();
    await expect(
      page.getByText(
        t("First count saved. A different person must check this tile."),
      ),
    ).toBeVisible();
    expect(countBodies[0]).toMatchObject({
      categories: {
        plastic_bottle: 1,
        plastic_bag: 0,
        fishing_gear: 0,
        foam: 1,
        other: 0,
      },
    });
    const points = countBodies[0].points as Array<{
      x: number;
      y: number;
      category: string;
    }>;
    expect(points.map((point) => point.category)).toEqual([
      "plastic_bottle",
      "foam",
    ]);
    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(1368);
      expect(point.x).toBeLessThan(2736);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThan(1216);
    }
    await expect(
      page.getByText(
        t("No tiles are waiting for a first count on this flight."),
      ),
    ).toBeVisible();

    // Check queue (a second person): the first count is not shown.
    await page.getByRole("button", { name: t("Check queue") }).click();
    await expect(page.getByText(t("First count"), { exact: true })).toHaveCount(
      0,
    );
    await page
      .getByRole("button", {
        name: t("Place a {category} here", { category: t("Plastic bottle") }),
      })
      .click({ position: { x: 25, y: 25 } });
    await page
      .getByRole("radio", { name: new RegExp(escapeRegExp(t("Foam"))) })
      .click();
    await page
      .getByRole("button", {
        name: t("Place a {category} here", { category: t("Foam") }),
      })
      .click({ position: { x: 45, y: 35 } });
    await page
      .getByRole("button", {
        name: t("Save count ({count} items)", { count: 2 }),
      })
      .click();
    await expect(
      page.getByText(t("Check saved. The two counts agree.")),
    ).toBeVisible();
    expect(countBodies).toHaveLength(2);
    await evidence(page, `${locale}-drone-tile-check`);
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
    await expect(page.locator("#simulated-species-name")).toHaveCount(1);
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
        name: t("Better landing records. Clearer coastal evidence."),
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: t("Sign in to my Mvuvi workspace"),
        exact: true,
      }),
    ).toBeVisible();

    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(
        page.getByRole("heading", {
          name: t("Better landing records. Clearer coastal evidence."),
        }),
      ).toBeVisible();
      await evidence(page, `${locale}-public-entry-${width}`);
    }
  });

  test(`${locale}: assisted accounts: register redirects to sign-in, unverified sign-in is rejected, recovery is requested (API fixtures)`, async ({
    page,
    api,
  }) => {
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
    await expect(page).toHaveURL(/\/sign-in$/);
    await language(page, locale);
    await expect(
      page.getByRole("heading", { level: 1, name: t("Welcome back") }),
    ).toBeVisible();
    await page.locator("#sign-in-email").fill("reporter@example.test");
    await page.locator("#sign-in-password").fill("synthetic-browser-password");
    await page.getByRole("button", { name: t("Sign in"), exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(
      t(
        "Verify your email before signing in. Check your inbox for the verification link.",
      ),
    );
    // The password must never appear in the address bar.
    expect(page.url()).not.toContain("synthetic-browser-password");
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

  test(`${locale}: public demo is local, interactive, and responsive`, async ({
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
      .getByRole("link", { name: t("Interactive demo"), exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: t("Mvuvi-operated coastal service"),
      }),
    ).toBeVisible();
    await expect(
      page.getByText(t("Assisted landing and separate checking")),
    ).toBeVisible();

    await page.getByRole("tab", { name: t("Fisher account snapshot") }).click();
    await expect(page.getByText(t("Example landing")).first()).toBeVisible();
    await page.getByRole("tab", { name: t("Coastal outlook") }).click();
    await expect(
      page.getByText(t("Weather and sea conditions")).first(),
    ).toBeVisible();
    await page.getByRole("tab", { name: t("Environmental evidence") }).click();
    await expect(
      page.getByText(t("Environmental workflow preview")).first(),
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
      await evidence(page, `${locale}-demo-${width}`);
    }
    expect(prohibitedRequests).toEqual([]);
  });
}
