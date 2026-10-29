import { test, expect, type Page } from "@playwright/test";
import type {
  ReviewerReport,
  ReviewSummary,
  ReviewCommand,
  ReviewEvent,
} from "../../src/server/application/reviews/types";
const id = "11111111-1111-4111-8111-111111111111";
const stamp = "2026-10-20T08:30:00.000Z";
const empty = (): ReviewSummary => ({
  revision: 0,
  state: "not_reviewed",
  humanClassification: null,
  decision: null,
  classificationChangedAfterDecision: false,
});
function report(review = empty()): ReviewerReport {
  return {
    id,
    observedAt: stamp,
    submittedAt: stamp,
    description: "Waste beside the landing site",
    location: {
      latitude: -6.81,
      longitude: 39.28,
      confirmed: true,
      source: "manual_entry",
      accuracyMeters: null,
    },
    photo: { href: `/api/v1/reviewer/reports/${id}/photo` },
    correctionOf: null,
    submission: { status: "submitted" },
    classification: {
      status: "failed",
      attempts: 1,
      suggestion: null,
      lastError: {
        code: "CLASSIFICATION_TIMEOUT",
        message: "The classification request timed out.",
        retryable: true,
      },
      retryAvailable: true,
    },
    review,
  };
}
async function fixtures(
  page: Page,
  options: {
    conflict?: boolean;
    status?: number;
    emptyQueue?: boolean;
    ownUnavailable?: boolean;
  } = {},
) {
  let current = report();
  const events: ReviewEvent[] = [];
  const commands: ReviewCommand[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (options.status)
      return route.fulfill({
        status: options.status,
        json: { error: { code: "SYNTHETIC_ERROR", message: "not displayed" } },
      });
    if (path.endsWith("/photo"))
      return route.fulfill({
        contentType: "image/png",
        body: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5ioAAAAASUVORK5CYII=",
          "base64",
        ),
      });
    if (path.endsWith("/review"))
      return route.fulfill(
        options.ownUnavailable
          ? {
              status: 503,
              json: { error: { code: "REVIEW_SERVICE_UNAVAILABLE" } },
            }
          : { json: current.review },
      );
    if (path.endsWith("/events") && route.request().method() === "POST") {
      const command: ReviewCommand = route.request().postDataJSON();
      commands.push(command);
      expect(route.request().headers()["idempotency-key"]).toMatch(
        /^[a-f\d-]{36}$/i,
      );
      if (options.conflict)
        return route.fulfill({
          status: 409,
          json: { error: { code: "REVIEW_REVISION_CONFLICT" } },
        });
      const event: ReviewEvent = {
        id: `synthetic-event-${commands.length}`,
        reportId: id,
        revision: current.review.revision + 1,
        schemaVersion: 1,
        actor: { userId: "synthetic-reviewer" },
        recordedAt: stamp,
        humanClassification: command.humanClassification
          ? { text: command.humanClassification, source: "human" }
          : null,
        decision: command.decision
          ? {
              ...command.decision,
              supersedesDecisionEventId:
                current.review.decision?.eventId ?? null,
              assessedClassification: null,
            }
          : null,
      };
      const attribution = {
        eventId: event.id,
        actor: event.actor,
        revision: event.revision,
        recordedAt: stamp,
      };
      const classification = event.humanClassification
        ? { ...event.humanClassification, ...attribution }
        : current.review.humanClassification;
      if (event.decision)
        event.decision.assessedClassification = classification
          ? {
              eventId: classification.eventId,
              revision: classification.revision,
            }
          : null;
      const decision = event.decision
        ? { ...event.decision, ...attribution }
        : current.review.decision;
      current = report({
        revision: event.revision,
        state: decision?.outcome ?? "not_reviewed",
        humanClassification: classification,
        decision,
        classificationChangedAfterDecision: !!(
          decision &&
          classification &&
          classification.revision > decision.revision
        ),
      });
      events.push(event);
      return route.fulfill({ status: 201, json: { event } });
    }
    if (path.endsWith("/events"))
      return route.fulfill({ json: { items: events, nextCursor: null } });
    if (path.endsWith("/attempts"))
      return route.fulfill({
        json: {
          items: [
            {
              attemptNumber: 1,
              startedAt: stamp,
              finishedAt: stamp,
              outcome: null,
              error: current.classification.lastError,
              durationMs: 300,
              contractVersion: "fixture-v1",
              model: null,
              suggestion: null,
            },
          ],
          nextCursor: null,
        },
      });
    if (path === "/api/v1/reviewer/reports")
      return route.fulfill({
        json: {
          items: options.emptyQueue ? [] : [current],
          nextCursor:
            !url.searchParams.has("cursor") && !options.emptyQueue
              ? "synthetic-cursor"
              : null,
        },
      });
    return route.fulfill({ json: current });
  });
  return commands;
}
const detailUrl = "/__review_fixture__?view=detail";
test("synthetic queue rows, filter, explicit cursor and empty state", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/__review_fixture__");
  await expect(
    page.getByRole("link", { name: new RegExp(id) }),
  ).toHaveAttribute("href", `/review/${id}`);
  await expect(
    page.getByRole("combobox", { name: "Review state" }),
  ).toHaveCount(1);
  await page
    .getByRole("combobox", { name: "Review state" })
    .selectOption("all");
  await page.getByRole("button", { name: "Next reports" }).click();
  await expect(page.getByRole("button", { name: "Next reports" })).toHaveCount(
    0,
  );
  await page.unroute("**/api/v1/**");
  await fixtures(page, { emptyQueue: true });
  await page.reload();
  await expect(page.getByText("No reports in this queue.")).toBeVisible();
});
test("synthetic failed-ML classification, explicit confirmation, human independence and later classification warning", async ({
  page,
}) => {
  const commands = await fixtures(page);
  await page.goto(detailUrl);
  await expect(
    page.getByRole("img", {
      name: "Photo attached to this private waste report",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Human classification", exact: true }),
  ).toHaveCount(1);
  await expect(
    page.getByRole("textbox", { name: "Reason", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Classification: Failed", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Attempt 1", { exact: false })).toBeHidden();
  await page.getByText("Attempt history", { exact: true }).click();
  await expect(page.getByText("Attempt 1", { exact: false })).toBeVisible();
  await page.getByText("Attempt history", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Human classification" })
    .fill("Mixed waste");
  await page.getByRole("button", { name: "Preview review" }).click();
  expect(commands).toHaveLength(0);
  await page.getByRole("button", { name: "Confirm review" }).click();
  await expect(page.getByText("Review saved.", { exact: true })).toBeVisible();
  expect(commands[0]).toEqual({
    expectedRevision: 0,
    humanClassification: "Mixed waste",
  });
  await expect(
    page.getByRole("region", { name: "Human review", exact: true }),
  ).toContainText("Not human-reviewed · Revision: 1");
  await page.getByRole("combobox", { name: "Action" }).selectOption("verified");
  await expect(page.getByRole("textbox", { name: "Reason" })).toBeVisible();
  await page.getByRole("button", { name: "Preview review" }).click();
  await expect(
    page.getByText("Check the classification and reason limits."),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Reason" })
    .fill("Evidence inspected");
  await page.getByRole("button", { name: "Preview review" }).click();
  await page.getByRole("button", { name: "Confirm review" }).click();
  await expect(page.getByText("Review saved.", { exact: true })).toBeVisible();
  expect(commands[1]).toEqual({
    expectedRevision: 1,
    decision: { outcome: "verified", reason: "Evidence inspected" },
  });
  await page
    .getByRole("combobox", { name: "Action" })
    .selectOption("classification");
  await page
    .getByRole("textbox", { name: "Human classification" })
    .fill("New human label");
  await page.getByRole("button", { name: "Preview review" }).click();
  await page.getByRole("button", { name: "Confirm review" }).click();
  await expect(
    page.getByText(
      "Classification changed after this decision. The newer classification has not been assessed by that decision.",
    ),
  ).toBeVisible();
  expect(commands[2]).toEqual({
    expectedRevision: 2,
    humanClassification: "New human label",
  });
  await expect(
    page.getByText("Human verified", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Classification: Failed", { exact: true }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Action" }).selectOption("verified");
  await page
    .getByRole("textbox", { name: "Reason" })
    .fill("Inspected new label");
  await page.getByRole("button", { name: "Preview review" }).click();
  await page.getByRole("button", { name: "Confirm review" }).click();
  await expect(page.getByText("Review saved.", { exact: true })).toBeVisible();
  expect(commands[3]).toEqual({
    expectedRevision: 3,
    decision: { outcome: "verified", reason: "Inspected new label" },
  });
  await expect(
    page.getByText(
      "Classification changed after this decision. The newer classification has not been assessed by that decision.",
    ),
  ).toHaveCount(0);
});
test("synthetic stale revision retains text, prevents overwrite, requires deliberate discard", async ({
  page,
}) => {
  const commands = await fixtures(page, { conflict: true });
  await page.goto(detailUrl);
  await page.getByRole("combobox", { name: "Action" }).selectOption("rejected");
  await page
    .getByRole("textbox", { name: "Human classification" })
    .fill("Retain this label");
  await page
    .getByRole("textbox", { name: "Reason" })
    .fill("Retain this reason");
  await page.getByRole("button", { name: "Preview review" }).click();
  await page.getByRole("button", { name: "Confirm review" }).click();
  await expect(
    page.getByText(
      "This report changed. Your unsent text is preserved. Reload before making another decision.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Human classification" }),
  ).toHaveValue("Retain this label");
  await expect(page.getByRole("textbox", { name: "Reason" })).toHaveValue(
    "Retain this reason",
  );
  await expect(
    page.getByRole("button", { name: "Confirm review" }),
  ).toBeDisabled();
  expect(commands).toHaveLength(1);
  await page
    .getByRole("button", { name: "Reload and discard unsent text" })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Human classification" }),
  ).toHaveValue("");
});
test("synthetic reporter review outage leaves core evidence and classification intact", async ({
  page,
}) => {
  await fixtures(page, { ownUnavailable: true });
  await page.goto("/__review_fixture__?view=reporter");
  await expect(
    page.getByRole("heading", { name: "Waste observation" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", {
      name: "Photo attached to this private waste report",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Human review is unavailable. Try again."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm review" }),
  ).toHaveCount(0);
});
for (const status of [401, 403, 503])
  test(`synthetic queue ${status} state`, async ({ page }) => {
    await fixtures(page, { status });
    await page.goto("/__review_fixture__");
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(id) })).toHaveCount(
      0,
    );
  });
test("synthetic responsive en/sw presentation and keyboard screenshots", async ({
  page,
}, testInfo) => {
  await fixtures(page);
  await page.goto(detailUrl);
  await expect(
    page.getByRole("textbox", { name: "Human classification" }),
  ).toBeVisible();
  const reviewerNav = page.getByRole("navigation", { name: "Mvuvi reviewer" });
  await expect(
    reviewerNav.getByRole("link", { name: "Review queue" }),
  ).toHaveAttribute("href", "/review");
  await expect(page.getByRole("link", { name: "Review queue" })).toHaveCount(1);
  await expect(page.locator("aside")).toHaveCount(0);
  await reviewerNav.getByRole("link", { name: "Review queue" }).focus();
  await expect(
    reviewerNav.getByRole("link", { name: "Review queue" }),
  ).toHaveCSS("outline-style", "solid");
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(
      reviewerNav.getByRole("link", { name: "Review queue" }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    const evidence = await page
      .getByRole("region", { name: "Immutable evidence" })
      .boundingBox();
    const ai = await page
      .getByRole("region", { name: "AI attempts" })
      .boundingBox();
    const human = await page
      .getByRole("region", { name: "Human review", exact: true })
      .boundingBox();
    const form = await page
      .getByRole("region", { name: "Record human review" })
      .boundingBox();
    const history = await page
      .getByRole("region", { name: "Review history" })
      .boundingBox();
    expect(evidence && ai && human && form && history).toBeTruthy();
    if (evidence && ai && human && form && history) {
      expect(evidence.y + evidence.height).toBeLessThanOrEqual(ai.y);
      expect(ai.y + ai.height).toBeLessThanOrEqual(human.y);
      if (width < 1440)
        expect(human.y + human.height).toBeLessThanOrEqual(form.y);
      else expect(human.x + human.width).toBeLessThanOrEqual(form.x);
      expect(form.y + form.height).toBeLessThanOrEqual(history.y);
    }
    await page.screenshot({
      path: testInfo.outputPath(`detail-en-${width}.png`),
      fullPage: true,
    });
  }
  await page.getByRole("textbox", { name: "Human classification" }).focus();
  await expect(
    page.getByRole("textbox", { name: "Human classification" }),
  ).toBeFocused();
  await expect(
    page.getByRole("textbox", { name: "Human classification" }),
  ).toHaveCSS("outline-style", "solid");
  await page.keyboard.type("Keyboard review");
  await expect(
    page.getByRole("textbox", { name: "Human classification" }),
  ).toHaveValue("Keyboard review");
  await page
    .getByRole("combobox", { name: "Select language" })
    .selectOption("sw");
  await expect(
    page.getByRole("heading", { name: "Rekodi uhakiki wa binadamu" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Mhakiki wa Mvuvi" })
      .getByRole("link", { name: "Foleni ya uhakiki" }),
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
    await page.screenshot({
      path: testInfo.outputPath(`detail-sw-${width}.png`),
      fullPage: true,
    });
  }
  await page.goto("/__review_fixture__");
  await expect(page.getByRole("link", { name: new RegExp(id) })).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Mhakiki wa Mvuvi" })
      .getByRole("link", { name: "Foleni ya uhakiki" }),
  ).toHaveAttribute("href", "/review");
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`queue-sw-${width}.png`),
      fullPage: true,
    });
  }
  await page.getByRole("combobox", { name: "Chagua lugha" }).selectOption("en");
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`queue-en-${width}.png`),
      fullPage: true,
    });
  }
});
test("real /review and detail unauthenticated pages redirect without a fixture auth bypass", async ({
  page,
}) => {
  await page.goto("/review");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto(`/review/${id}`);
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/review/hotspots");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/reviewer/hotspots");
  await expect(page).toHaveURL(/\/sign-in$/);
});

const gridResponse = {
  fromMonth: "2026-09",
  toMonth: "2026-10",
  timeZone: "Africa/Nairobi",
  gridSizeMeters: 1_000,
  minimumDistinctReporters: 5,
  cells: [
    {
      cellId: "4419:-452",
      month: "2026-09",
      layer: "observation_pollution",
      reportCount: 9,
      distinctReporterCount: 7,
      bounds: { west: 39.6, south: -4.11, east: 39.61, north: -4.1 },
    },
    {
      cellId: "4419:-451",
      month: "2026-10",
      layer: "waste_verified",
      reportCount: 8,
      distinctReporterCount: 5,
      bounds: { west: 39.6, south: -4.1, east: 39.61, north: -4.09 },
    },
    {
      cellId: "4420:-451",
      month: "2026-10",
      layer: "waste_pending",
      reportCount: 6,
      distinctReporterCount: 5,
      bounds: { west: 39.61, south: -4.1, east: 39.62, north: -4.09 },
    },
  ],
};

test("synthetic reviewer issue map stays aggregate-only and fails over without tiles", async ({
  page,
}, testInfo) => {
  await page.route("**/api/v1/reviewer/issues/grid**", (route) =>
    route.fulfill({ json: gridResponse }),
  );
  const providerRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("tiles.stadiamaps.com"))
      providerRequests.push(request.url());
  });
  await page.goto("/__review_fixture__?view=grid");
  await expect(
    page.getByRole("heading", { name: "Reviewer issue map" }),
  ).toBeVisible();
  const reviewerNav = page.getByRole("navigation", { name: "Mvuvi reviewer" });
  await expect(
    reviewerNav.getByRole("link", { name: "Review queue" }),
  ).toHaveAttribute("href", "/review");
  await expect(
    reviewerNav.getByRole("link", { name: "Issue map" }),
  ).toHaveAttribute("href", "/review/hotspots");
  await page.getByRole("button", { name: "Load issues" }).click();
  await expect(
    page.getByRole("heading", { name: "Eligible aggregated cells" }),
  ).toBeVisible();
  await expect(
    page.getByText("8 reports", { exact: false }).first(),
  ).toBeVisible();
  expect(providerRequests).toEqual([]);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`issue-map-en-${width}.png`),
      fullPage: true,
    });
  }
  await page
    .getByRole("combobox", { name: "Select language" })
    .selectOption("sw");
  await expect(
    page.getByRole("heading", { name: "Ramani ya masuala kwa wakaguzi" }),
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
    await page.screenshot({
      path: testInfo.outputPath(`issue-map-sw-${width}.png`),
      fullPage: true,
    });
  }
  await page.getByRole("combobox", { name: "Chagua lugha" }).selectOption("en");
  await page.route("https://tiles.stadiamaps.com/**", (route) => route.abort());
  await page.getByRole("button", { name: "Open map" }).click();
  await expect(
    page.getByText(
      "Map tiles are unavailable. Use the aggregated cell list below.",
    ),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page.getByRole("heading", { name: "Eligible aggregated cells" }),
  ).toBeVisible();
  expect(providerRequests.length).toBeGreaterThan(0);
});
