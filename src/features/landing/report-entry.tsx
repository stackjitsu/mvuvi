"use client";

import Link from "next/link";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { MvuviMark } from "@/components/mvuvi-mark";
import { OceanHorizon } from "@/components/ocean-horizon";
import { buttonClassName } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReportEntry() {
  const { t } = useReporterLocale();

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-8">
          <Link
            className="flex items-center gap-2 text-xl font-semibold tracking-tight text-ocean-deep"
            href="/"
          >
            <MvuviMark className="text-brand" size={30} />
            Mvuvi
          </Link>
          <LocaleSwitcher compact />
        </div>
      </header>

      <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl items-center gap-10 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(20rem,0.95fr)] lg:gap-16 lg:py-16">
        <section className="motion-enter max-w-2xl">
          <p className="text-sm font-semibold text-brand-strong">
            {t("Private community waste reporting")}
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-ocean-deep sm:text-5xl">
            {t("Report a waste observation")}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-ink-muted">
            {t(
              "Add one photo, confirm the location coordinates, and tell us when you observed it.",
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              className={buttonClassName(
                "primary",
                "regular",
                "w-full sm:w-auto",
              )}
              href="/reports/new"
            >
              {t("Start a report")}
            </Link>
            <Link
              className={buttonClassName(
                "secondary",
                "regular",
                "w-full sm:w-auto",
              )}
              href="/sign-in"
            >
              {t("Sign in")}
            </Link>
          </div>
          <Link
            className={`${buttonClassName("quiet", "regular", "mt-3 w-full sm:mt-4 sm:w-auto")} gap-2`}
            href="/demo"
          >
            {t("Try the interactive judge demo")}
            <span aria-hidden="true">→</span>
          </Link>
          <p className="mt-8 max-w-xl rounded-r-xl border-l-4 border-brand bg-seafoam px-5 py-4 text-sm leading-6 text-ink-muted">
            {t("You can save a draft when offline.")}
          </p>
        </section>

        <aside
          aria-label={t(
            "For people and communities living and working by the ocean.",
          )}
          className="relative isolate flex min-h-72 flex-col justify-between overflow-hidden rounded-[1.75rem] bg-ocean-deep p-6 text-white shadow-[0_24px_60px_rgba(10,60,75,0.16)] sm:min-h-96 sm:p-8 lg:min-h-[32rem]"
        >
          <OceanHorizon className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full" />
          <div className="relative z-10 flex items-center gap-3 text-lg font-semibold">
            <MvuviMark className="text-seafoam" size={34} />
            Mvuvi
          </div>
          <p className="relative z-10 max-w-sm text-xl font-medium leading-8 text-white/90 sm:text-2xl">
            {t("For people and communities living and working by the ocean.")}
          </p>
        </aside>
      </div>
    </main>
  );
}
