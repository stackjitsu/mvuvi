import { describe, expect, it } from "vitest";
import { preferredWorkspace } from "@/server/auth/workspace-access-policy";

describe("post-sign-in workspace selection", () => {
  it.each([
    [{ bmu: true, environment: false }, "/bmu"],
    [{ bmu: false, environment: true }, "/environment"],
    [{ bmu: true, environment: true }, null],
    [{ bmu: false, environment: false }, null],
  ] as const)(
    "selects only an unambiguous assigned workspace",
    (access, expected) => {
      expect(preferredWorkspace(access)).toBe(expected);
    },
  );
});
