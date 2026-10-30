"use client";

import Link from "next/link";
import { useState } from "react";
import { MvuviIcon, type MvuviIconName } from "@/components/mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import {
  syntheticHotspotSample,
  syntheticMarineSample,
  syntheticTrendSample,
} from "./sandbox-fixtures";
import { CommunityChannelSimulations } from "./community-channel-simulations";

type Readiness =
  | "Available in prototype"
  | "Beta suggestion"
  | "Demo only"
  | "Reviewer-only"
  | "Not connected";

type Module = {
  title: MessageKey;
  description: MessageKey;
  readiness: Readiness;
  icon: MvuviIconName;
  href?: string;
  linkLabel?: MessageKey;
};

const currentModules: Module[] = [
  {
    title: "Waste reporting",
    description:
      "Submit a private waste photo report and follow its AI suggestion separately from human review.",
    readiness: "Available in prototype",
    icon: "plus",
    href: "/reports/new",
    linkLabel: "Start a report",
  },
  {
    title: "Environmental observations",
    description:
      "Privately record pollution, a species sighting, a hazard, or another observation.",
    readiness: "Available in prototype",
    icon: "observation",
    href: "/observations",
    linkLabel: "Open observations",
  },
  {
    title: "Catch and sales records",
    description:
      "Keep optional personal records. Analysis and market-price feeds are not connected.",
    readiness: "Available in prototype",
    icon: "catch",
    href: "/catches",
    linkLabel: "Open catch log",
  },
  {
    title: "Fish species demo",
    description:
      "Try a separate whole-image demo. It is not validated for schools or mixed catches.",
    readiness: "Demo only",
    icon: "observation",
    href: "/species-demo",
    linkLabel: "Open species demo",
  },
  {
    title: "Same-photo model demo",
    description:
      "Compare separate waste and fish suggestions. The photo and results are not saved.",
    readiness: "Demo only",
    icon: "reports",
    href: "/image-analysis-demo",
    linkLabel: "Open two-model demo",
  },
  {
    title: "Rewards sandbox",
    description:
      "Illustrative only: rewards are not earned, funded, redeemable, or linked to fishing volume.",
    readiness: "Demo only",
    icon: "shield",
    href: "/rewards",
    linkLabel: "Open rewards demo",
  },
];

const futureModules: Module[] = [
  {
    title: "Weather and marine safety",
    description:
      "A synthetic example is shown below for contract discussion. No live forecast or safety alert is connected; check official local guidance.",
    readiness: "Demo only",
    icon: "observation",
    href: "#weather-partner-contract",
    linkLabel: "Review data-exchange draft",
  },
  {
    title: "Environmental GIS and hotspots",
    description:
      "The reporter-facing preview below uses only synthetic fixtures. The real aggregate issue map remains a separate reviewer-only feature.",
    readiness: "Demo only",
    icon: "reports",
    href: "#synthetic-community-trends",
    linkLabel: "View synthetic community preview",
  },
  {
    title: "Fisheries trends and resource signals",
    description:
      "Catch records are not yet effort-normalized or aggregated. The prototype makes no overfishing determination.",
    readiness: "Not connected",
    icon: "catch",
  },
  {
    title: "Satellite and IoT context",
    description:
      "No satellite, Earth Engine, weather API, or IoT feed is connected to this prototype.",
    readiness: "Not connected",
    icon: "observation",
  },
  {
    title: "Feature-phone reporting",
    description:
      "The interactive menu below is a demonstration only; no mobile network, real report, or points are connected.",
    readiness: "Demo only",
    icon: "reports",
    href: "#ussd-simulation",
    linkLabel: "Try USSD simulation",
  },
  {
    title: "Fisheries and water observations",
    description:
      "A local simulation for species notes and illustrative water readings. No sensor or quality API is connected.",
    readiness: "Demo only",
    icon: "catch",
    href: "#fisheries-water-station",
    linkLabel: "Open station simulation",
  },
  {
    title: "Institutional partner response",
    description:
      "A reviewer-only local simulator uses an invented case. There is no real agency account, case routing, notification, cleanup, or partner agreement.",
    readiness: "Demo only",
    icon: "shield",
  },
];

const workflow: {
  title: MessageKey;
  description: MessageKey;
  readiness: Readiness;
}[] = [
  {
    title: "Report an observation",
    description:
      "Private reporter routes accept waste reports and field observations.",
    readiness: "Available in prototype",
  },
  {
    title: "AI classification suggestion",
    description:
      "Waste inference is asynchronous; the separate fish photo tools are demos.",
    readiness: "Beta suggestion",
  },
  {
    title: "Location analysis",
    description:
      "Private aggregation and environmental correlation rules are not connected.",
    readiness: "Not connected",
  },
  {
    title: "Severity and trend assessment",
    description:
      "No automated severity assessment or effort-normalized trend analysis is available.",
    readiness: "Not connected",
  },
  {
    title: "Hotspot detection",
    description:
      "A synthetic preview demonstrates aggregation and suppression; the real issue map is reviewer-only and is not a public hotspot feed.",
    readiness: "Demo only",
  },
  {
    title: "Human review",
    description:
      "Authorized reviewers make separate auditable decisions; verification is not resolution.",
    readiness: "Reviewer-only",
  },
  {
    title: "Potential partner response",
    description:
      "The reviewer workspace has a local-only agency/partner simulation; real handoff needs approved organizations, permissions, and response states.",
    readiness: "Demo only",
  },
];

export function BlueEconomySandbox() {
  const { t } = useReporterLocale();

  return (
    <section className="space-y-10" aria-labelledby="sandbox-heading">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--color-brand-strong)]">
          {t("Concept preview")}
        </p>
        <h1
          className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
          id="sandbox-heading"
        >
          {t("Blue Economy sandbox")}
        </h1>
        <p className="mt-3 text-base leading-7 text-[var(--color-ink-muted)]">
          {t(
            "See what the prototype supports today and what needs an approved future integration.",
          )}
        </p>
      </header>

      <aside className="border-l-4 border-[var(--color-signal)] bg-surface px-5 py-4">
        <h2 className="font-semibold text-ink">{t("Sandbox boundary")}</h2>
        <p className="mt-1 text-sm leading-6 text-[var(--color-ink-muted)]">
          {t(
            "Weather, community, USSD, points, and fisheries examples here are simulations only. They make no network requests, use no real user data, create no real records or rewards, and provide no safety guidance.",
          )}
        </p>
      </aside>

      <section aria-labelledby="current-modules-heading">
        <div className="mb-4">
          <h2
            className="text-xl font-semibold tracking-tight text-ink"
            id="current-modules-heading"
          >
            {t("Connected prototype workflows")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-[var(--color-ink-muted)]">
            {t(
              "These links open the existing authenticated app workflows. Available in the prototype does not mean hosted or production accepted.",
            )}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {currentModules.map((module) => (
            <ModuleCard key={module.title} module={module} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="future-modules-heading">
        <div className="mb-4">
          <h2
            className="text-xl font-semibold tracking-tight text-ink"
            id="future-modules-heading"
          >
            {t("Future integration points")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-[var(--color-ink-muted)]">
            {t(
              "Demo-only previews are labeled below; they do not mean that an external provider, partner, or live data feed is connected.",
            )}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {futureModules.map((module) => (
            <ModuleCard key={module.title} module={module} />
          ))}
        </ul>
      </section>

      <CommunityChannelSimulations />
      <MarineWeatherContractPreview />
      <SyntheticCommunityPreview />

      <section aria-labelledby="workflow-heading">
        <h2
          className="text-xl font-semibold tracking-tight text-ink"
          id="workflow-heading"
        >
          {t("Concept workflow")}
        </h2>
        <WorkflowWalkthrough steps={workflow} />
      </section>
    </section>
  );
}

function MarineWeatherContractPreview() {
  const { t } = useReporterLocale();

  return (
    <section
      aria-labelledby="weather-contract-heading"
      className="space-y-5"
      id="weather-partner-contract"
    >
      <div className="rounded-lg border-2 border-amber-500 bg-amber-50 p-5 text-amber-950 sm:p-6">
        <p className="font-bold uppercase tracking-wide">
          {t("SIMULATION ONLY — NOT A FORECAST")}
        </p>
        <h2
          className="mt-2 text-xl font-semibold"
          id="weather-contract-heading"
        >
          {t("Weather and sea conditions")}
        </h2>
        <p className="mt-2 text-sm leading-6">
          {t(
            "These invented values only demonstrate fields for a future partner feed. They are not current, historical, or official conditions and must never be used to decide whether it is safe to go to sea.",
          )}
        </p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SampleValue
            label="Forecast area"
            value={syntheticMarineSample.areaLabel}
          />
          <SampleValue
            label="Wind speed"
            value={`${syntheticMarineSample.windSpeedKnots} kn (sample)`}
          />
          <SampleValue
            label="Wave height"
            value={`${syntheticMarineSample.waveHeightMeters} m (sample)`}
          />
          <SampleValue
            label="Illustrative validity window"
            value={syntheticMarineSample.validityLabel}
          />
        </dl>
        <p className="mt-4 text-xs font-semibold">
          {t(syntheticMarineSample.sourceLabel)}
        </p>
      </div>

      <PartnerDataExchangePreview />
    </section>
  );
}

function SampleValue({ label, value }: { label: MessageKey; value: string }) {
  const { t } = useReporterLocale();
  return (
    <div className="rounded-md border border-amber-700/30 bg-white/70 p-3">
      <dt className="text-xs font-semibold uppercase tracking-wide">
        {t(label)}
      </dt>
      <dd className="mt-1 font-semibold">{t(value as MessageKey)}</dd>
    </div>
  );
}

function PartnerDataExchangePreview() {
  const { t } = useReporterLocale();
  return (
    <section
      aria-labelledby="exchange-draft-heading"
      className="rounded-lg border border-border bg-surface p-5 sm:p-6"
    >
      <p className="text-sm font-bold uppercase tracking-wide text-[var(--color-brand-strong)]">
        {t("Discussion draft — not an agreement")}
      </p>
      <h2
        className="mt-2 text-xl font-semibold tracking-tight text-ink"
        id="exchange-draft-heading"
      >
        {t("Two-way partner data exchange")}
      </h2>
      <p className="mt-2 text-sm leading-6 text-[var(--color-ink-muted)]">
        {t(
          "The intended idea is that Mvuvi shares agreed, privacy-screened information and a partner returns useful information or an explicit response status. No partner or exchange is approved yet.",
        )}
      </p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="font-semibold text-ink">
            {t("What Mvuvi could provide (only if approved)")}
          </h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-[var(--color-ink-muted)]">
            <li>{t("Privacy-screened aggregate report trends")}</li>
            <li>{t("Human review state kept separate from AI suggestions")}</li>
            <li>
              {t(
                "Voluntary fisher records only under agreed consent and use rules",
              )}
            </li>
          </ul>
        </div>
        <div>
          <h3 className="font-semibold text-ink">
            {t("What a partner could return (only if agreed)")}
          </h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-[var(--color-ink-muted)]">
            <li>
              {t("Attributed marine forecast with issue and validity times")}
            </li>
            <li>
              {t("Source, units, coverage, update cadence, and stale status")}
            </li>
            <li>
              {t("Acknowledgement or response status with a defined meaning")}
            </li>
          </ul>
        </div>
      </div>
      <p className="mt-5 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
        {t(
          "Open decisions: partner identity, permitted data fields and use, privacy/consent, delivery method, attribution, update schedule, and response expectations. No exact fisher locations or identities are included by default.",
        )}
      </p>
    </section>
  );
}

function SyntheticCommunityPreview() {
  const { t } = useReporterLocale();
  return (
    <section
      aria-labelledby="synthetic-community-heading"
      className="rounded-lg border border-border bg-surface p-5 sm:p-6"
      id="synthetic-community-trends"
    >
      <p className="font-bold uppercase tracking-wide text-sky-900">
        {t("SYNTHETIC COMMUNITY DATA — NOT REAL REPORTS")}
      </p>
      <h2
        className="mt-2 text-xl font-semibold tracking-tight text-ink"
        id="synthetic-community-heading"
      >
        {t("Community trends and hotspot simulation")}
      </h2>
      <p className="mt-2 text-sm leading-6 text-[var(--color-ink-muted)]">
        {t(
          "This local-only fixture illustrates submission-volume trends and privacy suppression. It uses no real reports, accounts, locations, or database; real multi-account testing still needs an approved test environment.",
        )}
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {syntheticTrendSample.map((period) => (
          <article
            className="rounded-md border border-border p-4"
            key={period.period}
          >
            <h3 className="font-semibold text-ink">{t(period.period)}</h3>
            <SyntheticCount
              label="Waste report submissions"
              value={period.wasteSubmissions}
              maximum={11}
            />
            <SyntheticCount
              label="Field observations"
              value={period.fieldObservations}
              maximum={8}
            />
          </article>
        ))}
      </div>
      <p className="mt-4 text-sm leading-6 text-[var(--color-ink-muted)]">
        {t(
          "Counts represent submitted records in this fixture, not pollution prevalence, cleanup outcomes, fishing effort, fish stocks, or causation.",
        )}
      </p>
      <div className="mt-5">
        <h3 className="font-semibold text-ink">
          {t("Synthetic hotspot cells")}
        </h3>
        <ul className="mt-2 grid gap-3 sm:grid-cols-2">
          {syntheticHotspotSample.map((cell) => (
            <li
              className="rounded-md border border-border bg-surface-muted p-4"
              key={cell.cellLabel}
            >
              <p className="font-semibold text-ink">{t(cell.cellLabel)}</p>
              {cell.suppressed ? (
                <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                  {t("Suppressed — below the minimum-contributor threshold")}
                </p>
              ) : (
                <div className="mt-1 text-sm leading-6 text-[var(--color-ink-muted)]">
                  <p>
                    {t("{count} synthetic submissions", {
                      count: cell.reportCount ?? 0,
                    })}
                  </p>
                  {cell.contributorBand ? (
                    <p>{t(cell.contributorBand)}</p>
                  ) : null}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function SyntheticCount({
  label,
  value,
  maximum,
}: {
  label: MessageKey;
  value: number;
  maximum: number;
}) {
  const { t } = useReporterLocale();
  const barWidth = `${Math.max(0, Math.min(100, (value / maximum) * 100))}%`;

  return (
    <div className="mt-3">
      <div className="flex justify-between gap-2 text-sm">
        <span className="text-[var(--color-ink-muted)]">{t(label)}</span>
        <strong className="tabular-nums text-ink">{value}</strong>
      </div>
      <div aria-hidden="true" className="mt-1 h-2 rounded bg-surface-muted">
        <span
          className="block h-full rounded bg-[var(--color-brand)]"
          style={{ width: barWidth }}
        />
      </div>
    </div>
  );
}

function WorkflowWalkthrough({ steps }: { steps: typeof workflow }) {
  const { t } = useReporterLocale();
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStep = steps[activeIndex];

  return (
    <div className="mt-4">
      <div className="border border-border bg-surface p-5 sm:p-6">
        <p className="text-sm font-semibold text-[var(--color-brand-strong)]">
          {t("Synthetic workflow walkthrough")}
        </p>
        <p className="mt-1 text-sm leading-6 text-[var(--color-ink-muted)]">
          {t(
            "This is a local UI simulation only. It sends no requests, creates no records, uses no real location or weather data, and does not contact a partner.",
          )}
        </p>
        <div
          aria-atomic="true"
          aria-live="polite"
          className="mt-5 rounded-lg bg-surface-muted p-4"
          role="status"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {t("Step {current} of {total}", {
              current: activeIndex + 1,
              total: steps.length,
            })}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold text-ink">
              {t(activeStep.title)}
            </h3>
            <ReadinessBadge readiness={activeStep.readiness} />
          </div>
          <p className="mt-2 text-sm leading-6 text-[var(--color-ink-muted)]">
            {t(activeStep.description)}
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="min-h-11 rounded border border-border bg-surface px-4 py-2 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
            disabled={activeIndex === 0}
            onClick={() => setActiveIndex((index) => Math.max(0, index - 1))}
            type="button"
          >
            {t("Previous stage")}
          </button>
          <button
            className="min-h-11 rounded bg-[var(--color-brand)] px-4 py-2 font-semibold text-white hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
            disabled={activeIndex === steps.length - 1}
            onClick={() =>
              setActiveIndex((index) => Math.min(steps.length - 1, index + 1))
            }
            type="button"
          >
            {t("Next stage")}
          </button>
          <button
            className="min-h-11 rounded border border-border bg-surface px-4 py-2 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            onClick={() => setActiveIndex(0)}
            type="button"
          >
            {t("Reset walkthrough")}
          </button>
        </div>
      </div>

      <ol
        aria-label={t("Concept workflow stages")}
        className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4"
      >
        {steps.map((step, index) => (
          <li key={step.title}>
            <button
              aria-pressed={index === activeIndex}
              className={`flex min-h-12 w-full items-center justify-between gap-3 rounded border px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                index === activeIndex
                  ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)] font-semibold text-ink"
                  : "border-border bg-surface text-ink-muted hover:bg-surface-muted"
              }`}
              onClick={() => setActiveIndex(index)}
              type="button"
            >
              <span>
                <span className="mr-2 tabular-nums">{index + 1}.</span>
                {t(step.title)}
              </span>
              <ReadinessBadge readiness={step.readiness} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ModuleCard({ module }: { module: Module }) {
  const { t } = useReporterLocale();
  const content = (
    <>
      <div className="flex items-start justify-between gap-4">
        <MvuviIcon
          className="shrink-0 text-[var(--color-brand-strong)]"
          name={module.icon}
          size={24}
        />
        <ReadinessBadge readiness={module.readiness} />
      </div>
      <h3 className="mt-4 font-semibold leading-6 text-ink">
        {t(module.title)}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-[var(--color-ink-muted)]">
        {t(module.description)}
      </p>
      {module.linkLabel ? (
        <span className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-brand-strong)] underline underline-offset-2">
          {t(module.linkLabel)} <span aria-hidden="true">→</span>
        </span>
      ) : null}
    </>
  );

  return (
    <li className="h-full">
      {module.href ? (
        <Link
          className="group flex h-full min-h-52 flex-col rounded-lg border border-border bg-surface p-5 transition-colors hover:border-[var(--color-brand)] hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          href={module.href}
        >
          {content}
        </Link>
      ) : (
        <article className="flex h-full min-h-52 flex-col rounded-lg border border-border bg-surface p-5">
          {content}
        </article>
      )}
    </li>
  );
}

function ReadinessBadge({ readiness }: { readiness: Readiness }) {
  const { t } = useReporterLocale();
  const style =
    readiness === "Available in prototype"
      ? "bg-emerald-50 text-emerald-900"
      : readiness === "Beta suggestion"
        ? "bg-amber-50 text-amber-950"
        : readiness === "Demo only"
          ? "bg-sky-50 text-sky-900"
          : readiness === "Reviewer-only"
            ? "bg-slate-100 text-slate-800"
            : "bg-surface-muted text-ink-muted";

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>
      {t(readiness)}
    </span>
  );
}
