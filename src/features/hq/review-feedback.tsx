"use client";
import Link from "next/link";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { useSignInHref } from "@/features/auth/use-sign-in-href";

const signInLink =
  "min-h-11 rounded border border-border bg-surface px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function ReviewerForbidden() {
  const { t } = useReporterLocale();
  const signInHref = useSignInHref();
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6 text-ink">
      <h1 className="text-2xl font-semibold">
        {t("Reviewer access is required.")}
      </h1>
      <Link className={signInLink} href={signInHref}>
        {t("Sign in")}
      </Link>
    </main>
  );
}
