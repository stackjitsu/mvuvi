"use client";
import Link from "next/link";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { useSignInHref } from "@/features/auth/use-sign-in-href";
import { ReviewApiError } from "./review-api";
import { reviewControl, reviewErrorMessage } from "./reviewer-presentation";
export function ReviewerForbidden() {
  const { t } = useReporterLocale();
  const signInHref = useSignInHref();
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6 text-ink">
      <h1 className="text-2xl font-semibold">
        {t("Reviewer access is required.")}
      </h1>
      <Link className={reviewControl} href={signInHref}>
        {t("Sign in")}
      </Link>
    </main>
  );
}
export function ReviewFeedback({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const { t } = useReporterLocale();
  const signInHref = useSignInHref();
  const expired = error instanceof ReviewApiError && error.status === 401;
  return (
    <div
      role="alert"
      className="space-y-3 border border-border bg-surface-muted p-4"
    >
      <p>{t(reviewErrorMessage(error))}</p>
      {expired ? (
        <Link href={signInHref} className={reviewControl}>
          {t("Sign in")}
        </Link>
      ) : retry ? (
        <button type="button" className={reviewControl} onClick={retry}>
          {t("Try again")}
        </button>
      ) : null}
    </div>
  );
}
