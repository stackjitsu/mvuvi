"use client";

import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { MvuviMark } from "@/components/mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReportEntry() {
  const { t } = useReporterLocale();

  return (
    <main className="min-h-screen bg-[var(--color-canvas)] px-4 py-6 text-[var(--color-ink)] sm:px-8 sm:py-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-3xl flex-col border border-[var(--color-border)] bg-[var(--color-surface)]">
        <header className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] px-5 py-4 sm:px-8">
          <Link
            className="flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--color-brand-strong)]"
            href="/"
          >
            <MvuviMark className="text-[var(--color-brand)]" size={28} />
            Mvuvi
          </Link>
          <LocaleSwitcher />
        </header>
        <div className="flex flex-1 items-center px-5 py-12 sm:px-16 sm:py-20">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-[var(--color-ink-muted)]">
              {t("Private community waste reporting")}
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-[var(--color-ink)] sm:text-5xl">
              {t("Report a waste observation")}
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-[var(--color-ink-muted)]">
              {t(
                "Add one photo, confirm the location coordinates, and tell us when you observed it.",
              )}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded bg-[var(--color-brand)] px-5 py-3 font-semibold text-white hover:bg-[var(--color-brand-strong)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
                href="/register"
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
