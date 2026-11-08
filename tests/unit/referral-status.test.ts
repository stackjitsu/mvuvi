import { describe, expect, it } from "vitest";
import {
  isReferralAction,
  nextReferralStatus,
} from "@/server/application/ops/referral-status";

describe("referral handoff states", () => {
  it("allows the forward path from prepared to actioned", () => {
    expect(nextReferralStatus("prepared", "sent_by_operator")).toBe(
      "sent_by_operator",
    );
    expect(nextReferralStatus("sent_by_operator", "acknowledged")).toBe(
      "acknowledged",
    );
    expect(nextReferralStatus("acknowledged", "actioned")).toBe("actioned");
  });

  it("rejects skipped or backwards steps", () => {
    expect(nextReferralStatus("prepared", "actioned")).toBeNull();
    expect(nextReferralStatus("prepared", "acknowledged")).toBeNull();
    expect(nextReferralStatus("acknowledged", "sent_by_operator")).toBeNull();
    expect(nextReferralStatus("actioned", "returned")).toBeNull();
  });

  it("lets a returned referral be sent again", () => {
    expect(nextReferralStatus("sent_by_operator", "returned")).toBe("returned");
    expect(nextReferralStatus("returned", "sent_by_operator")).toBe(
      "sent_by_operator",
    );
  });

  it("validates action names", () => {
    expect(isReferralAction("acknowledged")).toBe(true);
    expect(isReferralAction("dispatched_by_mvuvi")).toBe(false);
    expect(isReferralAction(undefined)).toBe(false);
  });
});
