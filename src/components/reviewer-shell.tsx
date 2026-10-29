"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { MvuviMark } from "./mvuvi-mark";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";
export function ReviewerShell({
  children,
  userId,
}: {
  children: ReactNode;
  userId: string;
}) {
  const { t } = useReporterLocale();
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border bg-surface-muted">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <Link
            href="/review"
            className="flex min-h-11 items-center gap-2 font-semibold focus-visible:outline-2 focus-visible:outline-focus"
          >
            <MvuviMark size={28} /> Mvuvi
          </Link>
          <nav
            aria-label={t("Mvuvi reviewer")}
            className="order-last flex w-full items-center gap-1 border-t border-border pt-2 sm:order-none sm:ml-auto sm:w-auto sm:border-0 sm:pt-0"
          >
            <Link
              className="inline-flex min-h-11 items-center rounded px-3 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              href="/review"
            >
              {t("Review queue")}
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded px-3 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              href="/review/hotspots"
            >
              {t("Issue map")}
            </Link>
          </nav>
          <span
            className="hidden max-w-40 truncate text-xs text-ink-muted lg:block"
            title={userId}
          >
            {userId}
          </span>
          <div className="ml-auto shrink-0 sm:ml-0">
            <LocaleSwitcher compact />
          </div>
        </div>
      </header>
      <main className="mx-auto min-w-0 max-w-7xl bg-surface px-4 py-6 sm:px-6 lg:mt-2 lg:rounded-2xl lg:border lg:border-border lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl space-y-5">{children}</div>
      </main>
    </div>
  );
}
