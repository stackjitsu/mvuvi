"use client";

import Link from "next/link";
import { FisherLandingsCard } from "@/features/dashboard/fisher-landings-card";
import { FisherProfileCard } from "@/features/dashboard/fisher-profile-card";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReporterHomeOverview() {
  const { t } = useReporterLocale();
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-4">
      <header className="rounded-[1.75rem] bg-ocean-deep p-6 text-white shadow-[0_18px_55px_rgba(10,60,75,0.17)] sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-seafoam">
          {t("For Kenya’s coastal fishers")}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("My fishing dashboard")}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
          {t(
            "See the landings your BMU has linked to you, update sale and trip costs, and keep your fisher details together.",
          )}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-seafoam px-5 font-semibold text-ocean-deep hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            href="#fisher-landings-heading"
          >
            {t("Check my landings and money")}
          </Link>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/35 px-5 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            href="/catches"
          >
            {t("Add a personal catch note")}
          </Link>
        </div>
      </header>
      <FisherLandingsCard />
      <FisherProfileCard />
    </div>
  );
}
