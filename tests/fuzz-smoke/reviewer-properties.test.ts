import { it } from "vitest";
import { reviewProperties } from "../reviews/properties";
it("review histories preserve attribution, lineage, conflict and independence invariants", async () => {
  await reviewProperties(40);
});
