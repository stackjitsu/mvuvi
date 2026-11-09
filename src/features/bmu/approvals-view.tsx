"use client";

import { Badge } from "@/components/ui/badge";
import { RecordPlate } from "@/components/record-ui";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LandingCard } from "./landing-card";
import type { Landing, ReviewDecision } from "./landing-types";
import { relativeTime, statusBadgeVariant } from "./landing-utils";

export function ApprovalsView({
  siteId,
  canRecord,
  busy,
  dateLocale,
  needsChecking,
  selectedApproval,
  onSelect,
  onReview,
  onCorrect,
}: {
  siteId: string;
  canRecord: boolean;
  busy: boolean;
  dateLocale: string;
  needsChecking: Landing[];
  selectedApproval: Landing | null;
  onSelect: (landingId: string) => void;
  onReview: (
    landing: Landing,
    decision: ReviewDecision,
    reason: string,
  ) => void;
  onCorrect: (landing: Landing) => void;
}) {
  const { t } = useReporterLocale();
  return (
    <>
      <h2
        id="needs-checking-heading"
        className="text-xl font-semibold text-ink"
      >
        {t("Needs checking")}
      </h2>
      {canRecord && (
        <p className="text-sm text-ink-muted">
          {t(
            "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.",
          )}
        </p>
      )}
      {needsChecking.length > 0 ? (
        <div className="grid items-start gap-4 md:grid-cols-[minmax(13rem,0.8fr)_minmax(0,1.5fr)]">
          <ol className="space-y-2" aria-label={t("Pending approvals")}>
            {needsChecking.map((landing) => {
              const firstBatch = landing.batches[0];
              const isSelected = selectedApproval?.id === landing.id;
              return (
                <li key={landing.id}>
                  <button
                    aria-pressed={isSelected}
                    className={`block w-full rounded-lg border p-3 text-left ${isSelected ? "border-ink bg-surface ring-2 ring-ink" : "border-border bg-surface hover:border-ink"}`}
                    onClick={() => onSelect(landing.id)}
                    type="button"
                  >
                    <RecordPlate
                      label={t("Landing number")}
                      number={landing.reference}
                      size="sm"
                    />
                    <span className="mt-2 flex items-start justify-between gap-2">
                      <span className="min-w-0 text-base font-semibold text-ink">
                        {landing.participant.displayName}
                      </span>
                      {firstBatch && (
                        <span className="shrink-0 font-plate text-2xl font-bold tabular-nums leading-6 text-ink">
                          {firstBatch.netKg}
                          <span className="ml-0.5 text-xs font-medium text-ink-muted">
                            {t("kg")}
                          </span>
                        </span>
                      )}
                    </span>
                    {firstBatch && (
                      <span className="mt-0.5 block text-sm text-ink-muted">
                        {firstBatch.speciesName}
                        {landing.batches.length > 1 &&
                          ` +${landing.batches.length - 1}`}
                      </span>
                    )}
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span>
                        {t("Recorded {time}", {
                          time: relativeTime(landing.recordedAt, dateLocale),
                        })}
                      </span>
                      {landing.status === "correction_requested" && (
                        <Badge variant={statusBadgeVariant(landing.status)}>
                          {t("Correction awaiting check")}
                        </Badge>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {selectedApproval && (
            <LandingCard
              landing={selectedApproval}
              siteId={siteId}
              busy={busy}
              dateLocale={dateLocale}
              onReview={(decision, reason) =>
                onReview(selectedApproval, decision, reason)
              }
              onCorrect={() => onCorrect(selectedApproval)}
            />
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          <p className="font-semibold text-ink">
            {t("No records are waiting for a checker.")}
          </p>
          {canRecord && (
            <p className="mt-1">
              {t("Record a landing to start the next check.")}
            </p>
          )}
        </div>
      )}
    </>
  );
}
