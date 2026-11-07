"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getReport, ReportApiError, type ReportRecord } from "./report-api";
import { ReportForm } from "./report-form";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { useSignInHref } from "@/features/auth/use-sign-in-href";

export function CorrectionForm({ reportId }: { reportId: string }) {
  const { t } = useReporterLocale();
  const signInHref = useSignInHref();
  const [original, setOriginal] = useState<ReportRecord | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getReport(reportId)
      .then((report) => {
        if (active) setOriginal(report);
      })
      .catch((requestError: unknown) => {
        if (active && requestError instanceof Error) {
          setError(requestError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) {
    return (
      <p
        className="rounded-2xl border border-border bg-white p-6 text-ink-muted"
        role="status"
      >
        {t("Loading the original report…")}
      </p>
    );
  }

  if (!original) {
    const status = error instanceof ReportApiError ? error.status : undefined;
    const needsSignIn = status === 401;

    return (
      <div
        className="rounded-2xl border border-danger/30 bg-white p-6"
        role="alert"
      >
        <h1 className="text-xl font-bold text-ink">
          {needsSignIn
            ? t("Sign in to continue")
            : t("Original report unavailable")}
        </h1>
        <p className="mt-2 leading-6 text-ink-muted">
          {needsSignIn
            ? t("Your session has ended. Sign in to view your report.")
            : status === 404
              ? t(
                  "This report may not exist or may not be available to your account.",
                )
              : t(
                  "We could not load the original report. Check your connection and try again.",
                )}
        </p>
        <div className="mt-4 flex flex-wrap gap-4 font-semibold text-brand-strong">
          {needsSignIn ? <Link href={signInHref}>{t("Sign in")}</Link> : null}
          {!needsSignIn && status !== 404 ? (
            <button
              className="underline"
              onClick={() => window.location.reload()}
              type="button"
            >
              {t("Try again")}
            </button>
          ) : null}
          <Link href="/dashboard">{t("Back to report history")}</Link>
        </div>
      </div>
    );
  }

  return (
    <ReportForm
      correctionOf={reportId}
      initialValues={{
        observedAt: original.observedAt,
        latitude: original.location?.latitude,
        longitude: original.location?.longitude,
        locationSource: original.location?.source,
        locationAccuracyMeters: original.location?.accuracyMeters,
        description: original.description,
      }}
    />
  );
}
