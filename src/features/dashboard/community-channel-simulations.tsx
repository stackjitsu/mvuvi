"use client";

import Link from "next/link";
import { useState } from "react";
import { MvuviIcon } from "@/components/mvuvi-mark";
import { Button, buttonClassName } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { syntheticUssdPoints, syntheticWaterSamples } from "./sandbox-fixtures";

type UssdScreen = "menu" | "area" | "review" | "points" | "complete";
type SignalKind = "pollution" | "hazard";

const coastAreas = [
  { id: "mombasa", label: "Mombasa coast" },
  { id: "kilifi", label: "Kilifi coast" },
  { id: "kwale", label: "Kwale coast" },
  { id: "lamu", label: "Lamu coast" },
] as const;

export function CommunityChannelSimulations() {
  const { t } = useReporterLocale();

  return (
    <section aria-labelledby="community-channel-heading" className="space-y-5">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold text-brand-strong">
          {t("Concept simulation")}
        </p>
        <h2
          className="mt-1 text-2xl font-semibold tracking-tight text-ocean-deep sm:text-3xl"
          id="community-channel-heading"
        >
          {t("More ways to take part")}
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
          {t(
            "Try a feature-phone menu and a small fisheries monitoring station. Both are local demonstrations only; nothing is sent, measured, saved, or used to train a model.",
          )}
        </p>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <UssdSimulation />
        <FisheriesStationSimulation />
      </div>
    </section>
  );
}

export function UssdSimulation() {
  const { t } = useReporterLocale();
  const [screen, setScreen] = useState<UssdScreen>("menu");
  const [kind, setKind] = useState<SignalKind>("pollution");
  const [area, setArea] =
    useState<(typeof coastAreas)[number]["id"]>("mombasa");
  const selectedArea = coastAreas.find((option) => option.id === area)!;

  function startSignal(nextKind: SignalKind) {
    setKind(nextKind);
    setScreen("area");
  }

  return (
    <article
      aria-labelledby="ussd-simulation-heading"
      className="overflow-hidden rounded-2xl border border-border bg-surface"
      id="ussd-simulation"
    >
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
        <div>
          <p className="text-sm font-semibold text-brand-strong">
            {t("Feature-phone access")}
          </p>
          <h3
            className="mt-1 text-xl font-semibold tracking-tight text-ocean-deep"
            id="ussd-simulation-heading"
          >
            {t("USSD journey")}
          </h3>
        </div>
        <span className="rounded-full border border-signal/30 bg-sand px-3 py-1 text-xs font-bold text-signal">
          {t("SIMULATION")}
        </span>
      </div>

      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(12rem,0.85fr)_minmax(0,1.15fr)]">
        <div className="mx-auto w-full max-w-64 rounded-[2rem] border-[5px] border-ocean-deep bg-ocean-deep p-2 shadow-sm">
          <div className="flex min-h-[21rem] flex-col rounded-[1.35rem] bg-[#f4f8f5] p-4 text-ocean-deep">
            <div className="mb-3 flex items-center justify-between border-b border-border pb-2 text-[11px] font-semibold">
              <span>{t("Mvuvi coastal service")}</span>
              <span aria-hidden="true">USSD</span>
            </div>
            <div
              aria-label={t("USSD menu simulation")}
              aria-live="polite"
              className="flex flex-1 flex-col"
              role="region"
            >
              {screen === "menu" ? (
                <div>
                  <p className="text-sm font-bold">{t("Choose a service")}</p>
                  <div className="mt-3 grid gap-2">
                    <PhoneOption
                      number="1"
                      label={t("Report pollution")}
                      onClick={() => startSignal("pollution")}
                    />
                    <PhoneOption
                      number="2"
                      label={t("Report a hazard")}
                      onClick={() => startSignal("hazard")}
                    />
                    <PhoneOption
                      number="3"
                      label={t("Check demo points")}
                      onClick={() => setScreen("points")}
                    />
                  </div>
                  <p className="mt-4 text-xs leading-5 text-ink-muted">
                    {t("A short menu designed for a basic phone.")}
                  </p>
                </div>
              ) : screen === "points" ? (
                <div className="flex flex-1 flex-col">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    {t(syntheticUssdPoints.sourceLabel)}
                  </p>
                  <p className="mt-3 text-4xl font-bold tabular-nums text-brand-strong">
                    {syntheticUssdPoints.balance}
                  </p>
                  <p className="text-sm font-semibold">{t("demo points")}</p>
                  <p className="mt-3 text-xs leading-5 text-ink-muted">
                    {t(
                      "Fictional balance. No points are earned, stored, or redeemable.",
                    )}
                  </p>
                  <button
                    className="mt-auto min-h-11 text-left text-sm font-bold text-brand-strong underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
                    onClick={() => setScreen("menu")}
                    type="button"
                  >
                    0 · {t("Back to menu")}
                  </button>
                </div>
              ) : screen === "area" ? (
                <div className="flex flex-1 flex-col">
                  <p className="text-sm font-bold">
                    {t("Choose a broad coast area")}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-ink-muted">
                    {t("No exact GPS location is requested in this mock.")}
                  </p>
                  <label
                    className="mt-4 grid gap-2 text-xs font-semibold"
                    htmlFor="ussd-coast-area"
                  >
                    {t("Coast area")}
                    <select
                      className="min-h-11 rounded-lg border border-border bg-white px-2 text-sm"
                      id="ussd-coast-area"
                      onChange={(event) =>
                        setArea(event.currentTarget.value as typeof area)
                      }
                      value={area}
                    >
                      {coastAreas.map((option) => (
                        <option key={option.id} value={option.id}>
                          {t(option.label)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="mt-auto min-h-11 text-left text-sm font-bold text-brand-strong underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
                    onClick={() => setScreen("review")}
                    type="button"
                  >
                    1 · {t("Continue")}
                  </button>
                </div>
              ) : screen === "review" ? (
                <div className="flex flex-1 flex-col">
                  <p className="text-sm font-bold">{t("Review demo signal")}</p>
                  <dl className="mt-3 grid gap-2 text-xs">
                    <div>
                      <dt className="font-semibold text-ink-muted">
                        {t("Observation type")}
                      </dt>
                      <dd className="mt-0.5 font-semibold">
                        {t(kind === "pollution" ? "Pollution" : "Hazard")}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">
                        {t("Coast area")}
                      </dt>
                      <dd className="mt-0.5 font-semibold">
                        {t(selectedArea.label)}
                      </dd>
                    </div>
                  </dl>
                  <button
                    className="mt-auto min-h-11 text-left text-sm font-bold text-brand-strong underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
                    onClick={() => setScreen("complete")}
                    type="button"
                  >
                    1 · {t("Finish simulation")}
                  </button>
                </div>
              ) : (
                <div className="flex flex-1 flex-col">
                  <p className="text-sm font-bold">{t("Demo complete")}</p>
                  <p className="mt-3 text-xs leading-5 text-ink-muted">
                    {t(
                      "Nothing was transmitted or saved. No Mvuvi report or reward was created.",
                    )}
                  </p>
                  <button
                    className="mt-auto min-h-11 text-left text-sm font-bold text-brand-strong underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
                    onClick={() => setScreen("menu")}
                    type="button"
                  >
                    0 · {t("Start again")}
                  </button>
                </div>
              )}
            </div>
            <div className="mt-3 border-t border-border pt-2 text-[10px] text-ink-muted">
              DEMO · {t("illustrative menu only")}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-signal/25 bg-sand/50 p-4">
            <p className="text-sm font-bold text-ink">
              {t("Not connected to a mobile network")}
            </p>
            <p className="mt-1 text-sm leading-6 text-ink-muted">
              {t(
                "This is a local menu mock. It does not send a USSD request, submit a report, or award points.",
              )}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-canvas p-4">
            <p className="text-sm font-bold text-ink">
              {t("Important reporting boundary")}
            </p>
            <p className="mt-1 text-sm leading-6 text-ink-muted">
              {t(
                "The current waste-report flow requires a photo. A photo-free USSD signal would need a separate product and evidence policy; this demo does not change that requirement.",
              )}
            </p>
          </div>
          <Link
            className={`${buttonClassName("quiet", "compact")} mt-auto self-start`}
            href="/rewards"
          >
            {t("Open the separate rewards demo")}
            <MvuviIcon aria-hidden="true" name="arrow" size={16} />
          </Link>
          <Button
            className="self-start"
            onClick={() => setScreen("menu")}
            size="compact"
            variant="secondary"
          >
            {t("Reset simulation")}
          </Button>
        </div>
      </div>
    </article>
  );
}

function PhoneOption({
  number,
  label,
  onClick,
}: {
  number: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className="flex min-h-10 items-center gap-2 rounded-lg border border-border bg-white px-2 text-left text-xs font-semibold hover:border-brand focus-visible:outline-2 focus-visible:outline-focus"
      onClick={onClick}
      type="button"
    >
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-strong">
        {number}
      </span>
      <span>{label}</span>
    </button>
  );
}

export function FisheriesStationSimulation() {
  const { t } = useReporterLocale();
  const [speciesName, setSpeciesName] = useState("");
  const [speciesSaved, setSpeciesSaved] = useState(false);
  const [sampleRecorded, setSampleRecorded] = useState(false);
  const [sampleCycle, setSampleCycle] = useState(0);
  const sample =
    syntheticWaterSamples[sampleCycle % syntheticWaterSamples.length]!;

  return (
    <article
      aria-labelledby="fisheries-station-heading"
      className="overflow-hidden rounded-2xl border border-border bg-surface"
      id="fisheries-water-station"
    >
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
        <div>
          <p className="text-sm font-semibold text-brand-strong">
            {t("Fisheries concept")}
          </p>
          <h3
            className="mt-1 text-xl font-semibold tracking-tight text-ocean-deep"
            id="fisheries-station-heading"
          >
            {t("Water and species station")}
          </h3>
        </div>
        <span className="rounded-full border border-signal/30 bg-sand px-3 py-1 text-xs font-bold text-signal">
          {t("SIMULATION")}
        </span>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div className="rounded-xl border-2 border-signal/25 bg-sand/45 p-4">
          <p className="text-sm font-bold text-ink">
            {t("Synthetic sample · not a measurement")}
          </p>
          <p className="mt-1 text-sm leading-6 text-ink-muted">
            {t(
              "These illustrative values come from a UI fixture. No sensor or water-quality API is connected; do not use them to judge water safety.",
            )}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {sample.readings.map((reading) => (
              <div className="rounded-lg bg-white/80 p-3" key={reading.label}>
                <dt className="text-xs font-medium leading-4 text-ink-muted">
                  {t(reading.label)}
                </dt>
                <dd className="mt-2 text-lg font-semibold tabular-nums text-ocean-deep">
                  {reading.value}{" "}
                  {reading.unit ? (
                    <span className="text-xs font-medium">{reading.unit}</span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-ink-muted">
                {t(sample.sourceLabel)} ·{" "}
                {t("Demo cycle {count}", { count: sampleCycle + 1 })}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    setSampleCycle((cycle) => cycle + 1);
                    setSampleRecorded(false);
                  }}
                  size="compact"
                  variant="secondary"
                >
                  {t("Generate next synthetic reading")}
                </Button>
                <Button
                  onClick={() => setSampleRecorded((value) => !value)}
                  size="compact"
                  variant="secondary"
                >
                  {sampleRecorded
                    ? t("Clear local sample")
                    : t("Record sample in simulation")}
                </Button>
              </div>
            </div>
          </div>
          {sampleRecorded ? (
            <p
              className="mt-3 text-sm font-semibold text-brand-strong"
              role="status"
            >
              {t("Demo state only. This sample was not stored or sent.")}
            </p>
          ) : null}
        </div>

        <div>
          <h4 className="font-semibold text-ink">
            {t("Species note · local demo only")}
          </h4>
          <p className="mt-1 text-sm leading-6 text-ink-muted">
            {t(
              "Try a locally used name. This note stays in this page and is not saved, sent to a model, or used for training.",
            )}
          </p>
          <form
            className="mt-3 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!speciesName.trim()) return;
              setSpeciesSaved(true);
            }}
          >
            <label className="sr-only" htmlFor="simulated-species-name">
              {t("Common/local name")}
            </label>
            <input
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-white px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-focus"
              id="simulated-species-name"
              onChange={(event) => {
                setSpeciesName(event.currentTarget.value);
                setSpeciesSaved(false);
              }}
              placeholder={t("Enter a local species name")}
              value={speciesName}
            />
            <Button disabled={!speciesName.trim()} size="compact" type="submit">
              {t("Try note")}
            </Button>
          </form>
          {speciesSaved ? (
            <p
              className="mt-2 text-sm font-semibold text-brand-strong"
              role="status"
            >
              {t(
                "Local demo note added; it will clear when you leave or reload.",
              )}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-border bg-canvas p-4">
          <p className="text-sm font-bold text-ink">
            {t("What a real monitoring flow would need")}
          </p>
          <p className="mt-1 text-sm leading-6 text-ink-muted">
            {t(
              "A selected, permitted data source; calibrated measurements; collection time and broad area; and consent before any species record could be considered for model research.",
            )}
          </p>
          <p className="mt-2 text-xs font-semibold text-ink-muted">
            {t(
              "No safety threshold, live API, sensor, or model training is connected.",
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <Link
            className={buttonClassName("secondary", "compact")}
            href="/observations"
          >
            {t("Open real field observations")}
          </Link>
          <Link className={buttonClassName("quiet", "compact")} href="/catches">
            {t("Open personal catch log")}
          </Link>
        </div>
      </div>
    </article>
  );
}
