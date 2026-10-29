/** Isolated policy prototype. NOT persistence, authorization, or a production wallet.
 * Each instance is a single-account simulation; adapters must provide durable transactions.
 */
export type AwardInput = Readonly<{
  reportId: string;
  decisionId: string;
  verification: "verified" | "rejected" | "not_reviewed";
  source: "human" | "ai";
  policyVersion: string;
  points: number;
  credits: number;
}>;
export type CatalogueVariant = Readonly<{
  id: string;
  kind: "airtime" | "voucher" | "t-shirt" | "wristband";
  credits: number;
  stock: number;
  enabled: boolean;
  mode: "demo" | "real";
}>;
type Award = AwardInput & { reversed: boolean };
type Redemption = {
  id: string;
  variantId: string;
  credits: number;
  status: "reserved" | "fulfilled" | "refunded";
};

function amount(value: number, positive = false): number {
  if (!Number.isSafeInteger(value) || value < (positive ? 1 : 0)) {
    throw new Error("INVALID_AMOUNT");
  }
  return value;
}
function identity(value: string): void {
  if (typeof value !== "string" || !value.trim()) throw new Error("INVALID_ID");
}
function sum(a: number, b: number): number {
  return amount(a + b);
}

export class RewardsSimulation {
  private points = 0;
  private credits = 0;
  private readonly awards = new Map<string, Award>();
  private readonly redemptions = new Map<string, Redemption>();
  private readonly variants = new Map<string, CatalogueVariant>();

  constructor(variants: readonly CatalogueVariant[] = []) {
    for (const variant of variants) {
      identity(variant.id);
      amount(variant.credits, true);
      amount(variant.stock);
      if (this.variants.has(variant.id)) throw new Error("DUPLICATE_VARIANT");
      this.variants.set(variant.id, { ...variant });
    }
  }

  snapshot() {
    return {
      lifetimePoints: this.points,
      spendableCredits: this.credits,
      awards: Array.from(this.awards.values(), (award) => ({ ...award })),
      redemptions: Array.from(this.redemptions.values(), (entry) => ({
        ...entry,
      })),
      variants: Array.from(this.variants.values(), (variant) => ({
        ...variant,
      })),
    };
  }

  award(input: AwardInput): void {
    identity(input.reportId);
    identity(input.decisionId);
    identity(input.policyVersion);
    amount(input.points);
    amount(input.credits);
    if (input.verification !== "verified" || input.source !== "human") {
      throw new Error("UNVERIFIED_REPORT");
    }
    const prior = this.awards.get(input.reportId);
    if (prior) {
      // One participation award per report, not per decision or policy revision.
      if (
        prior.decisionId !== input.decisionId ||
        prior.policyVersion !== input.policyVersion ||
        prior.points !== input.points ||
        prior.credits !== input.credits
      )
        throw new Error("AWARD_CONFLICT");
      return; // Includes replay after reversal; cannot resurrect an award.
    }
    const points = sum(this.points, input.points);
    const credits = sum(this.credits, input.credits);
    this.awards.set(input.reportId, { ...input, reversed: false });
    this.points = points;
    this.credits = credits;
  }

  reverseAward(reportId: string): void {
    const award = this.awards.get(reportId);
    if (!award) throw new Error("AWARD_NOT_FOUND");
    if (award.reversed) return;
    // Proposed fail-closed policy: spent-credit recovery needs manual resolution.
    if (this.credits < award.credits)
      throw new Error("REVERSAL_REQUIRES_RESOLUTION");
    this.credits -= award.credits;
    this.points -= award.points;
    this.awards.set(reportId, { ...award, reversed: true });
  }

  redeem(id: string, variantId: string): void {
    identity(id);
    identity(variantId);
    const prior = this.redemptions.get(id);
    if (prior) {
      if (prior.variantId !== variantId) throw new Error("REDEMPTION_CONFLICT");
      return;
    }
    const variant = this.variants.get(variantId);
    if (!variant || !variant.enabled) throw new Error("VARIANT_UNAVAILABLE");
    // This prototype cannot reserve or promise real inventory.
    if (variant.mode !== "demo") throw new Error("REAL_REWARDS_DISABLED");
    if (variant.stock === 0) throw new Error("OUT_OF_STOCK");
    if (this.credits < variant.credits) throw new Error("INSUFFICIENT_CREDITS");
    this.redemptions.set(id, {
      id,
      variantId,
      credits: variant.credits,
      status: "reserved",
    });
    this.variants.set(variantId, { ...variant, stock: variant.stock - 1 });
    this.credits -= variant.credits;
  }

  fulfill(id: string): void {
    const entry = this.redemptions.get(id);
    if (!entry) throw new Error("REDEMPTION_NOT_FOUND");
    if (entry.status === "fulfilled") return;
    if (entry.status !== "reserved") throw new Error("INVALID_TRANSITION");
    this.redemptions.set(id, { ...entry, status: "fulfilled" });
  }

  /** Caller must have confirmed cancellation/failure and intact unfulfilled stock.
   * Timeouts and ambiguous provider outcomes are NOT confirmation.
   */
  refundFailed(id: string): void {
    const entry = this.redemptions.get(id);
    if (!entry) throw new Error("REDEMPTION_NOT_FOUND");
    if (entry.status === "refunded") return;
    if (entry.status !== "reserved") throw new Error("INVALID_TRANSITION");
    const variant = this.variants.get(entry.variantId)!;
    const credits = sum(this.credits, entry.credits);
    const stock = sum(variant.stock, 1);
    this.redemptions.set(id, { ...entry, status: "refunded" });
    this.variants.set(variant.id, { ...variant, stock });
    this.credits = credits;
  }
}

/** No default badge names or approved thresholds. Recompute after award reversal. */
export function eligibleBadges(
  lifetimePoints: number,
  rules: readonly Readonly<{ id: string; minimumPoints: number }>[],
): string[] {
  amount(lifetimePoints);
  const ids = new Set<string>();
  return rules.flatMap((rule) => {
    identity(rule.id);
    amount(rule.minimumPoints, true);
    if (ids.has(rule.id)) throw new Error("DUPLICATE_BADGE");
    ids.add(rule.id);
    return lifetimePoints >= rule.minimumPoints ? [rule.id] : [];
  });
}
