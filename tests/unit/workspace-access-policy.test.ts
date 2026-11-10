import { describe, expect, it } from "vitest";
import { preferredWorkspace } from "@/server/auth/workspace-access-policy";

describe("post-sign-in workspace selection", () => {
  it.each([
    [{ bmu: true }, "/bmu"],
    [{ bmu: false }, "/fisher"],
  ] as const)(
    "sends BMU staff to the station, others to the fisher view",
    (access, expected) => {
      expect(preferredWorkspace(access)).toBe(expected);
    },
  );
});
