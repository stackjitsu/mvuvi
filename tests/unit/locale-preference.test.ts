import { describe, expect, it } from "vitest";
import {
  isLocale,
  LOCALE_STORAGE_KEY,
  readLocalePreference,
  saveLocalePreference,
} from "../../src/features/locale/locale-preference";
import { localeMessages, translate } from "../../src/features/locale/messages";
import { ReportApiError } from "../../src/features/reports/report-api";
import {
  classificationFailureSummary,
  classificationRetryButtonLabel,
  classificationStatusSummary,
  displayFailureCode,
  formatPredictionLabel,
  formatReportStatus,
  formatSuggestionOutcome,
  formatReportDate,
  translateReportApiError,
} from "../../src/features/reports/report-presentation";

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

describe("report detail and classification localization (MVUVI-10)", () => {
  const newClassificationKeys = [
    "No waste was detected above the model threshold. You can still see the photo and description you submitted.",
    "Scores are per-detection model confidence, not calibrated probabilities.",
    "Processed in {count} ms.",
    "Suggestion outcome",
    "Classification complete",
    "No waste detected",
    "Classification attempts",
    "Classification attempts: {count}.",
    "Only a failed classification can be retried.",
    "Retryable",
    "Not retryable",
    "Waste",
    "{percent}% confidence",
    "confidence unavailable",
    "{count} region(s)",
    "The classification service is temporarily unavailable.",
    "The classification service is overloaded right now.",
    "Classification hit an unexpected internal error.",
    "The uploaded photo could not be processed.",
    "The classification request timed out.",
    "The classification model could not be loaded.",
    "The report photo was unavailable for processing.",
    "Model ID",
    "We could not reach the report service. Please try again.",
  ] as const;

  it("covers every new report detail key with non-empty English and Kiswahili copy", () => {
    for (const key of newClassificationKeys) {
      expect(localeMessages.en[key]).toBeTruthy();
      expect(localeMessages.sw[key].trim()).not.toBe("");
    }
  });

  it("formats classification statuses and suggestion outcomes for both locales", () => {
    expect(classificationStatusSummary(undefined, "en")).toBe(
      translate("en", "Classification status: {status}.", {
        status: translate("en", "Unknown"),
      }),
    );
    for (const locale of ["en", "sw"] as const) {
      expect(formatReportStatus("queued", locale)).toBe(
        translate(locale, "Queued"),
      );
      expect(formatReportStatus("result_ready", locale)).toBe(
        translate(locale, "Result ready"),
      );
      expect(formatSuggestionOutcome("completed", locale)).toBe(
        translate(locale, "Classification complete"),
      );
      expect(formatSuggestionOutcome("no_match", locale)).toBe(
        translate(locale, "No waste detected"),
      );
      expect(formatSuggestionOutcome("needs_review", locale)).toBe(
        translate(locale, "Needs review"),
      );
      expect(formatSuggestionOutcome("unexpected_outcome", locale)).toBe(
        "unexpected_outcome",
      );
      expect(formatPredictionLabel("waste", locale)).toBe(
        translate(locale, "Waste"),
      );
      expect(classificationStatusSummary("queued", locale)).toBe(
        translate(
          locale,
          "Classification is queued. Your report has already been submitted.",
        ),
      );
      expect(classificationStatusSummary("failed", locale)).toBe(
        translate(
          locale,
          "AI classification failed. The accepted report remains available.",
        ),
      );
    }
  });

  it("keeps unknown classification statuses and labels as unmodified model values", () => {
    for (const locale of ["en", "sw"] as const) {
      const rawStatus = "mock-only:fixture-label-01";
      expect(classificationStatusSummary(rawStatus, locale)).toBe(
        translate(locale, "Classification status: {status}.", {
          status: rawStatus,
        }),
      );
      expect(formatPredictionLabel("custom_beta_label", locale)).toBe(
        "custom_beta_label",
      );
      expect(formatPredictionLabel(undefined, locale)).toBe(
        translate(locale, "Unknown"),
      );
    }
  });

  it("localizes known server errors and hides unknown classification failure copy", () => {
    expect(
      translateReportApiError(
        "sw",
        new ReportApiError("Only a failed classification can be retried.", 409),
      ),
    ).toBe(translate("sw", "Only a failed classification can be retried."));
    expect(
      translateReportApiError(
        "en",
        new ReportApiError("Report not found.", 404),
      ),
    ).toBe(localeMessages.en["Report not found"]);

    const rawUnknownServerText = "Untranslated internal server prose";
    const swFallback = translate(
      "sw",
      "We could not update classification status. Please try again.",
    );
    expect(
      translateReportApiError(
        "sw",
        new ReportApiError(rawUnknownServerText, 500),
      ),
    ).toBe(swFallback);
    expect(swFallback).not.toContain("server");
    expect(swFallback.trim().length).toBeGreaterThan(0);

    const rawLastErrorText = "Model checkpoint exploded at io step 7";
    const swSummary = classificationFailureSummary(
      displayFailureCode(rawLastErrorText),
      "sw",
    );
    expect(swSummary).toBe(
      translate(
        "sw",
        "AI classification failed. The accepted report remains available.",
      ),
    );
    expect(swSummary).not.toContain("checkpoint");
    expect(classificationFailureSummary("SERVICE_UNAVAILABLE", "sw")).toBe(
      translate("sw", "The classification service is temporarily unavailable."),
    );
  });

  it("rejects unsafe failure codes and localizes the retry affordance both ways", () => {
    expect(displayFailureCode("SERVICE_UNAVAILABLE")).toBe(
      "SERVICE_UNAVAILABLE",
    );
    expect(displayFailureCode("x".repeat(129))).toBeNull();
    expect(displayFailureCode("bad\u0000code")).toBeNull();
    expect(displayFailureCode(undefined)).toBeNull();

    expect(classificationRetryButtonLabel(true, "sw")).toBe(
      translate("sw", "Retrying classification…"),
    );
    expect(classificationRetryButtonLabel(false, "sw")).toBe(
      translate("sw", "Retry AI classification"),
    );
    for (const locale of ["en", "sw"] as const) {
      expect(classificationRetryButtonLabel(true, locale).trim()).not.toBe("");
      expect(classificationRetryButtonLabel(false, locale).trim()).not.toBe("");
      expect(classificationRetryButtonLabel(true, locale)).not.toBe(
        classificationRetryButtonLabel(false, locale),
      );
      expect(
        translate(
          locale,
          "This retries classification for this existing report; it does not submit another report.",
        ),
      ).toBeTruthy();
    }
  });

  it("keeps report dates and per-detection copy locale-aware", () => {
    expect(formatReportDate("2026-10-20T10:50:25.815504Z", "sw")).toContain(
      "2026",
    );
    expect(formatReportDate("not-a-date", "sw")).toBe(
      translate("sw", "date unavailable"),
    );
    const scoreKey = "{percent}% confidence";
    expect(localeMessages.sw[scoreKey]).toContain("{percent}");
    expect(
      localeMessages.sw[
        "We could not reach the report service. Please try again."
      ].trim(),
    ).not.toBe("");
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
