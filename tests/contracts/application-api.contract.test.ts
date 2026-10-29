import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv from "ajv";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const manifest = JSON.parse(
  readFileSync(resolve(root, "harness.json"), "utf8"),
);
const manifestSchema = JSON.parse(
  readFileSync(resolve(root, "schemas/harness.schema.json"), "utf8"),
);
const taskLedger = JSON.parse(
  readFileSync(resolve(root, ".harness/tasks.json"), "utf8"),
);
const taskSchema = JSON.parse(
  readFileSync(resolve(root, ".harness/tasks.schema.json"), "utf8"),
);
const apiContract = readFileSync(
  resolve(root, "docs/contracts/application-api.md"),
  "utf8",
);
const packageManifest = JSON.parse(
  readFileSync(resolve(root, "package.json"), "utf8"),
);

describe("application auth contract and harness manifest", () => {
  it("validates the harness and task ledgers against their schemas", () => {
    const ajv = new Ajv({ allErrors: true });
    const validateHarness = ajv.compile(manifestSchema);
    const validateTasks = ajv.compile(taskSchema);

    expect(
      validateHarness(manifest),
      JSON.stringify(validateHarness.errors),
    ).toBe(true);
    expect(
      validateTasks(taskLedger),
      JSON.stringify(validateTasks.errors),
    ).toBe(true);
  });

  it("maps each required check to an executable npm project script", () => {
    const requiredChecks = [
      "format",
      "lint",
      "static",
      "unit",
      "contract",
      "fuzz-smoke",
      "fuzz-full",
    ];

    expect(manifest.validation.requiredChecks).toEqual(requiredChecks);
    for (const check of requiredChecks) {
      expect(manifest.validation.commands[check]).toEqual([
        "npm",
        "run",
        check,
      ]);
      expect(packageManifest.scripts[check]).toEqual(expect.any(String));
      expect(packageManifest.scripts[check].length).toBeGreaterThan(0);
    }
  });

  it("publishes the auth endpoints consumed by the reporter UI", () => {
    for (const endpoint of [
      "POST /api/auth/sign-up/email",
      "GET /api/auth/verify-email",
      "POST /api/auth/sign-in/email",
      "POST /api/auth/sign-out",
      "POST /api/auth/request-password-reset",
      "POST /api/auth/reset-password",
      "GET /api/auth/get-session",
    ]) {
      expect(apiContract).toContain(endpoint);
    }

    expect(apiContract).toContain("grants reporter role only");
    expect(apiContract).toContain("HttpOnly");
  });

  it("publishes the coordinated classification and owner-retry contract", () => {
    for (const field of [
      "classification.status",
      "classification.attempts",
      "classification.suggestion",
      "lastError.code",
      "classification.retryAvailable",
      "POST /api/v1/reports/{reportId}/classification/retry",
      "202 Accepted",
      "POST /api/v1/observations",
      "GET /api/v1/observations/{observationId}/photo",
      "POST /api/v1/catches",
      "GET /api/v1/reviewer/reports",
      "POST /api/v1/reviewer/reports/{reportId}/reviews",
      "review.status",
      "not_reviewed",
      "verified",
      "rejected",
      "reviewer:provision",
      "GET /api/v1/reviewer/reports/{reportId}/events",
      "POST /api/v1/reviewer/reports/{reportId}/events",
      "410 REVIEW_ENDPOINT_RETIRED",
      "GET /api/v1/reports/{reportId}/review",
      "GET /api/v1/reviewer/issues/grid?fromMonth=YYYY-MM&toMonth=YYYY-MM",
      "GET /api/v1/reviewer/issues/grid",
      "fromMonth=YYYY-MM&toMonth=YYYY-MM",
      "Africa/Nairobi",
      "1 km Web Mercator cells",
      "five distinct reporters",
      "Catch/sales records and AI predictions are excluded.",
      "waste_verified",
      "observation_species_sighting",
      "never includes report IDs, reporter IDs, descriptions, photos, or precise reporter coordinates",
    ]) {
      expect(apiContract).toContain(field);
    }
    expect(apiContract).toContain("raw provider errors");
    expect(apiContract).toContain(
      "Mock taxonomy, model identifiers, and score semantics are fixture-only",
    );
  });
});
