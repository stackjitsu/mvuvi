/* eslint-disable react-hooks/rules-of-hooks -- Exercise this hook via a minimal mocked hook runtime. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  rememberedReporterConflicts,
  reporterAccountMatches,
} from "../../src/features/reports/reporter-account-scope";
import { useReporterAccountScope } from "../../src/features/reports/use-reporter-account-scope";

const mocks = vi.hoisted(() => ({
  hookValues: [] as unknown[],
  hookIndex: 0,
  effects: [] as Array<() => void | (() => void)>,
  accountChangeListeners: [] as Array<() => void>,
  calls: [] as string[],
  rememberedReporter: vi.fn<() => Promise<string | null>>(),
}));

vi.mock("react", () => ({
  useCallback: (callback: unknown) => {
    mocks.hookIndex += 1;
    return callback;
  },
  useEffect: (effect: () => void | (() => void)) => {
    mocks.hookIndex += 1;
    mocks.effects.push(effect);
  },
  useRef: (initialValue: unknown) => {
    const slot = mocks.hookIndex++;
    if (!(slot in mocks.hookValues)) {
      mocks.hookValues[slot] = { current: initialValue };
    }
    return mocks.hookValues[slot];
  },
  useState: (initialValue: unknown) => {
    const slot = mocks.hookIndex++;
    if (!(slot in mocks.hookValues)) mocks.hookValues[slot] = initialValue;
    return [
      mocks.hookValues[slot],
      (nextValue: unknown) => {
        mocks.hookValues[slot] = nextValue;
      },
    ];
  },
}));

vi.mock("../../src/features/reports/report-draft-storage", () => ({
  reportDraftStore: {
    rememberedReporter: () => {
      mocks.calls.push("read");
      return mocks.rememberedReporter();
    },
  },
}));

vi.mock("../../src/features/reports/reporter-account-changes", () => ({
  subscribeToReporterAccountChanges: (callback: () => void) => {
    mocks.calls.push("subscribe");
    mocks.accountChangeListeners.push(callback);
    return () => undefined;
  },
}));

beforeEach(() => {
  mocks.hookValues.length = 0;
  mocks.hookIndex = 0;
  mocks.effects.length = 0;
  mocks.accountChangeListeners.length = 0;
  mocks.calls.length = 0;
  mocks.rememberedReporter.mockReset();
});

function renderScope(userId: string) {
  mocks.hookIndex = 0;
  return useReporterAccountScope(userId);
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
}

describe("reporter account scope", () => {
  it("keeps draft scope only when the remembered reporter matches", () => {
    expect(reporterAccountMatches("reporter-a", "reporter-a")).toBe(true);
    expect(reporterAccountMatches("reporter-a", "reporter-b")).toBe(false);
    expect(reporterAccountMatches("reporter-a", null)).toBe(false);
  });

  it("allows an unset remembered identity but rejects a different account", () => {
    expect(rememberedReporterConflicts("reporter-a", null)).toBe(false);
    expect(rememberedReporterConflicts("reporter-a", "reporter-a")).toBe(false);
    expect(rememberedReporterConflicts("reporter-a", "reporter-b")).toBe(true);
  });

  it.each([
    { rememberedId: "reporter-b", expectedStatus: "changed" },
    { rememberedId: null, expectedStatus: "changed" },
    { rememberedId: "reporter-a", expectedStatus: "ready" },
  ])(
    "checks the initial remembered reporter ($rememberedId)",
    async ({ rememberedId, expectedStatus }) => {
      mocks.rememberedReporter.mockResolvedValue(rememberedId);
      let scope = renderScope("reporter-a");

      expect(scope.status).toBe("checking");
      expect(scope.isCurrentAccount()).toBe(false);
      expect(mocks.calls).toEqual([]);

      const cleanup = mocks.effects[0]?.();
      expect(mocks.calls).toEqual(["subscribe", "read"]);
      expect(scope.isCurrentAccount()).toBe(false);

      await flushPromises();
      scope = renderScope("reporter-a");

      expect(scope.status).toBe(expectedStatus);
      expect(scope.isCurrentAccount()).toBe(expectedStatus === "ready");
      if (typeof cleanup === "function") cleanup();
    },
  );

  it("does not enable account-bound draft access while verification is pending", async () => {
    let resolveRememberedReporter: (reporterId: string | null) => void = () =>
      undefined;
    mocks.rememberedReporter.mockReturnValue(
      new Promise((resolve) => {
        resolveRememberedReporter = resolve;
      }),
    );

    let scope = renderScope("reporter-a");
    expect(scope.status).toBe("checking");
    expect(scope.isCurrentAccount()).toBe(false);

    const cleanup = mocks.effects[0]?.();
    expect(mocks.calls).toEqual(["subscribe", "read"]);
    await flushPromises();
    scope = renderScope("reporter-a");
    expect(scope.status).toBe("checking");
    expect(scope.isCurrentAccount()).toBe(false);

    resolveRememberedReporter("reporter-a");
    await flushPromises();
    scope = renderScope("reporter-a");
    expect(scope.status).toBe("ready");
    expect(scope.isCurrentAccount()).toBe(true);
    if (typeof cleanup === "function") cleanup();
  });

  it("rechecks after first login writes the remembered reporter", async () => {
    mocks.rememberedReporter
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce("reporter-a");

    let scope = renderScope("reporter-a");
    const cleanup = mocks.effects[0]?.();
    await flushPromises();
    scope = renderScope("reporter-a");
    expect(scope.status).toBe("changed");
    expect(scope.isCurrentAccount()).toBe(false);

    mocks.accountChangeListeners[0]?.();
    scope = renderScope("reporter-a");
    expect(scope.status).toBe("checking");
    expect(scope.isCurrentAccount()).toBe(false);
    await flushPromises();

    scope = renderScope("reporter-a");
    expect(scope.status).toBe("ready");
    expect(scope.isCurrentAccount()).toBe(true);
    expect(mocks.calls).toEqual(["subscribe", "read", "read"]);
    if (typeof cleanup === "function") cleanup();
  });
});
