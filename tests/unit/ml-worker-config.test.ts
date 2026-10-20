import { describe, expect, it } from "vitest";
import { readMlWorkerConfig } from "../../src/server/ml-adapter/config";

describe("readMlWorkerConfig", () => {
  it("defaults the claim lease to 120 seconds", () => {
    expect(readMlWorkerConfig({ NODE_ENV: "test" })).toMatchObject({
      claimLeaseMs: 120_000,
    });
  });

  it("accepts the claim lease bounds", () => {
    expect(
      readMlWorkerConfig({ NODE_ENV: "test", ML_CLAIM_LEASE_MS: "5000" }),
    ).toMatchObject({ claimLeaseMs: 5_000 });
    expect(
      readMlWorkerConfig({ NODE_ENV: "test", ML_CLAIM_LEASE_MS: "1800000" }),
    ).toMatchObject({ claimLeaseMs: 1_800_000 });
  });

  it("rejects an out-of-range or non-integer claim lease", () => {
    expect(() =>
      readMlWorkerConfig({
        NODE_ENV: "test",
        ML_CLAIM_LEASE_MS: "4999",
      }),
    ).toThrowError(/ML_CLAIM_LEASE_MS must be an integer/);
    expect(() =>
      readMlWorkerConfig({
        NODE_ENV: "test",
        ML_CLAIM_LEASE_MS: "1800001",
      }),
    ).toThrowError(/ML_CLAIM_LEASE_MS must be an integer/);
    expect(() =>
      readMlWorkerConfig({
        NODE_ENV: "test",
        ML_CLAIM_LEASE_MS: "120.5",
      }),
    ).toThrowError(/ML_CLAIM_LEASE_MS must be an integer/);
  });
});
