"use client";

import Link from "next/link";
import { MvuviIcon } from "@/components/mvuvi-mark";
import { OceanHorizon } from "@/components/ocean-horizon";
import { buttonClassName } from "@/components/ui/button";
import { CoastalBrief } from "@/features/dashboard/coastal-brief";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReporterHomeOverview() {
  const { t } = useReporterLocale();

  return (
    <div className="space-y-8 pb-2">
      <section
        aria-labelledby="coastal-workspace-heading"
        className="relative isolate overflow-hidden rounded-[1.75rem] bg-ocean-deep text-white shadow-[0_18px_55px_rgba(10,60,75,0.17)]"
      >
        <OceanHorizon className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-16 w-full opacity-25 sm:h-20" />
        <div className="relative z-10 grid gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end lg:p-10">
          <div className="max-w-2xl">
            <p className="inline-flex min-h-8 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 text-xs font-semibold tracking-wide text-seafoam">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-seafoam"
              />
              {t("Private community waste reporting")}
            </p>
            <h1
              className="mt-5 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl"
              id="coastal-workspace-heading"
            >
              {t("Your coastal workspace")}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
              {t(
                "Your reports stay private, with a coast-area forecast and official KMD guidance at hand.",
              )}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <Link
              className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-white px-5 py-3 text-base font-bold text-ocean-deep shadow-sm transition-colors hover:bg-seafoam focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
              href="/reports/new"
            >
              <MvuviIcon aria-hidden="true" name="plus" size={20} />
              {t("Report marine waste")}
            </Link>
            <Link
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/20 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
              href="/observations"
            >
              <MvuviIcon aria-hidden="true" name="observation" size={18} />
              {t("Share a field observation")}
            </Link>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <CoastalBrief />

        <section
          aria-labelledby="field-logbook-heading"
          className="rounded-2xl border border-border bg-surface p-5 sm:p-7"
        >
          <p className="text-sm font-semibold text-brand-strong">
            {t("Your personal records")}
          </p>
          <h2
            className="mt-2 text-2xl font-semibold tracking-tight text-ocean-deep"
            id="field-logbook-heading"
          >
            {t("Field logbook")}
          </h2>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            {t("Keep your own observations and catch notes together.")}
          </p>
          <div className="mt-5 grid gap-2">
            <LogbookLink
              href="/observations"
              icon="observation"
              label={t("Field observations")}
              detail={t("Waste, hazards, and species sightings")}
            />
            <LogbookLink
              href="/catches"
              icon="catch"
              label={t("Catch & sales")}
              detail={t("Optional records, private to your account")}
            />
            <LogbookLink
              href="/offline"
              icon="offline"
              label={t("Offline workspace")}
              detail={t("Resume saved drafts on this device")}
            />
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand/15 bg-brand-soft/50 px-4 py-3 sm:px-5">
        <p className="text-sm leading-6 text-ink">
          {t(
            "Your submitted reports and exact locations stay private to you and authorized reviewers.",
          )}
        </p>
        <Link
          className={buttonClassName("quiet", "compact")}
          href="/dashboard#report-history-heading"
        >
          {t("View your report history")}
          <MvuviIcon aria-hidden="true" name="arrow" size={17} />
        </Link>
      </div>
    </div>
  );
}

function LogbookLink({
  href,
  icon,
  label,
  detail,
}: {
  href: string;
  icon: "observation" | "catch" | "offline";
  label: string;
  detail: string;
}) {
  return (
    <Link
      className="group flex min-h-[4.5rem] items-center gap-3 rounded-xl border border-transparent px-3 py-2 transition-colors hover:border-border hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
      href={href}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
        <MvuviIcon aria-hidden="true" name={icon} size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{label}</span>
        <span className="mt-0.5 block text-sm leading-5 text-ink-muted">
          {detail}
        </span>
      </span>
      <MvuviIcon
        aria-hidden="true"
        className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        name="arrow"
        size={18}
      />
    </Link>
  );
}
