import { describe, expect, it } from "vitest";
import { resolveSaleReceivedAt } from "@/server/application/ops/sale-timing";

const now = new Date("2026-11-08T10:00:00Z");
const earlier = new Date("2026-11-01T09:00:00Z");

describe("received date for a sale", () => {
  it("sets the date when a sale first becomes received", () => {
    expect(
      resolveSaleReceivedAt(
        { saleStatus: "agreed", saleReceivedAt: null },
        "received",
        now,
      ),
    ).toEqual(now);
  });

  it("keeps the original date when a received sale is confirmed again", () => {
    expect(
      resolveSaleReceivedAt(
        { saleStatus: "received", saleReceivedAt: earlier },
        "received",
        now,
      ),
    ).toEqual(earlier);
  });

  it("clears the date when the status moves away from received", () => {
    expect(
      resolveSaleReceivedAt(
        { saleStatus: "received", saleReceivedAt: earlier },
        "agreed",
        now,
      ),
    ).toBeNull();
  });

  it("never sets a date for statuses other than received", () => {
    expect(
      resolveSaleReceivedAt(
        { saleStatus: "unknown", saleReceivedAt: null },
        "not_sold",
        now,
      ),
    ).toBeNull();
  });
});
