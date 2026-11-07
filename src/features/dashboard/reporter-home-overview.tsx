"use client";

import { MotionReveal } from "@/components/ui/motion-reveal";
import { FisherLandingsCard } from "@/features/dashboard/fisher-landings-card";
import { CoastalBrief } from "@/features/dashboard/coastal-brief";
import { AssistedProfile } from "@/features/dashboard/assisted-profile";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReporterHomeOverview() {
  const { t } = useReporterLocale();
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8">
      <MotionReveal>
        <header className="border-b border-border pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-strong">
            {t("For Kenya’s coastal fishers")}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ocean-deep sm:text-4xl">
            {t("My fishing overview")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
            {t("BMU-checked weights and your own sale and trip-cost notes.")}
          </p>
        </header>
      </MotionReveal>
      <MotionReveal delay={0.05}>
        <FisherLandingsCard />
      </MotionReveal>
      <div id="coastal-conditions">
        <CoastalBrief compact />
      </div>
      <AssistedProfile />
      <section
        aria-labelledby="fisher-assistance-heading"
        className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
      >
        <h2
          className="text-lg font-semibold tracking-tight text-ocean-deep"
          id="fisher-assistance-heading"
        >
          {t("Help with your records")}
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          {t("Ask the Mvuvi team for assistance with a correction.")}
        </p>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          {t(
            "Open a linked landing to save a generic assistance request. Assisted finance updates are not yet available; no message is sent.",
          )}
        </p>
      </section>
    </div>
  );
}
