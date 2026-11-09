"use client";

import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LandingCard } from "./landing-card";
import { hasLandingFilters, LandingFilters } from "./landing-filters";
import { LandingSummaryExport } from "./landing-summary-export";
import type { Landing, ReviewDecision } from "./landing-types";
import { RecordLookup } from "./record-lookup";
import type { LandingRecords } from "./use-landing-records";

export function RecordsView({
  siteId,
  canRecord,
  canCheck,
  busy,
  dateLocale,
  records: list,
  onReview,
  onCorrect,
}: {
  siteId: string;
  canRecord: boolean;
  canCheck: boolean;
  busy: boolean;
  dateLocale: string;
  records: LandingRecords;
  onReview: (
    landing: Landing,
    decision: ReviewDecision,
    reason: string,
  ) => void;
  onCorrect: (landing: Landing) => void;
}) {
  const { locale, t } = useReporterLocale();
  const { filters, records, recordsCursor, recordsState, lookupLanding } = list;
  return (
    <>
      <h2
        className="text-xl font-semibold text-ocean-deep"
        id="landing-list-heading"
      >
        {t("Records and history")}
      </h2>
      <RecordLookup
        accepts={(parsed) => parsed.kind === null || parsed.kind === "landing"}
        id="landing-lookup"
        invalidMessage={t(
          "Enter a landing number such as LDG-2026-00007, or just 7.",
        )}
        label={t("Landing number, for example LDG-2026-00007 or 7")}
        onClear={list.clearLookup}
        onSearch={list.search}
        searchedNumber={list.lookupNumber}
        status={list.lookupStatus}
      >
        {lookupLanding && (
          <LandingCard
            key={`${lookupLanding.id}:${lookupLanding.revision}`}
            landing={lookupLanding}
            siteId={siteId}
            busy={busy}
            dateLocale={dateLocale}
            onReview={(decision, reason) =>
              onReview(lookupLanding, decision, reason)
            }
            onCorrect={() => onCorrect(lookupLanding)}
          />
        )}
      </RecordLookup>
      <LandingFilters onApply={list.setFilters} value={filters} />
      <LandingSummaryExport
        siteId={siteId}
        species={filters.species}
        status={filters.status}
      />
      {recordsState === "error" && (
        <p
          className="rounded-lg border border-danger/40 bg-surface p-3 text-sm text-danger"
          role="alert"
        >
          {t("Records could not be loaded. Check the filters and try again.")}
        </p>
      )}
      {recordsState === "loading" ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t("Loading BMU station records…")}
        </p>
      ) : records.length === 0 && hasLandingFilters(filters) ? (
        recordsState !== "error" && (
          <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
            {t("No landings match these filters.")}
          </p>
        )
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          <p className="font-semibold text-ink">
            {canCheck && !canRecord
              ? t("Checked entries will appear here after a checker acts.")
              : t("No landings have been recorded for this site yet.")}
          </p>
          {canRecord && (
            <p className="mt-1">
              {t("Record a landing to start the next check.")}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            {records.map((landing) => (
              <LandingCard
                key={landing.id}
                landing={landing}
                siteId={siteId}
                busy={busy}
                dateLocale={dateLocale}
                onReview={(decision, reason) =>
                  onReview(landing, decision, reason)
                }
                onCorrect={() => onCorrect(landing)}
                compact
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p aria-live="polite" className="text-sm text-ink-muted">
              {recordsCursor
                ? t("Showing {count} records. More are available.", {
                    count: records.length.toLocaleString(locale),
                  })
                : t("Showing {count} records.", {
                    count: records.length.toLocaleString(locale),
                  })}
            </p>
            {recordsCursor && (
              <Button
                disabled={recordsState === "more"}
                onClick={list.loadMore}
                size="compact"
                type="button"
                variant="secondary"
              >
                {recordsState === "more"
                  ? t("Loading more…")
                  : t("Load more records")}
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}
