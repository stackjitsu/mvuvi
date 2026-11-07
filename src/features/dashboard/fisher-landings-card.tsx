"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { AssistanceRequest } from "@/features/dashboard/assistance-request";
import { Card } from "@/components/ui/card";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Cost = {
  id?: string;
  category: string;
  amountCents: number;
  currency: string;
  note: string | null;
};
type Batch = {
  id: string;
  speciesName: string;
  netKg: number;
  measurementSource: string;
  saleAmountCents: number | null;
  saleStatus: string;
  costsComplete: boolean;
  costs: Cost[];
  totalCostsCents: number;
};
type Landing = {
  id: string;
  siteName: string;
  occurredAt: string;
  reportedLate: boolean;
  status: string;
  vesselType: string | null;
  vesselLengthM: number | null;
  registrationRef: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
  fishingGround: string | null;
  vesselOwnershipReference: string | null;
  durationHours: number | null;
  batches: Batch[];
};
type CostDraft = { category: string; amountKes: string; note: string };
type FinanceSummary = {
  verifiedKg: number;
  salesReceivedCents: number;
  recordedCostsCents: number;
  netOnCompleteCatchesCents: number;
  completeCount: number;
  incompleteCount: number;
};
const emptyFinanceSummary: FinanceSummary = {
  verifiedKg: 0,
  salesReceivedCents: 0,
  recordedCostsCents: 0,
  netOnCompleteCatchesCents: 0,
  completeCount: 0,
  incompleteCount: 0,
};

export function FisherLandingsCard() {
  const { locale, t } = useReporterLocale();
  const [items, setItems] = useState<Landing[]>([]);
  const [summary, setSummary] = useState<FinanceSummary>(emptyFinanceSummary);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [requestedLandings, setRequestedLandings] = useState<string[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/v1/assistance", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (response) =>
        response.ok
          ? (response.json() as Promise<{
              items: { landingId: string; status: string }[];
            }>)
          : null,
      )
      .then((result) => {
        if (result)
          setRequestedLandings(
            result.items
              .filter((item) => item.status === "requested")
              .map((item) => item.landingId),
          );
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const load = useCallback(async () => {
    const response = await fetch("/api/v1/landings", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Landing list unavailable");
    const result = (await response.json()) as {
      items: Landing[];
      financeSummary?: FinanceSummary;
      hasMore?: boolean;
    };
    setItems(result.items);
    setSummary(result.financeSummary ?? emptyFinanceSummary);
    setHasMore(result.hasMore ?? false);
    setState("ready");
  }, []);
  useEffect(() => {
    let active = true;
    void fetch("/api/v1/landings", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Landing list unavailable");
        return (await response.json()) as {
          items: Landing[];
          financeSummary?: FinanceSummary;
          hasMore?: boolean;
        };
      })
      .then((result) => {
        if (active) {
          setItems(result.items);
          setSummary(result.financeSummary ?? emptyFinanceSummary);
          setHasMore(result.hasMore ?? false);
          setState("ready");
        }
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const money = useMemo(
    () => ({
      saleReceived: summary.salesReceivedCents,
      costs: summary.recordedCostsCents,
      net: summary.netOnCompleteCatchesCents,
      verifiedKg: summary.verifiedKg,
      completeCount: summary.completeCount,
      incompleteCount: summary.incompleteCount,
    }),
    [summary],
  );
  const hasVerifiedWeights = money.verifiedKg > 0;
  const hasReceivedSales =
    money.saleReceived > 0 ||
    items.some((landing) =>
      landing.batches.some(
        (batch) =>
          batch.saleStatus === "received" && batch.saleAmountCents !== null,
      ),
    );
  const hasCostData =
    money.costs > 0 ||
    items.some((landing) =>
      landing.batches.some(
        (batch) => batch.costs.length > 0 || batch.costsComplete,
      ),
    );

  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  return (
    <section aria-labelledby="fisher-landings-heading" className="space-y-5">
      <div>
        <p className="text-sm font-semibold text-brand-strong">
          {t("Your fishing account")}
        </p>
        <h2
          className="mt-1 text-2xl font-semibold tracking-tight text-ocean-deep"
          id="fisher-landings-heading"
        >
          {t("My BMU landings and money")}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
          {t(
            "See landing records linked to you and your private financial information. Ask Mvuvi for help with changes.",
          )}
        </p>
      </div>
      {state === "loading" ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
          {t("Loading your landing records…")}
        </p>
      ) : state === "error" ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-surface p-4 text-sm text-danger"
        >
          {t("Your landing records could not be loaded.")}
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label={t("Catch weight checked by BMU")}
              value={
                hasVerifiedWeights
                  ? `${money.verifiedKg.toLocaleString(locale)} kg`
                  : t("Not enough data yet")
              }
            />
            <Metric
              label={t("Money you marked received")}
              value={
                hasReceivedSales
                  ? kes(money.saleReceived, locale)
                  : t("Not enough data yet")
              }
            />
            <Metric
              label={t("Costs recorded")}
              value={
                hasCostData
                  ? kes(money.costs, locale)
                  : t("Not enough data yet")
              }
            />
            <Metric
              label={t("Net so far")}
              value={
                money.completeCount
                  ? kes(money.net, locale)
                  : t("Not enough data yet")
              }
              detail={t(
                "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.",
              )}
            />
          </div>
          {money.incompleteCount > 0 && (
            <p className="rounded-lg border border-signal/40 bg-sand/50 p-3 text-sm text-ink">
              {t(
                "{count} catches still need sale or cost details, so net is not shown for them.",
                { count: money.incompleteCount },
              )}
            </p>
          )}
          {hasMore && (
            <p className="rounded-lg border border-border bg-canvas p-3 text-sm text-ink-muted">
              {t(
                "Showing your most recent 50 landings; financial totals include all linked catches.",
              )}
            </p>
          )}
          {notice && (
            <p
              aria-live="polite"
              className={`rounded-lg p-3 text-sm ${noticeError ? "border border-danger/40 bg-surface text-danger" : "bg-brand-soft"}`}
            >
              {notice}
            </p>
          )}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-ocean-deep">
              {t("Recent landings")}
            </h3>
            {items.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                {t(
                  "BMU landing records will appear here when the station links them to your account.",
                )}
              </p>
            ) : (
              items.map((landing) => {
                const totalKg = landing.batches.reduce(
                  (total, batch) => total + batch.netKg,
                  0,
                );
                const financeComplete =
                  landing.batches.length > 0 &&
                  landing.batches.every(
                    (batch) =>
                      batch.costsComplete &&
                      (batch.saleStatus === "not_sold" ||
                        ((batch.saleStatus === "agreed" ||
                          batch.saleStatus === "received") &&
                          batch.saleAmountCents !== null)),
                  );
                return (
                  <details
                    className="group rounded-2xl border border-border bg-surface p-5 sm:p-6"
                    key={landing.id}
                  >
                    <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">
                          {landing.siteName}
                        </span>
                        <span className="mt-1 block text-sm text-ink-muted">
                          {new Intl.DateTimeFormat(dateLocale, {
                            dateStyle: "medium",
                          }).format(new Date(landing.occurredAt))}
                          {landing.reportedLate
                            ? ` · ${t("Reported later")}`
                            : ""}
                          {` · ${totalKg.toLocaleString(locale, { maximumFractionDigits: 2 })} kg`}
                          {landing.batches.length
                            ? ` · ${landing.batches.map((batch) => batch.speciesName).join(", ")}`
                            : ""}
                        </span>
                      </span>
                      <span className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
                        <Badge
                          variant={
                            landing.status === "verified"
                              ? "success"
                              : landing.status === "pending"
                                ? "outline"
                                : "warning"
                          }
                        >
                          {landing.status === "verified"
                            ? t("BMU weight check: verified")
                            : landing.status === "correction_requested"
                              ? t("Correction awaiting a separate check")
                              : landing.status === "returned"
                                ? t("BMU returned this for correction")
                                : t("BMU weight check: pending")}
                        </Badge>
                        <Badge
                          variant={financeComplete ? "success" : "warning"}
                        >
                          {financeComplete
                            ? t("Finances complete")
                            : t("Finances incomplete")}
                        </Badge>
                        <span
                          aria-hidden="true"
                          className="ml-auto text-xl leading-none text-brand-strong transition-transform group-open:rotate-180 sm:ml-0"
                        >
                          ⌄
                        </span>
                      </span>
                    </summary>
                    <div className="mt-4 border-t border-border pt-4">
                      <TripDetails landing={landing} />
                      <a
                        className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-semibold text-brand-strong hover:bg-surface-muted"
                        href={`/api/v1/landings/${encodeURIComponent(landing.id)}/slip`}
                      >
                        {t("Download nonfinancial weighing record (JSON)")}
                      </a>
                      <div className="mt-4 space-y-4">
                        {landing.batches.map((batch) => (
                          <CatchFinance
                            key={batch.id}
                            landingId={landing.id}
                            batch={batch}
                            onSaved={async () => {
                              try {
                                await load();
                                setNotice(t("Catch finances saved."));
                                setNoticeError(false);
                              } catch {
                                setNotice(
                                  t(
                                    "Your landing records could not be loaded.",
                                  ),
                                );
                                setNoticeError(true);
                              }
                            }}
                          />
                        ))}
                      </div>
                      <AssistanceRequest
                        landingId={landing.id}
                        alreadyRequested={requestedLandings.includes(
                          landing.id,
                        )}
                      />
                    </div>
                  </details>
                );
              })
            )}
          </div>
          <p className="text-xs leading-5 text-ink-muted">
            {t(
              "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.",
            )}
          </p>
        </>
      )}
    </section>
  );
}

function CatchFinance({
  landingId,
  batch,
  onSaved,
}: {
  landingId: string;
  batch: Batch;
  onSaved: () => void | Promise<void>;
}) {
  const { locale, t } = useReporterLocale();
  const [saleStatus, setSaleStatus] = useState(batch.saleStatus);
  const [saleAmountKes, setSaleAmountKes] = useState(
    batch.saleAmountCents === null
      ? ""
      : (batch.saleAmountCents / 100).toFixed(2),
  );
  const [costs, setCosts] = useState<CostDraft[]>(
    batch.costs.map((cost) => ({
      category: cost.category,
      amountKes: (cost.amountCents / 100).toFixed(2),
      note: cost.note ?? "",
    })),
  );
  const [costsComplete, setCostsComplete] = useState(batch.costsComplete);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const calculated =
    batch.saleStatus === "received" &&
    batch.costsComplete &&
    batch.saleAmountCents !== null
      ? batch.saleAmountCents - batch.totalCostsCents
      : null;

  async function save() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/v1/landings/${encodeURIComponent(landingId)}/batches/${encodeURIComponent(batch.id)}/finance`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            saleStatus,
            saleAmountKes: saleAmountKes ? Number(saleAmountKes) : null,
            costsComplete,
            costs: costs
              .filter((cost) => cost.amountKes.trim())
              .map((cost) => ({ ...cost, amountKes: Number(cost.amountKes) })),
          }),
        },
      );
      if (!response.ok)
        throw new Error(t("Could not save this catch's finances."));
      await onSaved();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Could not save this catch's finances."),
      );
    } finally {
      setBusy(false);
    }
  }

  if (selfServiceReadOnly()) {
    return (
      <section
        className="rounded-xl bg-canvas p-4"
        aria-label={`${batch.speciesName} ${t("catch finances")}`}
      >
        <h4 className="font-semibold text-ink">
          {batch.speciesName} · {batch.netKg} {t("kg")}
        </h4>
        <p className="mt-1 text-xs text-ink-muted">
          {t("Measurement source: {source}", {
            source:
              batch.measurementSource === "simulated"
                ? t("Simulated reading")
                : batch.measurementSource === "manual"
                  ? t("Manual weight")
                  : batch.measurementSource,
          })}
        </p>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-ink-muted">{t("Sale status")}</dt>
            <dd className="font-semibold">
              {batch.saleStatus === "received"
                ? t("Received")
                : batch.saleStatus === "agreed"
                  ? t("Sale agreed, not yet received")
                  : batch.saleStatus === "not_sold"
                    ? t("Not sold")
                    : t("Unknown")}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">{t("Sale amount")}</dt>
            <dd className="font-semibold">
              {batch.saleAmountCents === null
                ? t("Unknown")
                : kes(batch.saleAmountCents, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">{t("Costs recorded")}</dt>
            <dd className="font-semibold">
              {batch.costs.length || batch.costsComplete
                ? kes(batch.totalCostsCents, locale)
                : t("Unknown")}
            </dd>
          </div>
        </dl>
        {batch.costs.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-ink-muted">
            {batch.costs.map((cost) => (
              <li key={cost.id}>
                {cost.category}: {kes(cost.amountCents, locale)}
                {cost.note ? ` · ${cost.note}` : ""}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-muted">
          {batch.costsComplete
            ? t("Finances complete")
            : t("Finances incomplete")}{" "}
          · {t("Staff transcription does not independently verify payment.")}
        </p>
      </section>
    );
  }

  return (
    <section
      className="rounded-xl bg-canvas p-4"
      aria-label={`${batch.speciesName} ${t("catch finances")}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold text-ink">
            {batch.speciesName} · {batch.netKg} {t("kg")}
          </h4>
          <p className="mt-1 text-xs text-ink-muted">
            {t("Measurement source: {source}", {
              source:
                batch.measurementSource === "simulated"
                  ? t("Simulated reading")
                  : batch.measurementSource === "manual"
                    ? t("Manual weight")
                    : batch.measurementSource,
            })}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-muted">
            {t("Sale/cost record")}:{" "}
            {(batch.saleStatus === "not_sold" ||
              ((batch.saleStatus === "agreed" ||
                batch.saleStatus === "received") &&
                batch.saleAmountCents !== null)) &&
            batch.costsComplete
              ? t("Complete — fisher entered")
              : t("Incomplete — fisher entries missing")}
          </p>
        </div>
        <p className="text-sm font-semibold">
          {calculated === null ? (
            t("Net result not complete")
          ) : (
            <span
              className={calculated < 0 ? "text-danger" : "text-brand-strong"}
            >
              {calculated < 0 ? t("Loss") : t("Net")} {kes(calculated, locale)}
            </span>
          )}
        </p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          {t("Sale status you report")}
          <select
            className="mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-2"
            value={saleStatus}
            onChange={(event) => setSaleStatus(event.target.value)}
          >
            <option value="unknown">{t("Unknown")}</option>
            <option value="not_sold">{t("Not sold")}</option>
            <option value="agreed">{t("Sale agreed, not yet received")}</option>
            <option value="received">{t("I report money received")}</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          {t("Sale amount you report (KES)")}
          <input
            className="mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-2"
            type="number"
            min="0"
            step="0.01"
            value={saleAmountKes}
            onChange={(event) => setSaleAmountKes(event.target.value)}
            disabled={saleStatus !== "agreed" && saleStatus !== "received"}
          />
        </label>
      </div>
      <div className="mt-3 space-y-2">
        <p className="text-sm font-semibold">{t("Costs for this catch")}</p>
        {costs.map((cost, index) => (
          <div
            className="grid gap-2 sm:grid-cols-[1fr_9rem_1.3fr_auto]"
            key={index}
          >
            <select
              aria-label={t("Cost category")}
              className="min-h-11 rounded-lg border border-border bg-surface px-2"
              value={cost.category}
              onChange={(event) =>
                setCosts((current) =>
                  current.map((item, i) =>
                    i === index
                      ? { ...item, category: event.target.value }
                      : item,
                  ),
                )
              }
            >
              <option value="fuel">{t("Fuel")}</option>
              <option value="ice">{t("Ice")}</option>
              <option value="gear">{t("Gear")}</option>
              <option value="transport">{t("Transport")}</option>
              <option value="market_fee">{t("Market fee")}</option>
              <option value="other">{t("Other cost")}</option>
            </select>
            <input
              aria-label={t("Cost amount in KES")}
              className="min-h-11 rounded-lg border border-border bg-surface px-2"
              type="number"
              min="0"
              step="0.01"
              placeholder={t("Amount KES")}
              value={cost.amountKes}
              onChange={(event) =>
                setCosts((current) =>
                  current.map((item, i) =>
                    i === index
                      ? { ...item, amountKes: event.target.value }
                      : item,
                  ),
                )
              }
            />
            <input
              aria-label={t("Cost note")}
              className="min-h-11 rounded-lg border border-border bg-surface px-2"
              maxLength={240}
              placeholder={t("Optional note")}
              value={cost.note}
              onChange={(event) =>
                setCosts((current) =>
                  current.map((item, i) =>
                    i === index ? { ...item, note: event.target.value } : item,
                  ),
                )
              }
            />
            <button
              className="min-h-11 rounded-lg border border-border px-3 text-sm"
              onClick={() =>
                setCosts((current) => current.filter((_, i) => i !== index))
              }
              type="button"
            >
              {t("Remove")}
            </button>
          </div>
        ))}
        <button
          className="min-h-11 rounded-lg border border-border px-3 text-sm font-medium"
          onClick={() =>
            setCosts((current) => [
              ...current,
              { category: "other", amountKes: "", note: "" },
            ])
          }
          type="button"
        >
          {t("Add a cost")}
        </button>
      </div>
      <label className="mt-3 flex items-start gap-2 text-sm">
        <input
          className="mt-1"
          checked={costsComplete}
          onChange={(event) => setCostsComplete(event.target.checked)}
          type="checkbox"
        />
        {t("I have entered all costs for this catch")}
      </label>
      <p className="mt-2 text-xs text-ink-muted">
        {t(
          "You enter sale and cost details yourself. Payment is not independently confirmed; net is shown only when you report money received and confirm all direct costs are entered.",
        )}
      </p>
      {error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <button
        className="mt-3 min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
        disabled={busy}
        onClick={() => void save()}
        type="button"
      >
        {busy ? t("Saving…") : t("Save sale and costs")}
      </button>
    </section>
  );
}

function TripDetails({ landing }: { landing: Landing }) {
  const { t } = useReporterLocale();
  const details = [
    landing.vesselType
      ? `${t("Vessel type")}: ${landing.vesselType}${landing.vesselLengthM ? ` · ${landing.vesselLengthM} m` : ""}`
      : null,
    landing.registrationRef
      ? `${t("Registration reference")}: ${landing.registrationRef}`
      : null,
    landing.crewSize === null ? null : `${t("Crew size")}: ${landing.crewSize}`,
    landing.gearType
      ? `${t("Gear")}: ${landing.gearType}${landing.gearCount === null ? "" : ` (${landing.gearCount})`}`
      : null,
    landing.fishingGround
      ? `${t("Fishing ground")}: ${landing.fishingGround}`
      : null,
    landing.durationHours === null
      ? null
      : `${t("Duration (hours)")}: ${landing.durationHours}`,
    landing.vesselOwnershipReference
      ? `${t("Vessel ownership reference")}: ${landing.vesselOwnershipReference}`
      : null,
  ].filter((detail): detail is string => detail !== null);
  if (details.length === 0) return null;
  return (
    <div className="mt-3 rounded-lg border border-border bg-canvas p-3">
      <p className="text-xs font-semibold text-ink">{t("Trip details")}</p>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
        {details.map((detail) => (
          <li key={detail}>{detail}</li>
        ))}
      </ul>
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <Card className="rounded-xl p-4">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold text-ocean-deep">{value}</p>
      {detail && (
        <p className="mt-1 text-xs leading-5 text-ink-muted">{detail}</p>
      )}
    </Card>
  );
}

// Legacy finance editing is intentionally unavailable until an authorised
// assisted-finance workflow with separate access and confirmation exists.
function selfServiceReadOnly(): boolean {
  return true;
}

function kes(cents: number, locale: string) {
  return new Intl.NumberFormat(locale === "sw" ? "sw-KE" : "en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
