"use client";

import { FisherLandingsCard } from "@/features/dashboard/fisher-landings-card";
import { CoastalBrief } from "@/features/dashboard/coastal-brief";
import { AssistedProfile } from "@/features/dashboard/assisted-profile";
import { useReporterLocale } from "@/features/locale/locale-provider";

// Fisher home, in the order a fisher needs it: my landings and money first,
// then sea conditions, then my details and how to get help.
export function ReporterHomeOverview() {
  const { t } = useReporterLocale();
  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-8">
      <header className="border-b border-border pb-5">
        <h1 className="text-3xl font-semibold leading-tight text-ink sm:text-4xl">
          {t("My fishing overview")}
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-7 text-ink-muted">
          {t("BMU-checked weights and your own sale and trip-cost notes.")}
        </p>
      </header>
      <FisherLandingsCard />
      <div id="coastal-conditions">
        <CoastalBrief compact />
      </div>
      <AssistedProfile />
      <section
        aria-labelledby="fisher-assistance-heading"
        className="rounded-lg border border-border bg-surface p-5 sm:p-6"
      >
        <h2
          className="text-lg font-semibold text-ink"
          id="fisher-assistance-heading"
        >
          {t("Help with your records")}
        </h2>
        <p className="mt-2 text-base leading-7 text-ink-muted">
          {t("Ask the Mvuvi team for assistance with a correction.")}
        </p>
        <p className="mt-2 text-base leading-7 text-ink-muted">
          {t(
            "Open a linked landing to save a generic assistance request. Assisted finance updates are not yet available; no message is sent.",
          )}
        </p>
      </section>
    </div>
  );
}
