import { describe, expect, it } from "vitest";
import {
  isLocale,
  LOCALE_STORAGE_KEY,
  readLocalePreference,
  saveLocalePreference,
} from "../../src/features/locale/locale-preference";
import { localeMessages, translate } from "../../src/features/locale/messages";
import { formatReportStatus } from "../../src/features/reports/report-presentation";

describe("reporter locale messages", () => {
  it("provides a non-empty Kiswahili entry for every English UI message", () => {
    const englishKeys = Object.keys(localeMessages.en).sort();
    const swahiliKeys = Object.keys(localeMessages.sw).sort();

    expect(swahiliKeys).toEqual(englishKeys);
    for (const key of englishKeys) {
      expect(
        localeMessages.sw[key as keyof typeof localeMessages.sw].trim(),
      ).not.toBe("");
    }
  });

  it("interpolates values without changing the locale dictionary", () => {
    expect(
      translate("sw", "Private reports for {email}", {
        email: "mvuvi@example.test",
      }),
    ).toBe("Taarifa za faragha za mvuvi@example.test");
    expect(localeMessages.sw["Private reports for {email}"]).toContain(
      "{email}",
    );
  });

  it("uses natural Kiswahili copy for the unsent-draft warning", () => {
    const title = translate("sw", "Unsent local drafts");
    const body = translate(
      "sw",
      "You have {count} unsent draft(s) on this device. Cancel keeps your session and drafts. Confirmed discard deletes only this account’s drafts before signing out.",
      { count: 2 },
    );

    expect(title).toContain("hazijatumwa");
    expect(body).toContain("hazijatumwa");
    expect(`${title} ${body}`).not.toContain("sendingwa");
  });

  it("localizes application status codes without rewriting unknown values", () => {
    expect(formatReportStatus("needs_review", "sw")).toBe(
      "Inahitaji kukaguliwa",
    );
    expect(formatReportStatus("mock-only:fixture-label-01", "sw")).toBe(
      "mock-only:fixture-label-01",
    );
  });
});

describe("non-secret locale preference", () => {
  it("persists only the selected locale under the locale preference key", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };

    saveLocalePreference(storage, "sw");

    expect([...values.entries()]).toEqual([[LOCALE_STORAGE_KEY, "sw"]]);
    expect(readLocalePreference(storage)).toBe("sw");
  });

  it("defaults unknown stored values to English and accepts only supported locales", () => {
    const storage = {
      getItem: () => "fr",
      setItem: () => undefined,
    };

    expect(readLocalePreference(storage)).toBe("en");
    expect(isLocale("sw")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });
});
