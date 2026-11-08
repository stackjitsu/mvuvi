"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { newUuidV4 } from "@/features/reports/report-draft-storage";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MlClassificationResponse } from "@/server/ml-adapter/contract";

export type SurveyAnalysis = {
  id: string;
  result: MlClassificationResponse;
  createdAt: string;
};

export function SurveyAnalysisPanel({
  siteId,
  surveyId,
  latest,
}: {
  siteId: string;
  surveyId: string;
  latest: SurveyAnalysis | null;
}) {
  const { t, locale } = useReporterLocale();
  const [analysis, setAnalysis] = useState(latest);
  const [state, setState] = useState<"idle" | "running" | "error">("idle");
  const attempt = useRef<string | null>(null);
  async function analyse() {
    if (state === "running") return;
    attempt.current ??= newUuidV4();
    setState("running");
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/surveys/${encodeURIComponent(surveyId)}/analysis`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Idempotency-Key": attempt.current },
        },
      );
      if (!response.ok) throw new Error("Analysis unavailable");
      const body = (await response.json()) as { analysis: SurveyAnalysis };
      setAnalysis(body.analysis);
      attempt.current = null;
      setState("idle");
    } catch {
      setState("error");
    }
  }
  return (
    <section
      className="rounded-xl border border-border bg-canvas p-3"
      aria-label={t("AI suggestion")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold text-ink">{t("AI suggestion")}</h4>
        <Button
          onClick={() => void analyse()}
          disabled={state === "running"}
          size="compact"
          variant="secondary"
        >
          {state === "running"
            ? t("Analysing original image…")
            : analysis
              ? t("Run model again")
              : t("Analyse original image")}
        </Button>
      </div>
      <p className="mt-2 text-xs leading-5 text-ink-muted">
        {t(
          "A model suggestion is not human verification. Review can continue without the model.",
        )}
      </p>
      {state === "error" && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t(
            "Model analysis was unavailable or could not be saved. Retry or continue human review.",
          )}
        </p>
      )}
      {analysis && (
        <div className="mt-3 space-y-1 text-sm text-ink">
          <p className="font-semibold">
            {analysis.result.outcome === "no_match"
              ? t("No model match; this does not mean the area is clean.")
              : analysis.result.outcome === "needs_review"
                ? t("Model suggests evidence needs review")
                : t("Model suggestion available")}
          </p>
          {analysis.result.labels.map((label) => (
            <p key={label.label}>
              {label.label} · {t("Top detection score (not a probability)")}
              :{" "}
              <span className="tabular-nums">
                {label.score.toLocaleString(locale, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>{" "}
              · {label.detectionCount} {t("detections")}
            </p>
          ))}
          <p className="break-all text-xs text-ink-muted">
            {analysis.result.model.id} · {analysis.result.model.version}
          </p>
          <p className="text-xs text-ink-muted">
            {t("Analysed")}:{" "}
            {new Date(analysis.createdAt).toLocaleString(
              locale === "sw" ? "sw-KE" : "en-KE",
              { timeZone: "Africa/Nairobi" },
            )}{" "}
            EAT
          </p>
        </div>
      )}
    </section>
  );
}
