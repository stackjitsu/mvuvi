"use client";

import { useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

type Organization =
  | "County environment desk (simulation)"
  | "Public agency desk (simulation)"
  | "Conservation partner (simulation)";
type ResponseAction =
  | "Plan a shoreline inspection"
  | "Refer to another partner"
  | "Monitor and follow up";
type ScenarioStatus = "awaiting" | "acknowledged" | "inProgress" | "complete";
type DemoCase = (typeof demoCases)[number];
type SimulatedEvent =
  | { type: "acknowledged"; caseId: string; organization: Organization }
  | {
      type: "action";
      caseId: string;
      organization: Organization;
      action: ResponseAction;
    }
  | { type: "complete"; caseId: string };

const demoCases = [
  {
    id: "SIM-CASE-001",
    title: "Shoreline debris assessment",
    area: "Fictional coast sector A",
    kind: "Waste observation (synthetic)",
    summary:
      "Illustrative report summary. No real photo, report, coordinates, or person is attached.",
    review: "Human review is simulated for this case only.",
  },
  {
    id: "SIM-CASE-002",
    title: "Drainage outlet follow-up",
    area: "Fictional coast sector B",
    kind: "Environmental observation (synthetic)",
    summary:
      "Invented follow-up example for testing a referral workflow. No agency has received it.",
    review: "No environmental incident has been verified.",
  },
  {
    id: "SIM-CASE-003",
    title: "Fishing-gear collection check",
    area: "Fictional coast sector C",
    kind: "Community observation (synthetic)",
    summary:
      "Fictional scenario for demonstrating a monitor-and-follow-up action.",
    review: "No catch or species data is included.",
  },
] as const;

const organizations: Organization[] = [
  "County environment desk (simulation)",
  "Public agency desk (simulation)",
  "Conservation partner (simulation)",
];
const responseActions: ResponseAction[] = [
  "Plan a shoreline inspection",
  "Refer to another partner",
  "Monitor and follow up",
];
const statusMessages: Record<ScenarioStatus, MessageKey> = {
  awaiting: "Awaiting simulated acknowledgement",
  acknowledged: "Simulated acknowledgement received",
  inProgress: "Simulated response in progress",
  complete: "Simulated response recorded",
};

function initialStatuses(): Record<string, ScenarioStatus> {
  return Object.fromEntries(demoCases.map((item) => [item.id, "awaiting"]));
}

export function AgencyResponseSandbox({
  audience = "reviewer",
}: {
  audience?: "reviewer" | "public-demo";
}) {
  const { t } = useReporterLocale();
  const [selectedCaseId, setSelectedCaseId] = useState<string>(demoCases[0].id);
  const [organization, setOrganization] = useState<Organization>(
    organizations[0],
  );
  const [responseAction, setResponseAction] = useState<ResponseAction>(
    responseActions[0],
  );
  const [statuses, setStatuses] = useState(initialStatuses);
  const [events, setEvents] = useState<SimulatedEvent[]>([]);
  const selectedCase = demoCases.find(
    (item) => item.id === selectedCaseId,
  ) as DemoCase;
  const status = statuses[selectedCaseId] ?? "awaiting";
  const awaitingCount = Object.values(statuses).filter(
    (item) => item === "awaiting",
  ).length;
  const activeCount = Object.values(statuses).filter(
    (item) => item === "acknowledged" || item === "inProgress",
  ).length;
  const completedCount = Object.values(statuses).filter(
    (item) => item === "complete",
  ).length;
  const selectedEvents = events.filter(
    (event) => event.caseId === selectedCaseId,
  );

  function setSelectedStatus(next: ScenarioStatus) {
    setStatuses((current) => ({ ...current, [selectedCaseId]: next }));
  }

  function reset() {
    setSelectedCaseId(demoCases[0].id);
    setOrganization(organizations[0]);
    setResponseAction(responseActions[0]);
    setStatuses(initialStatuses());
    setEvents([]);
  }

  return (
    <div className="space-y-7" aria-labelledby="agency-demo-heading">
      <header className="max-w-3xl">
        <p className="text-sm font-medium text-[var(--color-ink-muted)]">
          {audience === "public-demo"
            ? t("Interactive demo station")
            : t("Reviewer workspace")}
        </p>
        <h1
          className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          id="agency-demo-heading"
        >
          {audience === "public-demo"
            ? t("Agency and government workload")
            : t("Agency response sandbox")}
        </h1>
        <p className="mt-3 leading-7 text-[var(--color-ink-muted)]">
          {t(
            "Try a local queue, triage a fictional case, and walk it through acknowledgement, action, and closure. This is not connected to a government office or partner.",
          )}
        </p>
      </header>

      <aside
        aria-label={t("Simulation boundary")}
        className="border-l-4 border-amber-500 bg-amber-50 px-4 py-4 text-amber-950"
      >
        <p className="font-bold uppercase tracking-wide">
          {t("SIMULATION ONLY — NO REAL CASES OR PARTNER CONTACT")}
        </p>
        <p className="mt-2 text-sm leading-6">
          {t(
            "All three cases and queue counts are invented and live only in this page's memory. Nothing is read from reports or sent to an organization, notification service, or database. Reset or reload to clear the demo.",
          )}
        </p>
      </aside>

      <section aria-label={t("Simulated workload summary")}>
        <ul className="grid gap-3 sm:grid-cols-3">
          <WorkloadStat label={t("Awaiting triage")} value={awaitingCount} />
          <WorkloadStat label={t("Active simulations")} value={activeCount} />
          <WorkloadStat
            label={t("Completed in this demo")}
            value={completedCount}
          />
        </ul>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(18rem,0.75fr)_minmax(0,1.25fr)]">
        <section
          aria-labelledby="agency-queue-heading"
          className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                className="text-lg font-semibold text-ink"
                id="agency-queue-heading"
              >
                {t("Agency work queue · simulation")}
              </h2>
              <p className="mt-1 text-sm leading-5 text-ink-muted">
                {t("Select a fictional case to review its local status.")}
              </p>
            </div>
            <span className="rounded-full border border-signal/30 bg-sand px-3 py-1 text-xs font-bold text-signal">
              {t("DEMO DATA")}
            </span>
          </div>
          <ul className="mt-4 grid gap-2">
            {demoCases.map((item) => {
              const itemStatus = statuses[item.id] ?? "awaiting";
              const selected = item.id === selectedCaseId;
              return (
                <li key={item.id}>
                  <button
                    aria-current={selected ? "true" : undefined}
                    className={`w-full rounded-xl border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                      selected
                        ? "border-brand bg-brand-soft"
                        : "border-border bg-white hover:bg-canvas"
                    }`}
                    onClick={() => setSelectedCaseId(item.id)}
                    type="button"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block text-xs font-bold tracking-wide text-brand-strong">
                          {item.id}
                        </span>
                        <span className="mt-1 block font-semibold text-ink">
                          {t(item.title)}
                        </span>
                        <span className="mt-1 block text-sm text-ink-muted">
                          {t(item.area)}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-ink">
                        {t(statusMessages[itemStatus])}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            className="mt-4 min-h-11 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            onClick={reset}
            type="button"
          >
            {t("Reset all demo cases")}
          </button>
        </section>

        <section
          aria-labelledby="agency-case-heading"
          className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wide text-brand-strong">
                {selectedCase.id} · {t("FICTIONAL CASE")}
              </p>
              <h2
                className="mt-1 text-xl font-semibold tracking-tight text-ink"
                id="agency-case-heading"
              >
                {t(selectedCase.title)}
              </h2>
            </div>
            <span className="rounded-full border border-border bg-canvas px-3 py-1 text-xs font-semibold text-ink">
              {t(statusMessages[status])}
            </span>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            <Detail
              label={t("Area · fictional")}
              value={t(selectedCase.area)}
            />
            <Detail label={t("Case type")} value={t(selectedCase.kind)} />
            <Detail
              label={t("AI suggestion · simulated")}
              value={t("Example only; not a model result.")}
            />
            <Detail
              label={t("Human review · simulated")}
              value={t(selectedCase.review)}
            />
          </dl>
          <p className="rounded-xl border border-dashed border-border bg-canvas p-4 text-sm leading-6 text-ink-muted">
            {t(selectedCase.summary)}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold text-ink">
              {t("Route to (simulation only)")}
              <select
                className="min-h-11 rounded-lg border border-border bg-white px-3 py-2 font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                onChange={(event) =>
                  setOrganization(event.currentTarget.value as Organization)
                }
                value={organization}
              >
                {organizations.map((item) => (
                  <option key={item} value={item}>
                    {t(item)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-semibold text-ink">
              {t("Proposed next action")}
              <select
                className="min-h-11 rounded-lg border border-border bg-white px-3 py-2 font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                onChange={(event) =>
                  setResponseAction(event.currentTarget.value as ResponseAction)
                }
                value={responseAction}
              >
                {responseActions.map((action) => (
                  <option key={action} value={action}>
                    {t(action)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <button
              className="min-h-11 rounded-lg bg-[var(--color-brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
              disabled={status !== "awaiting"}
              onClick={() => {
                setSelectedStatus("acknowledged");
                setEvents((current) => [
                  ...current,
                  {
                    type: "acknowledged",
                    caseId: selectedCaseId,
                    organization,
                  },
                ]);
              }}
              type="button"
            >
              {t("Acknowledge demo case")}
            </button>
            <button
              className="min-h-11 rounded-lg border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
              disabled={status !== "acknowledged"}
              onClick={() => {
                setSelectedStatus("inProgress");
                setEvents((current) => [
                  ...current,
                  {
                    type: "action",
                    caseId: selectedCaseId,
                    organization,
                    action: responseAction,
                  },
                ]);
              }}
              type="button"
            >
              {t("Record simulated response")}
            </button>
            <button
              className="min-h-11 rounded-lg border border-border bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
              disabled={status !== "inProgress"}
              onClick={() => {
                setSelectedStatus("complete");
                setEvents((current) => [
                  ...current,
                  { type: "complete", caseId: selectedCaseId },
                ]);
              }}
              type="button"
            >
              {t("Close demo case")}
            </button>
          </div>

          <section aria-labelledby="agency-log-heading">
            <h3 className="font-semibold text-ink" id="agency-log-heading">
              {t("Activity for this demo case")}
            </h3>
            {selectedEvents.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">
                {t("No simulated actions yet.")}
              </p>
            ) : (
              <ol className="mt-3 space-y-2">
                {selectedEvents.map((event, index) => (
                  <li
                    className="flex gap-3 rounded-lg bg-canvas p-3 text-sm leading-6"
                    key={`${event.type}-${index}`}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 size-2 shrink-0 rounded-full bg-brand"
                    />
                    <span>
                      {event.type === "acknowledged"
                        ? t(
                            "Demo acknowledgement recorded for {organization}.",
                            {
                              organization: t(event.organization),
                            },
                          )
                        : event.type === "action"
                          ? t(
                              "Simulated action: {action} — selected by {organization}.",
                              {
                                action: t(event.action),
                                organization: t(event.organization),
                              },
                            )
                          : t("Demo response marked complete (simulation).")}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </section>
      </div>
    </div>
  );
}

function WorkloadStat({ label, value }: { label: string; value: number }) {
  return (
    <li className="rounded-xl border border-border bg-surface p-4">
      <p className="text-sm font-medium text-ink-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-ocean-deep">
        {value}
      </p>
    </li>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-canvas p-3">
      <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium leading-5 text-ink">{value}</dd>
    </div>
  );
}
