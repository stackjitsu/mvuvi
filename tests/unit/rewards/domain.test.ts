import { describe, expect, it } from "vitest";
import {
  eligibleBadges,
  RewardsSimulation,
  type AwardInput,
  type CatalogueVariant,
} from "../../../src/server/application/rewards/domain";

const award: AwardInput = {
  reportId: "report",
  decisionId: "decision",
  verification: "verified",
  source: "human",
  policyVersion: "synthetic-v1",
  points: 7,
  credits: 10,
};
const variant: CatalogueVariant = {
  id: "shirt-M",
  kind: "t-shirt",
  credits: 6,
  stock: 1,
  enabled: true,
  mode: "demo",
};
function funded() {
  const wallet = new RewardsSimulation([variant]);
  wallet.award(award);
  return wallet;
}

describe("isolated rewards simulation (not persistence)", () => {
  it("keeps lifetime points and badges independent of redemption and refund", () => {
    const wallet = funded();
    wallet.redeem("one", variant.id);
    expect(wallet.snapshot()).toMatchObject({
      lifetimePoints: 7,
      spendableCredits: 4,
    });
    expect(
      eligibleBadges(wallet.snapshot().lifetimePoints, [
        { id: "synthetic", minimumPoints: 7 },
      ]),
    ).toEqual(["synthetic"]);
    wallet.refundFailed("one");
    wallet.refundFailed("one");
    wallet.redeem("one", variant.id);
    expect(wallet.snapshot()).toMatchObject({
      lifetimePoints: 7,
      spendableCredits: 10,
      variants: [{ stock: 1 }],
      redemptions: [{ status: "refunded" }],
    });
  });
  it("deduplicates awards, rejects changed retries and never resurrects reversals", () => {
    const wallet = funded();
    wallet.award(award);
    expect(wallet.snapshot().spendableCredits).toBe(10);
    expect(() => wallet.award({ ...award, decisionId: "new" })).toThrow(
      "AWARD_CONFLICT",
    );
    expect(() =>
      wallet.award({ ...award, policyVersion: "synthetic-v2" }),
    ).toThrow("AWARD_CONFLICT");
    expect(() => wallet.award({ ...award, credits: 11 })).toThrow(
      "AWARD_CONFLICT",
    );
    wallet.reverseAward(award.reportId);
    wallet.reverseAward(award.reportId);
    wallet.award(award);
    expect(wallet.snapshot()).toMatchObject({
      lifetimePoints: 0,
      spendableCredits: 0,
    });
    expect(
      eligibleBadges(wallet.snapshot().lifetimePoints, [
        { id: "synthetic", minimumPoints: 7 },
      ]),
    ).toEqual([]);
  });
  it.each(["rejected", "not_reviewed"] as const)(
    "rejects %s",
    (verification) => {
      expect(() => funded().award({ ...award, verification })).toThrow(
        "UNVERIFIED_REPORT",
      );
    },
  );
  it("rejects AI even when labelled verified", () => {
    expect(() => funded().award({ ...award, source: "ai" })).toThrow(
      "UNVERIFIED_REPORT",
    );
  });
  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid numeric input %s atomically",
    (value) => {
      const wallet = funded();
      const before = wallet.snapshot();
      for (const field of ["points", "credits"] as const)
        expect(() =>
          wallet.award({ ...award, reportId: "new", [field]: value }),
        ).toThrow("INVALID_AMOUNT");
      expect(
        () => new RewardsSimulation([{ ...variant, credits: value }]),
      ).toThrow("INVALID_AMOUNT");
      expect(
        () => new RewardsSimulation([{ ...variant, stock: value }]),
      ).toThrow("INVALID_AMOUNT");
      expect(wallet.snapshot()).toEqual(before);
    },
  );
  it("rejects overflow without a partial award", () => {
    const wallet = funded();
    const before = wallet.snapshot();
    expect(() =>
      wallet.award({
        ...award,
        reportId: "new",
        credits: Number.MAX_SAFE_INTEGER,
      }),
    ).toThrow("INVALID_AMOUNT");
    expect(() =>
      wallet.award({
        ...award,
        reportId: "new",
        points: Number.MAX_SAFE_INTEGER,
      }),
    ).toThrow("INVALID_AMOUNT");
    expect(wallet.snapshot()).toEqual(before);
  });
  it("allows zero in either award dimension without converting points into credits", () => {
    const wallet = new RewardsSimulation([variant]);
    wallet.award({ ...award, reportId: "points-only", points: 8, credits: 0 });
    expect(() => wallet.redeem("one", variant.id)).toThrow(
      "INSUFFICIENT_CREDITS",
    );
    wallet.award({ ...award, reportId: "credits-only", points: 0, credits: 6 });
    wallet.redeem("one", variant.id);
    expect(wallet.snapshot()).toMatchObject({
      lifetimePoints: 8,
      spendableCredits: 0,
    });
  });
  it("rejects unavailable variants and never spends for an unsuccessful request", () => {
    for (const item of [
      { ...variant, enabled: false },
      { ...variant, stock: 0 },
      { ...variant, mode: "real" as const },
    ]) {
      const wallet = new RewardsSimulation([item]);
      wallet.award(award);
      const before = wallet.snapshot();
      expect(() => wallet.redeem("one", item.id)).toThrow();
      expect(wallet.snapshot()).toEqual(before);
    }
    const wallet = funded();
    expect(() => wallet.redeem("one", "shirt-XL")).toThrow(
      "VARIANT_UNAVAILABLE",
    );
    const empty = new RewardsSimulation([variant]);
    expect(() => empty.redeem("one", variant.id)).toThrow(
      "INSUFFICIENT_CREDITS",
    );
  });
  it("reserves stock once, fences conflicting requests and disallows fulfilled refunds", () => {
    const wallet = funded();
    wallet.redeem("one", variant.id);
    wallet.redeem("one", variant.id);
    expect(wallet.snapshot().spendableCredits).toBe(4);
    expect(() => wallet.redeem("two", variant.id)).toThrow("OUT_OF_STOCK");
    expect(() => wallet.redeem("one", "wristband")).toThrow(
      "REDEMPTION_CONFLICT",
    );
    wallet.fulfill("one");
    wallet.fulfill("one");
    expect(() => wallet.refundFailed("one")).toThrow("INVALID_TRANSITION");
  });
  it("keeps variant stock separate and snapshots the price even after caller changes input", () => {
    const other = { ...variant, id: "shirt-L", credits: 3, stock: 2 };
    const wallet = new RewardsSimulation([variant, other]);
    wallet.award(award);
    other.credits = 100;
    wallet.redeem("one", "shirt-L");
    wallet.redeem("two", variant.id);
    expect(wallet.snapshot()).toMatchObject({
      spendableCredits: 1,
      variants: [{ stock: 0 }, { stock: 1 }],
      redemptions: [{ credits: 3 }, { credits: 6 }],
    });
    wallet.refundFailed("one");
    wallet.refundFailed("one");
    expect(wallet.snapshot()).toMatchObject({
      spendableCredits: 4,
      variants: [{ stock: 0 }, { stock: 2 }],
    });
    expect(() => wallet.redeem("one", variant.id)).toThrow(
      "REDEMPTION_CONFLICT",
    );
  });
  it("requires resolution for spent-credit reversal without partial mutation", () => {
    const wallet = funded();
    wallet.redeem("one", variant.id);
    const before = wallet.snapshot();
    expect(() => wallet.reverseAward(award.reportId)).toThrow(
      "REVERSAL_REQUIRES_RESOLUTION",
    );
    expect(wallet.snapshot()).toEqual(before);
    wallet.refundFailed("one");
    wallet.reverseAward(award.reportId);
    expect(wallet.snapshot()).toMatchObject({
      lifetimePoints: 0,
      spendableCredits: 0,
      awards: [{ reversed: true }],
    });
    expect(() => wallet.fulfill("one")).toThrow("INVALID_TRANSITION");
  });
  it("copies inputs and snapshots rather than exposing mutable inventory", () => {
    const input = { ...variant };
    const wallet = new RewardsSimulation([input]);
    input.stock = 100;
    wallet.snapshot().variants[0].stock = 100;
    expect(wallet.snapshot().variants[0].stock).toBe(1);
  });
  it("validates identifiers, prices, badge configuration and absent operations", () => {
    expect(() => funded().award({ ...award, reportId: " " })).toThrow(
      "INVALID_ID",
    );
    expect(() => new RewardsSimulation([{ ...variant, credits: 0 }])).toThrow(
      "INVALID_AMOUNT",
    );
    expect(() => new RewardsSimulation([variant, variant])).toThrow(
      "DUPLICATE_VARIANT",
    );
    expect(() => eligibleBadges(10, [{ id: "a", minimumPoints: 0 }])).toThrow(
      "INVALID_AMOUNT",
    );
    expect(() =>
      eligibleBadges(10, [
        { id: "a", minimumPoints: 1 },
        { id: "a", minimumPoints: 2 },
      ]),
    ).toThrow("DUPLICATE_BADGE");
    expect(eligibleBadges(0, [])).toEqual([]);
    expect(() => funded().refundFailed("missing")).toThrow(
      "REDEMPTION_NOT_FOUND",
    );
    expect(() => funded().reverseAward("missing")).toThrow("AWARD_NOT_FOUND");
  });
});
