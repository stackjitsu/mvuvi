import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Verify map coordinates without fetching remote tiles during automated checks.
  await page.route("https://**/*", (route) => route.abort());
  await page.goto(new URL("../receiver.html", import.meta.url).href);
  await page.locator("#sample").click();
  assert.match(await page.locator("#identity").textContent(), /DHOW-001/);
  assert.match(
    await page.locator("#map").getAttribute("src"),
    /openstreetmap\.org.*marker=/,
  );
  assert.equal(await page.locator("#map").isVisible(), true);
  await page.locator("#speed").selectOption("15");
  await page.locator("#play").click();
  await page.waitForFunction(() =>
    document.querySelector("#card").classList.contains("sos"),
  );
  await page.locator("#play").click();
  assert.match(await page.locator("#freshness").textContent(), /stale/);
  const sample = await page.locator("#example").textContent();
  const packets = JSON.parse(sample);
  const sos = packets.find(
    (p) => p.event.kind === "sos" && p.event.lastPosition,
  );
  const cancelled = packets.find((p) => p.event.kind === "sos_cancelled");
  await page.evaluate(
    ({ sos, cancelled }) => {
      receive(sos);
      render();
      receive(cancelled);
      render();
    },
    { sos, cancelled },
  );
  assert.match(
    await page.locator("#state").textContent(),
    /cancellation received/,
  );
  assert.equal(await page.locator("#card").getAttribute("class"), "panel");
  const nofix = packets.find(
    (p) => p.event.kind === "sos" && p.event.lastPosition === null,
  );
  await page.evaluate((packet) => {
    receive(packet);
    render();
  }, nofix);
  assert.equal(await page.locator("#map").isVisible(), false);
  assert.match(await page.locator("#position").textContent(), /unavailable/);
  await page.locator("summary").click();
  const bad = structuredClone(sos);
  bad.event.lastPosition.latitude = 100;
  await page.locator("#log").fill(JSON.stringify(bad));
  await page.locator("#load").click();
  assert.match(await page.locator("#error").textContent(), /Invalid position/);
  const duplicate = structuredClone(sos);
  duplicate.event.label = "Changed payload";
  await page
    .locator("#log")
    .fill([sos, duplicate].map(JSON.stringify).join("\n"));
  await page.locator("#load").click();
  assert.match(await page.locator("#error").textContent(), /reused/);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: receiver replay, automatic SOS map updates, stale/null positions, cancellation, input rejection and mobile/desktop layout",
  );
} finally {
  await browser.close();
}
