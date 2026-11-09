"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field as InfoField,
  FieldList,
  Quantity,
  RecordPlate,
  StatusLine,
  type StatusTone,
} from "@/components/record-ui";
import { Textarea } from "@/components/ui/textarea";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { SpeciesAssist } from "./species-assist";
import type { Landing, ReviewDecision } from "./landing-types";
import { eventLabel, snapshotBatches } from "./landing-utils";

export function LandingCard({
  landing,
  siteId,
  busy,
  dateLocale,
  onReview,
  onCorrect,
  compact = false,
}: {
  landing: Landing;
  siteId: string;
  busy: boolean;
  dateLocale: string;
  onReview: (decision: ReviewDecision, reason: string) => void;
  onCorrect: () => void;
  compact?: boolean;
}) {
  const { t } = useReporterLocale();
  const [reason, setReason] = useState("");
  const latestEvent = landing.reviewEvents[0];
  const statusText =
    landing.status === "verified"
      ? t("Checked — weight verified")
      : landing.status === "returned"
        ? t("Returned for correction")
        : landing.status === "correction_requested"
          ? t("Correction awaiting check")
          : t("Needs checking");
  const proposal =
    latestEvent?.action === "correction_requested"
      ? snapshotBatches(latestEvent.afterSnapshot)
      : [];
  const checkTone: StatusTone =
    landing.status === "verified"
      ? "done"
      : landing.status === "returned"
        ? "returned"
        : "waiting";
  const when = (iso: string) =>
    new Intl.DateTimeFormat(dateLocale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  const person = landing.participant;
  return (
    <Card className="h-full">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <RecordPlate label={t("Landing number")} number={landing.reference} />
          <StatusLine tone={checkTone}>{statusText}</StatusLine>
        </div>
        <CardTitle as="h3" className="text-xl">
          {person.displayName}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <FieldList columns={compact ? 2 : 3}>
          <InfoField
            label={t("BMU member number")}
            muted={!person.bmuMemberReference}
          >
            {person.bmuMemberReference ?? t("Not recorded")}
          </InfoField>
          {!compact && (
            <InfoField
              label={t("Fisheries Service number")}
              muted={!person.kefsFisherReference}
            >
              {person.kefsFisherReference ?? t("Not recorded")}
            </InfoField>
          )}
          {!compact && (
            <InfoField
              label={t("Fishing licence number")}
              muted={!person.fishingLicenceReference}
            >
              {person.fishingLicenceReference ?? t("Not recorded")}
            </InfoField>
          )}
          <InfoField label={t("Landed on")}>
            {when(landing.occurredAt)}
            {landing.reportedLate && (
              <span className="block text-sm font-normal text-ink-muted">
                {t("Entered after the landing day")}
              </span>
            )}
          </InfoField>
          {!compact && (
            <InfoField label={t("Recorded at")}>
              {when(landing.recordedAt)}
            </InfoField>
          )}
          {!compact && (
            <InfoField label={t("Fisher phone account")}>
              {person.linkedToAccount
                ? t("Linked; the fisher sees this record")
                : t("Not linked; served at the station")}
            </InfoField>
          )}
          {!compact && landing.vesselType && (
            <InfoField label={t("Boat type")}>
              {landing.vesselType}
              {landing.vesselLengthM
                ? `, ${t("{value} metres", { value: landing.vesselLengthM })}`
                : ""}
            </InfoField>
          )}
          {!compact && landing.registrationRef && (
            <InfoField label={t("Boat registration")}>
              {landing.registrationRef}
            </InfoField>
          )}
          {!compact && landing.crewSize !== null && (
            <InfoField label={t("Crew")}>
              {t("{count} people", { count: landing.crewSize })}
            </InfoField>
          )}
          {!compact && landing.gearType && (
            <InfoField label={t("Gear")}>
              {landing.gearType}
              {landing.gearCount !== null ? ` (${landing.gearCount})` : ""}
            </InfoField>
          )}
          {!compact && landing.fishingGround && (
            <InfoField label={t("Fishing ground")}>
              {landing.fishingGround}
            </InfoField>
          )}
          {!compact && landing.durationHours !== null && (
            <InfoField label={t("Trip length")}>
              {t("{hours} hours", { hours: landing.durationHours })}
            </InfoField>
          )}
        </FieldList>
        <div className="space-y-2">
          <h4 className="text-base font-semibold text-ink">{t("Catches")}</h4>
          <ul className="grid gap-3 sm:grid-cols-2">
            {landing.batches.map((batch) => (
              <li
                className="rounded-lg border border-border bg-surface p-3"
                key={batch.id}
              >
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-base font-semibold text-ink">
                    {batch.speciesName}
                  </span>
                  <Quantity value={String(batch.netKg)} unit={t("kg")} />
                </p>
                <div className="mt-2">
                  <FieldList>
                    <InfoField
                      label={t("Gross")}
                      muted={batch.grossKg === null}
                    >
                      {batch.grossKg === null
                        ? t("Not measured")
                        : `${batch.grossKg} ${t("kg")}`}
                    </InfoField>
                    <InfoField label={t("Tare")} muted={batch.tareKg === null}>
                      {batch.tareKg === null
                        ? t("Not measured")
                        : `${batch.tareKg} ${t("kg")}`}
                    </InfoField>
                    <InfoField label={t("How it was weighed")} wide>
                      {batch.measurementSource === "simulated"
                        ? t("Practice reading, not a real scale")
                        : batch.measurementSource === "manual"
                          ? t("Weight entered by the BMU clerk")
                          : batch.measurementSource}
                    </InfoField>
                  </FieldList>
                </div>
                <SpeciesAssist
                  siteId={siteId}
                  batchId={batch.id}
                  recordedSpecies={batch.speciesName}
                  canAnalyse={landing.canAnalyseSpecies}
                />
              </li>
            ))}
          </ul>
        </div>
        {landing.status === "returned" && latestEvent?.reason && (
          <p className="rounded-lg border border-signal/40 bg-sand/50 p-3 text-sm text-ink">
            <strong>{t("Checker’s reason")}:</strong> {latestEvent.reason}
          </p>
        )}
        {landing.status === "correction_requested" && (
          <div className="rounded-lg border border-signal/40 bg-sand/50 p-3 text-sm text-ink">
            <p className="font-semibold">
              {t("Proposed correction — original checked values remain active")}
            </p>
            {latestEvent?.reason && (
              <p className="mt-1">
                {t("Attendant’s reason")}: {latestEvent.reason}
              </p>
            )}
            {proposal.length > 0 && (
              <ul className="mt-2 list-disc pl-5">
                {proposal.map((batch, index) => (
                  <li key={`${batch.speciesName}-${index}`}>
                    {batch.speciesName}: {batch.netKg} kg
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {landing.reviewEvents.length > 0 && (
          <details className="rounded-lg bg-canvas p-3">
            <summary className="cursor-pointer text-sm font-semibold">
              {t("Change and checking history")}
            </summary>
            <ol className="mt-2 space-y-2">
              {landing.reviewEvents.map((event, index) => {
                const before = snapshotBatches(event.beforeSnapshot);
                const after = snapshotBatches(event.afterSnapshot);
                const changed =
                  JSON.stringify(before) !== JSON.stringify(after);
                const listBatches = (
                  items: Array<{
                    speciesName: string;
                    netKg: number;
                    measurementSource?: string;
                  }>,
                ) =>
                  items
                    .map((batch) => {
                      const source =
                        batch.measurementSource === "simulated"
                          ? t("Simulated reading")
                          : batch.measurementSource === "manual"
                            ? t("Manual weight")
                            : null;
                      return `${batch.speciesName} ${batch.netKg} kg${source ? ` · ${source}` : ""}`;
                    })
                    .join(", ");
                return (
                  <li
                    key={`${event.revision}-${index}`}
                    className="border-l-2 border-border pl-3 text-xs"
                  >
                    <p className="font-semibold">
                      {eventLabel(event.action, t)} · {event.actorName} ·{" "}
                      {new Date(event.createdAt).toLocaleString(dateLocale)}
                    </p>
                    {event.reason && <p>{event.reason}</p>}
                    {before.length > 0 && changed && (
                      <p>
                        {t("Saved version")}: {listBatches(before)}
                      </p>
                    )}
                    {after.length > 0 && changed && (
                      <p>
                        {t("Submitted version")}: {listBatches(after)}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </details>
        )}
        {!compact && landing.canVerify && landing.status === "pending" && (
          <div className="space-y-3">
            <div className="rounded-lg bg-canvas p-3">
              <p className="text-base font-semibold text-ink">
                {t("Before you verify, confirm with the fisher")}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-ink">
                <li>{t("Each weight matches what the scale showed")}</li>
                <li>{t("Each fish name is right")}</li>
                <li>{t("Boat, crew and gear details are right")}</li>
              </ul>
            </div>
            <label className="block text-sm font-medium">
              {t("Return reason (required only when returning)")}
              <Textarea
                className="mt-1"
                maxLength={1000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy}
                onClick={() => onReview("verify", "")}
                size="compact"
                type="button"
              >
                {t("Verify this landing")}
              </Button>
              <Button
                disabled={busy || reason.trim().length < 4}
                onClick={() => onReview("return", reason)}
                size="compact"
                type="button"
                variant="secondary"
              >
                {t("Return for correction")}
              </Button>
            </div>
          </div>
        )}
        {!compact &&
          landing.canVerify &&
          landing.status === "correction_requested" && (
            <div className="space-y-2">
              <label className="block text-sm font-medium">
                {t("Checker note (required to reject)")}
                <Textarea
                  className="mt-1"
                  maxLength={1000}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={busy}
                  onClick={() => onReview("approve_correction", reason)}
                  size="compact"
                  type="button"
                >
                  {t("Approve correction and verify")}
                </Button>
                <Button
                  disabled={busy || reason.trim().length < 4}
                  onClick={() => onReview("reject_correction", reason)}
                  size="compact"
                  type="button"
                  variant="danger"
                >
                  {t("Reject correction; keep original")}
                </Button>
              </div>
            </div>
          )}
        {!compact && landing.status === "pending" && !landing.canVerify && (
          <p className="text-xs text-ink-muted">
            {t(
              "A different authorised checker must verify or return this landing with a reason.",
            )}
          </p>
        )}
      </CardContent>
      <CardFooter className="flex-wrap gap-2">
        <a
          className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-semibold text-brand-strong hover:bg-surface-muted"
          href={`/api/v1/landings/${encodeURIComponent(landing.id)}/slip`}
        >
          {t("Download weighing record {number}", {
            number: landing.reference,
          })}
        </a>
        {landing.status === "returned" && landing.canCorrect && (
          <Button
            disabled={busy}
            onClick={onCorrect}
            size="compact"
            type="button"
          >
            {t("Correct and resubmit")}
          </Button>
        )}
        {landing.status === "verified" && landing.canCorrect && (
          <Button
            disabled={busy}
            onClick={onCorrect}
            size="compact"
            type="button"
            variant="secondary"
          >
            {t("Request a correction")}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
