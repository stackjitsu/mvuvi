"use client";

import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { MvuviMark } from "@/components/mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReportEntry() {
  const { t } = useReporterLocale();

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <div className="w-full">
        <header className="flex min-h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 py-2 sm:px-8">
          <Link
            className="flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--color-brand-strong)]"
            href="/"
          >
            <MvuviMark className="text-[var(--color-brand)]" size={28} />
            Mvuvi
          </Link>
          <LocaleSwitcher compact />
        </header>
        <div className="w-full max-w-3xl px-4 py-8 sm:px-8 sm:py-10">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-[var(--color-ink-muted)]">
              {t("Private community waste reporting")}
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink">
              {t("Report a waste observation")}
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-ink-muted">
              {t(
                "Add one photo, confirm the location coordinates, and tell us when you observed it.",
              )}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded bg-[var(--color-brand)] px-5 py-3 font-semibold text-white hover:bg-[var(--color-brand-strong)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
                href="/reports/new"
              >
                {t("Start a report")}
              </Link>
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-3 font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
                href="/sign-in"
              >
                {t("Sign in")}
              </Link>
            </div>
            <p className="mt-8 border-l-2 border-[var(--color-brand-soft)] pl-4 text-sm leading-6 text-[var(--color-ink-muted)]">
              {t("You can save a draft when offline.")}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
