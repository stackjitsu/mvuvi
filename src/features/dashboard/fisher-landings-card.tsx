"use client";

import { ChevronDown, FileDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Field,
  FieldList,
  Quantity,
  RecordPlate,
  StatusLine,
  type StatusTone,
} from "@/components/record-ui";
import { AssistanceRequest } from "@/features/dashboard/assistance-request";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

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
  saleReceivedAt?: string | null;
  costsComplete: boolean;
  costs: Cost[];
  totalCostsCents: number;
};
type Landing = {
  id: string;
  reference?: string;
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
type Translate = (
  key: MessageKey,
  values?: Record<string, string | number>,
) => string;

// The fisher's own view: read-only records the BMU keeps for them. Changes
// go through an assistance request, never a self-service edit.
export function FisherLandingsCard() {
  const { locale, t } = useReporterLocale();
  const [items, setItems] = useState<Landing[]>([]);
  const [summary, setSummary] = useState<FinanceSummary>(emptyFinanceSummary);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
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
        if (!active) return;
        setItems(result.items);
        setSummary(result.financeSummary ?? emptyFinanceSummary);
        setHasMore(result.hasMore ?? false);
        setState("ready");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const hasReceivedSales = useMemo(
    () =>
      summary.salesReceivedCents > 0 ||
      items.some((landing) =>
        landing.batches.some(
          (batch) =>
            batch.saleStatus === "received" && batch.saleAmountCents !== null,
        ),
      ),
    [items, summary.salesReceivedCents],
  );
  const hasCostData =
    summary.recordedCostsCents > 0 ||
    items.some((landing) =>
      landing.batches.some(
        (batch) => batch.costs.length > 0 || batch.costsComplete,
      ),
    );
  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  const notYet = t("Not enough data yet");

  return (
    <section aria-labelledby="fisher-landings-heading" className="space-y-6">
      <div>
        <h2
          className="text-2xl font-semibold text-ink"
          id="fisher-landings-heading"
        >
          {t("My BMU landings and money")}
        </h2>
        <p className="mt-1 max-w-2xl text-base leading-7 text-ink-muted">
          {t(
            "See landing records linked to you and your private financial information. Ask Mvuvi for help with changes.",
          )}
        </p>
      </div>

      {state === "loading" ? (
        <p className="rounded-lg border border-border bg-surface p-4 text-base text-ink-muted">
          {t("Loading your landing records…")}
        </p>
      ) : state === "error" ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/40 bg-surface p-4 text-base text-danger"
        >
          {t("Your landing records could not be loaded.")}
        </p>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-surface p-4 sm:p-5">
            <FieldList>
              <Field label={t("Catch weight checked by BMU")}>
                {summary.verifiedKg > 0 ? (
                  <Quantity
                    value={summary.verifiedKg.toLocaleString(locale, {
                      maximumFractionDigits: 2,
                    })}
                    unit={t("kg")}
                  />
                ) : (
                  notYet
                )}
              </Field>
              <Field label={t("Money you marked received")}>
                {hasReceivedSales
                  ? kes(summary.salesReceivedCents, locale)
                  : notYet}
              </Field>
              <Field label={t("Costs recorded")}>
                {hasCostData ? kes(summary.recordedCostsCents, locale) : notYet}
              </Field>
              <Field label={t("Net so far")}>
                {summary.completeCount
                  ? kes(summary.netOnCompleteCatchesCents, locale)
                  : notYet}
              </Field>
            </FieldList>
            <p className="mt-3 text-sm leading-6 text-ink-muted">
              {t(
                "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.",
              )}
            </p>
            {summary.incompleteCount > 0 && (
              <p className="mt-2 text-sm leading-6 text-waiting">
                {t(
                  "{count} catches still need sale or cost details, so net is not shown for them.",
                  { count: summary.incompleteCount },
                )}
              </p>
            )}
          </div>

          {hasMore && (
            <p className="text-sm text-ink-muted">
              {t(
                "Showing your most recent 50 landings; financial totals include all linked catches.",
              )}
            </p>
          )}

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-ink">
              {t("Recent landings")}
            </h3>
            {items.length === 0 ? (
              <p className="rounded-lg border border-border bg-surface p-5 text-base text-ink-muted">
                {t(
                  "BMU landing records will appear here when the station links them to your account.",
                )}
              </p>
            ) : (
              <ul className="space-y-3">
                {items.map((landing) => (
                  <li key={landing.id}>
                    <LandingRecord
                      landing={landing}
                      dateLocale={dateLocale}
                      locale={locale}
                      requested={requestedLandings.includes(landing.id)}
                      t={t}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="text-sm leading-6 text-ink-muted">
            {t(
              "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.",
            )}
          </p>
        </>
      )}
    </section>
  );
}

function LandingRecord({
  landing,
  dateLocale,
  locale,
  requested,
  t,
}: {
  landing: Landing;
  dateLocale: string;
  locale: string;
  requested: boolean;
  t: Translate;
}) {
  const totalKg = landing.batches.reduce((sum, batch) => sum + batch.netKg, 0);
  const landedOn = new Intl.DateTimeFormat(dateLocale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(landing.occurredAt));
  const check = checkStatus(landing.status, t);
  const money = moneyStatus(landing.batches, dateLocale, t);
  const number = landing.reference;

  return (
    <details className="group rounded-lg border border-border bg-surface">
      <summary className="cursor-pointer list-none p-4 focus-visible:outline-2 focus-visible:outline-focus sm:p-5 [&::-webkit-details-marker]:hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          {number ? (
            <RecordPlate
              label={t("Landing number")}
              number={number}
              size="sm"
            />
          ) : (
            <span className="text-sm text-ink-muted">
              {t("Number not yet issued")}
            </span>
          )}
          <span className="text-base font-medium text-ink">{landedOn}</span>
        </div>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Quantity
            value={totalKg.toLocaleString(locale, { maximumFractionDigits: 2 })}
            unit={t("kg")}
          />
          <span className="text-base text-ink">
            {landing.batches.map((batch) => batch.speciesName).join(", ")}
          </span>
        </p>
        <div className="mt-3 flex flex-col items-start gap-2">
          <StatusLine tone={check.tone}>{check.text}</StatusLine>
          <StatusLine tone={money.tone}>{money.text}</StatusLine>
        </div>
        <span className="mt-3 flex items-center gap-1 text-sm font-medium text-brand-strong">
          <ChevronDown
            aria-hidden="true"
            className="size-4 transition-transform group-open:rotate-180"
          />
          {t("Show details")}
        </span>
      </summary>

      <div className="space-y-5 border-t border-border p-4 sm:p-5">
        <FieldList>
          <Field label={t("Landing site")}>{landing.siteName}</Field>
          <Field label={t("Landed on")}>
            {landedOn}
            {landing.reportedLate && (
              <span className="block text-sm font-normal text-ink-muted">
                {t("Entered after the landing day")}
              </span>
            )}
          </Field>
          <TripFields landing={landing} t={t} />
        </FieldList>

        <div className="space-y-3">
          <h4 className="text-base font-semibold text-ink">{t("Catches")}</h4>
          {landing.batches.map((batch) => (
            <CatchRow
              batch={batch}
              dateLocale={dateLocale}
              key={batch.id}
              locale={locale}
              t={t}
            />
          ))}
        </div>

        <a
          className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-border px-4 text-base font-medium text-brand-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus"
          href={`/api/v1/landings/${encodeURIComponent(landing.id)}/slip`}
        >
          <FileDown aria-hidden="true" className="size-5" />
          {number
            ? t("Download weighing record {number}", { number })
            : t("Download nonfinancial weighing record (JSON)")}
        </a>

        <AssistanceRequest
          landingId={landing.id}
          alreadyRequested={requested}
        />
      </div>
    </details>
  );
}

function TripFields({ landing, t }: { landing: Landing; t: Translate }) {
  return (
    <>
      {landing.vesselType && (
        <Field label={t("Boat type")}>{landing.vesselType}</Field>
      )}
      {landing.registrationRef && (
        <Field label={t("Boat registration")}>{landing.registrationRef}</Field>
      )}
      {landing.vesselLengthM !== null && (
        <Field label={t("Boat length")}>
          {t("{value} metres", { value: landing.vesselLengthM })}
        </Field>
      )}
      {landing.crewSize !== null && (
        <Field label={t("Crew")}>
          {t("{count} people", { count: landing.crewSize })}
        </Field>
      )}
      {landing.gearType && (
        <Field label={t("Gear")}>
          {landing.gearType}
          {landing.gearCount !== null && ` (${landing.gearCount})`}
        </Field>
      )}
      {landing.fishingGround && (
        <Field label={t("Fishing ground")}>{landing.fishingGround}</Field>
      )}
      {landing.durationHours !== null && (
        <Field label={t("Trip length")}>
          {t("{hours} hours", { hours: landing.durationHours })}
        </Field>
      )}
      {landing.vesselOwnershipReference && (
        <Field label={t("Boat ownership reference")}>
          {landing.vesselOwnershipReference}
        </Field>
      )}
    </>
  );
}

function CatchRow({
  batch,
  dateLocale,
  locale,
  t,
}: {
  batch: Batch;
  dateLocale: string;
  locale: string;
  t: Translate;
}) {
  const received = batch.saleReceivedAt
    ? new Intl.DateTimeFormat(dateLocale, { dateStyle: "medium" }).format(
        new Date(batch.saleReceivedAt),
      )
    : null;
  return (
    <section
      aria-label={batch.speciesName}
      className="rounded-lg bg-canvas p-3 sm:p-4"
    >
      <p className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-base font-semibold text-ink">
          {batch.speciesName}
        </span>
        <Quantity
          value={batch.netKg.toLocaleString(locale, {
            maximumFractionDigits: 2,
          })}
          unit={t("kg")}
        />
      </p>
      <div className="mt-3">
        <FieldList>
          <Field label={t("How it was weighed")}>
            {batch.measurementSource === "simulated"
              ? t("Practice reading, not a real scale")
              : batch.measurementSource === "manual"
                ? t("Weight entered by the BMU clerk")
                : batch.measurementSource}
          </Field>
          <Field label={t("Sale")}>{saleText(batch.saleStatus, t)}</Field>
          <Field
            label={t("Sale amount")}
            muted={batch.saleAmountCents === null}
          >
            {batch.saleAmountCents === null
              ? t("Not recorded")
              : kes(batch.saleAmountCents, locale)}
          </Field>
          {received && <Field label={t("Money received on")}>{received}</Field>}
          <Field
            label={t("Costs recorded")}
            muted={!batch.costs.length && !batch.costsComplete}
          >
            {batch.costs.length || batch.costsComplete
              ? kes(batch.totalCostsCents, locale)
              : t("Not recorded")}
          </Field>
        </FieldList>
      </div>
      {batch.costs.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-ink-muted">
          {batch.costs.map((cost, index) => (
            <li key={cost.id ?? index}>
              {cost.category}: {kes(cost.amountCents, locale)}
              {cost.note ? ` (${cost.note})` : ""}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function checkStatus(
  status: string,
  t: Translate,
): { tone: StatusTone; text: string } {
  if (status === "verified")
    return { tone: "done", text: t("Checked by the BMU") };
  if (status === "returned")
    return { tone: "returned", text: t("Sent back for correction") };
  if (status === "correction_requested")
    return {
      tone: "waiting",
      text: t("Correction waiting for a separate check"),
    };
  return { tone: "waiting", text: t("Waiting for a BMU checker") };
}

function moneyStatus(
  batches: Batch[],
  dateLocale: string,
  t: Translate,
): { tone: StatusTone; text: string } {
  const received = batches.filter((batch) => batch.saleStatus === "received");
  if (batches.length > 0 && received.length === batches.length) {
    const latest = received
      .map((batch) => batch.saleReceivedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1);
    return {
      tone: "done",
      text: latest
        ? t("Money marked received on {date}", {
            date: new Intl.DateTimeFormat(dateLocale, {
              dateStyle: "medium",
            }).format(new Date(latest)),
          })
        : t("Money marked received"),
    };
  }
  if (batches.some((batch) => batch.saleStatus === "agreed"))
    return { tone: "waiting", text: t("Sale agreed, money not yet received") };
  if (batches.length > 0 && batches.every((b) => b.saleStatus === "not_sold"))
    return { tone: "none", text: t("Not sold") };
  return { tone: "none", text: t("No sale recorded yet") };
}

function saleText(status: string, t: Translate): string {
  if (status === "received") return t("Received");
  if (status === "agreed") return t("Sale agreed, not yet received");
  if (status === "not_sold") return t("Not sold");
  return t("Not recorded");
}

function kes(cents: number, locale: string) {
  return new Intl.NumberFormat(locale === "sw" ? "sw-KE" : "en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
