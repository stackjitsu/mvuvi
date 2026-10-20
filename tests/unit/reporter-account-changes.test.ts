import { afterEach, describe, expect, it, vi } from "vitest";
import {
  notifyReporterAccountChanged,
  subscribeToReporterAccountChanges,
} from "../../src/features/reports/reporter-account-changes";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reporter account cross-tab notifications", () => {
  it("notifies other same-origin tabs to reload the remembered reporter", async () => {
    if (typeof BroadcastChannel === "undefined") return;
    vi.stubGlobal("window", {});

    const onChanged = vi.fn();
    let unsubscribe: () => void = () => {};
    const received = new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        unsubscribe();
        reject(new Error("Reporter account notification was not received."));
      }, 1_000);
      unsubscribe = subscribeToReporterAccountChanges(() => {
        onChanged();
        clearTimeout(timeout);
        unsubscribe();
        resolve();
      });
    });

    notifyReporterAccountChanged();
    await received;
    expect(onChanged).toHaveBeenCalledOnce();
  });
});
