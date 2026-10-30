"use client";

import { useState } from "react";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { AgencyResponseSandbox } from "@/features/reviews/agency-response-sandbox";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import { CommunityGisDemo } from "./community-gis-demo";
import {
  FisheriesStationSimulation,
  UssdSimulation,
} from "@/features/dashboard/community-channel-simulations";

type DemoPanel = "ussd" | "station" | "agency" | "gis";

const panels: { id: DemoPanel; title: MessageKey }[] = [
  { id: "ussd", title: "Feature-phone USSD" },
  { id: "station", title: "Fisheries station" },
  { id: "agency", title: "Agency workload" },
  { id: "gis", title: "GIS layer explorer" },
];

export function JudgeDemoHub() {
  const { t } = useReporterLocale();
  const [activePanel, setActivePanel] = useState<DemoPanel>("ussd");
  const trustBadges: MessageKey[] = [
    "NO SIGN-IN",
    "LOCAL ONLY",
    "RESET ANYTIME",
  ];

  return (
    <main className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl space-y-7">
        <div className="flex justify-end">
          <LocaleSwitcher />
        </div>
        <header className="rounded-[1.75rem] bg-ocean-deep p-6 text-white shadow-sm sm:p-9">
          <p className="text-sm font-semibold uppercase tracking-wide text-seafoam">
            {t("Open interactive demo")}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("Mvuvi field-to-response demo")}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-7 text-white/85">
            {t(
              "Choose a station and try the workflow yourself. Every case, reading, menu response, and map layer here is a local fictional demo; nothing is submitted or sent to a service.",
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
            {trustBadges.map((label) => (
              <span
                className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5"
                key={label}
              >
                {t(label)}
              </span>
            ))}
          </div>
        </header>

        <nav
          aria-label={t("Choose a demo station")}
          className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-surface p-2 sm:grid-cols-4"
          onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            const currentIndex = panels.findIndex(
              (panel) => panel.id === activePanel,
            );
            const direction = event.key === "ArrowRight" ? 1 : -1;
            const nextPanel =
              panels[
                (currentIndex + direction + panels.length) % panels.length
              ]!;
            setActivePanel(nextPanel.id);
            document.getElementById(`judge-demo-tab-${nextPanel.id}`)?.focus();
          }}
          role="tablist"
        >
          {panels.map((panel) => (
            <button
              aria-controls="judge-demo-panel"
              aria-selected={activePanel === panel.id}
              className={`min-h-12 rounded-xl px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                activePanel === panel.id
                  ? "bg-ocean-deep text-white"
                  : "text-ink hover:bg-canvas"
              }`}
              id={`judge-demo-tab-${panel.id}`}
              key={panel.id}
              onClick={() => setActivePanel(panel.id)}
              role="tab"
              tabIndex={activePanel === panel.id ? 0 : -1}
              type="button"
            >
              {t(panel.title)}
            </button>
          ))}
        </nav>

        <section
          aria-labelledby={`judge-demo-tab-${activePanel}`}
          className="min-h-[28rem]"
          id="judge-demo-panel"
          role="tabpanel"
          tabIndex={0}
        >
          {activePanel === "ussd" ? (
            <UssdSimulation />
          ) : activePanel === "station" ? (
            <FisheriesStationSimulation />
          ) : activePanel === "agency" ? (
            <AgencyResponseSandbox audience="public-demo" />
          ) : (
            <CommunityGisDemo />
          )}
        </section>

        <p className="border-l-4 border-signal bg-sand/60 px-4 py-3 text-sm leading-6 text-ink">
          {t(
            "Prototype boundary: this page does not contact mobile networks, sensors, government offices, satellite providers, or the Mvuvi database. The satellite layer is not connected; no imagery is simulated as real.",
          )}
        </p>
      </div>
    </main>
  );
}
