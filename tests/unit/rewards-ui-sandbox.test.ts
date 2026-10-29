import { describe, expect, it } from "vitest";
import {
  initialSandbox,
  reduceSandbox,
} from "../../src/features/rewards/sandbox";
import { rewardsCopy } from "../../src/features/rewards/copy";

describe("isolated rewards UI sandbox", () => {
  it("starts with independent synthetic points, credits and variant stock", () => {
    const state = initialSandbox();
    expect(state.points).toBe(120);
    expect(state.credits).toBe(85);
    expect(state.stock["shirt-s"]).toBe(2);
    expect(state.redemptions).toEqual([]);
    expect(initialSandbox()).not.toBe(state);
  });

  it("reserves and collects once, without changing participation points", () => {
    const reserved = reduceSandbox(initialSandbox(), {
      type: "redeem",
      variantId: "shirt-m",
    });
    expect(reserved.credits).toBe(45);
    expect(reserved.points).toBe(120);
    expect(reserved.stock["shirt-m"]).toBe(0);
    expect(
      reduceSandbox(reserved, { type: "redeem", variantId: "shirt-m" }).notice,
    ).toBe("outOfStock");
    const collected = reduceSandbox(reserved, { type: "collect", id: 1 });
    expect(collected.redemptions[0].status).toBe("collected");
    expect(reduceSandbox(collected, { type: "cancel", id: 1 })).toBe(collected);
  });

  it("refunds only the original reserved debit and stock once", () => {
    const reserved = reduceSandbox(initialSandbox(), {
      type: "redeem",
      variantId: "band-blue",
    });
    const cancelled = reduceSandbox(reserved, { type: "cancel", id: 1 });
    expect(cancelled.credits).toBe(85);
    expect(cancelled.points).toBe(120);
    expect(cancelled.stock["band-blue"]).toBe(3);
    expect(cancelled.redemptions[0].status).toBe("refunded");
    expect(reduceSandbox(cancelled, { type: "cancel", id: 1 })).toBe(cancelled);
    expect(reduceSandbox(cancelled, { type: "collect", id: 1 })).toBe(
      cancelled,
    );
  });

  it("rejects overspending and resets the entire simulation", () => {
    let state = initialSandbox();
    for (let i = 0; i < 5; i++)
      state = reduceSandbox(state, { type: "redeem", variantId: "band-blue" });
    expect(state.credits).toBe(40);
    expect(state.stock["band-blue"]).toBe(0);
    const rejected = reduceSandbox(state, {
      type: "redeem",
      variantId: "shirt-s",
    });
    expect(rejected.notice).toBe("reserved");
    expect(rejected.credits).toBe(0);
    expect(
      reduceSandbox(rejected, { type: "redeem", variantId: "shirt-s" }).notice,
    ).toBe("insufficient");
    expect(reduceSandbox(rejected, { type: "reset" })).toEqual(
      initialSandbox(),
    );
  });

  it("discloses the demo and no-payout boundary in both languages", () => {
    for (const locale of ["en", "sw"] as const) {
      expect(rewardsCopy(locale).disclosure.length).toBeGreaterThan(15);
      expect(rewardsCopy(locale).noPayout.length).toBeGreaterThan(15);
      expect(rewardsCopy(locale).resetNote.length).toBeGreaterThan(30);
    }
  });
});
