"use client";

import { useState } from "react";
import {
  Field as InfoField,
  FieldList,
  RecordPlate,
  StatusLine,
} from "@/components/record-ui";
import {
  nextReferralStatus,
  referralActions,
  type ReferralAction,
  type ReferralStatus,
} from "@/server/application/ops/referral-status";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

// Shared by survey referrals and drone hotspot-cell referrals: the same
// record, trail and package download.

export type ReferralSummary = {
  id: string;
  /** Official number, e.g. REF-2026-00002. */
  officialNumber: string;
  status: string;
  recipientCategory: string;
  summary: string;
  createdAt: string;
};

export function recipientLabel(value: string, t: (key: MessageKey) => string) {
  if (value === "site_partner") return t("Site partner");
  if (value === "local_authority") return t("Local authority");
  if (value === "environmental_agency") return t("Environmental agency");
  return value;
}

const referralStepLabels: Record<ReferralAction, MessageKey> = {
  sent_by_operator: "Record that it was sent",
  acknowledged: "Record that they acknowledged it",
  actioned: "Record that action was taken",
  returned: "Record that it was sent back",
};

const referralStatusText: Record<ReferralStatus, MessageKey> = {
  prepared: "Prepared, not yet sent",
  sent_by_operator: "Sent by the operator, waiting for a reply",
  acknowledged: "Acknowledged by the receiving organisation",
  actioned: "Action taken by the receiving organisation",
  returned: "Sent back by the receiving organisation",
};

// The referral handoff: official number, who it is for, and the next step the
// operator can record. Mvuvi records what the operator reports; it never sends.
export function ReferralPanel({
  referral,
  busy,
  canRecord,
  onStep,
  packageHref,
}: {
  referral: ReferralSummary;
  busy: boolean;
  canRecord: boolean;
  onStep: (action: ReferralAction, note: string) => void;
  packageHref: string;
}) {
  const { t } = useReporterLocale();
  const [note, setNote] = useState("");
  const status = (referralActions as readonly string[]).includes(
    referral.status,
  )
    ? (referral.status as ReferralStatus)
    : "prepared";
  const nextSteps = referralActions.filter(
    (action) => nextReferralStatus(status, action) !== null,
  );
  const tone =
    status === "actioned"
      ? "done"
      : status === "returned"
        ? "returned"
        : "waiting";
  return (
    <section
      aria-label={t("Referral {number}", { number: referral.officialNumber })}
      className="space-y-4 rounded-lg border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <RecordPlate
          label={t("Referral number")}
          number={referral.officialNumber}
          size="sm"
        />
        <StatusLine tone={tone}>{t(referralStatusText[status])}</StatusLine>
      </div>
      <FieldList columns={1}>
        <InfoField label={t("Intended recipient")}>
          {recipientLabel(referral.recipientCategory, t)}
        </InfoField>
        <InfoField label={t("Referral summary")}>{referral.summary}</InfoField>
      </FieldList>
      {canRecord && nextSteps.length > 0 && (
        <div className="space-y-3">
          <label className="block text-sm font-medium text-ink">
            {t("Note for this step (optional)")}
            <textarea
              className="mt-1 min-h-20 w-full rounded-lg border border-input bg-surface px-3 py-2 text-base"
              maxLength={1000}
              onChange={(event) => setNote(event.target.value)}
              value={note}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {nextSteps.map((action, index) => (
              <button
                className={`min-h-12 rounded-lg px-4 text-base font-medium disabled:opacity-50 ${index === 0 ? "bg-brand text-white hover:bg-brand-strong" : "border border-border bg-surface text-ink hover:bg-surface-muted"}`}
                disabled={busy}
                key={action}
                onClick={() => {
                  onStep(action, note.trim());
                  setNote("");
                }}
                type="button"
              >
                {t(referralStepLabels[action])}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="text-sm leading-6 text-ink-muted">
        {t(
          "Mvuvi does not send referrals. Record each step after you have contacted the organisation yourself.",
        )}
      </p>
      <a
        className="inline-flex min-h-12 items-center rounded-lg border border-border px-4 text-base font-medium text-brand-strong hover:bg-surface-muted"
        href={packageHref}
      >
        {t("Download referral package {number}", {
          number: referral.officialNumber,
        })}
      </a>
    </section>
  );
}
