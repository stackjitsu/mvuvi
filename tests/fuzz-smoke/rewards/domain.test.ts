import { expect, it } from "vitest";
import fc from "fast-check";
import { RewardsSimulation } from "../../../src/server/application/rewards/domain";

it("conserves synthetic credits/stock through arbitrary retries and terminal transitions", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 1000 }),
      fc.array(
        fc.record({
          action: fc.constantFrom("redeem", "refund", "fulfill"),
          id: fc.integer({ min: 0, max: 10 }),
        }),
        { maxLength: 100 },
      ),
      (price, commands) => {
        const wallet = new RewardsSimulation([
          {
            id: "synthetic-band",
            kind: "wristband",
            credits: price,
            stock: 5,
            enabled: true,
            mode: "demo",
          },
        ]);
        const award = {
          reportId: "r",
          decisionId: "d",
          verification: "verified" as const,
          source: "human" as const,
          policyVersion: "fixture",
          points: 9,
          credits: price * 3,
        };
        wallet.award(award);
        for (const command of commands) {
          const before = wallet.snapshot();
          try {
            if (command.action === "redeem")
              wallet.redeem(String(command.id), "synthetic-band");
            else if (command.action === "refund")
              wallet.refundFailed(String(command.id));
            else wallet.fulfill(String(command.id));
          } catch {
            expect(wallet.snapshot()).toEqual(before);
          }
          wallet.award(award);
          const state = wallet.snapshot();
          const consumed = state.redemptions.filter(
            (entry) => entry.status !== "refunded",
          ).length;
          expect(state.spendableCredits).toBe(price * (3 - consumed));
          expect(state.spendableCredits).toBeGreaterThanOrEqual(0);
          expect(state.variants[0].stock).toBe(5 - consumed);
          expect(state.lifetimePoints).toBe(9);
        }
      },
    ),
    { numRuns: 200, seed: 61203 },
  );
});

it("never partly reverses a spent award and never resurrects a reversed award", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 1000 }),
      fc.integer({ min: 0, max: 1000 }),
      fc.boolean(),
      (credits, points, refundFirst) => {
        const wallet = new RewardsSimulation([
          {
            id: "synthetic",
            kind: "voucher",
            credits,
            stock: 1,
            enabled: true,
            mode: "demo",
          },
        ]);
        const award = {
          reportId: "r",
          decisionId: "d",
          verification: "verified" as const,
          source: "human" as const,
          policyVersion: "fixture",
          points,
          credits,
        };
        wallet.award(award);
        wallet.redeem("request", "synthetic");
        const spent = wallet.snapshot();
        expect(() => wallet.reverseAward("r")).toThrow(
          "REVERSAL_REQUIRES_RESOLUTION",
        );
        expect(wallet.snapshot()).toEqual(spent);
        if (refundFirst) {
          wallet.refundFailed("request");
          wallet.refundFailed("request");
          wallet.reverseAward("r");
          wallet.reverseAward("r");
          wallet.award(award);
          expect(wallet.snapshot()).toMatchObject({
            lifetimePoints: 0,
            spendableCredits: 0,
            variants: [{ stock: 1 }],
          });
        } else {
          wallet.fulfill("request");
          expect(() => wallet.refundFailed("request")).toThrow(
            "INVALID_TRANSITION",
          );
          expect(wallet.snapshot()).toMatchObject({
            lifetimePoints: points,
            spendableCredits: 0,
            variants: [{ stock: 0 }],
          });
        }
      },
    ),
    { numRuns: 200, seed: 61204 },
  );
});
