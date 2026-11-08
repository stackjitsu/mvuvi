import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifest from "../../src/app/(reporter)/manifest";
import { GET as getManifest } from "../../src/app/(reporter)/manifest.webmanifest/route";

describe("reporter PWA manifest and icons", () => {
  it("declares an installable standalone app with root scope", () => {
    const result = manifest();

    expect(result.display).toBe("standalone");
    expect(result.scope).toBe("/");
    expect(result.start_url).toBe("/");
    expect(result.icons?.map(({ sizes, purpose }) => [sizes, purpose])).toEqual(
      [
        ["192x192", "any"],
        ["512x512", "any"],
        ["512x512", "maskable"],
      ],
    );
  });

  it("serves the manifest from the App Router URL referenced by metadata", async () => {
    const response = getManifest();

    expect(response.headers.get("content-type")).toContain(
      "application/manifest+json",
    );
    expect(await response.json()).toMatchObject({
      display: "standalone",
      start_url: "/",
      scope: "/",
    });
  });

  it.each([
    ["mvuvi-192.png", 192],
    ["mvuvi-512.png", 512],
    ["mvuvi-apple-touch.png", 180],
  ])("ships a valid %s PNG icon", (name, expectedSize) => {
    const bytes = readFileSync(
      new URL(`../../public/icons/${name}`, import.meta.url),
    );

    expect(bytes.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(bytes.readUInt32BE(16)).toBe(expectedSize);
    expect(bytes.readUInt32BE(20)).toBe(expectedSize);
  });
});
