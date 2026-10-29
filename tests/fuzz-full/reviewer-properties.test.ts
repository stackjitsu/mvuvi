import { it } from "vitest";
import { reviewProperties } from "../reviews/properties";
it("extended review history invariants", async () => {
  await reviewProperties(500);
}, 180000);
