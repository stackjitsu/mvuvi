"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LandingCaptureWizard } from "./landing-capture-wizard";
import type { Landing, Participant } from "./landing-types";
import { ParticipantForm } from "./participant-form";

export function CaptureView({
  siteId,
  busy,
  participants,
  allowLocalSimulator,
  preferredParticipantId,
  editingLanding,
  onAddParticipant,
  onSaved,
  onCancelEdit,
}: {
  siteId: string;
  busy: boolean;
  participants: Participant[];
  allowLocalSimulator: boolean;
  preferredParticipantId: string;
  editingLanding: Landing | null;
  onAddParticipant: (event: FormEvent<HTMLFormElement>) => void;
  onSaved: (result: { reference: string; status: string }) => void;
  onCancelEdit: () => void;
}) {
  const { t } = useReporterLocale();

  function openParticipantForm() {
    const details = document.getElementById("participant-form-details");
    if (details instanceof HTMLDetailsElement) {
      details.open = true;
      details.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <>
      <ParticipantForm busy={busy} onSubmit={onAddParticipant} />
      {participants.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          <p className="font-semibold text-ink">{t("No participants yet")}</p>
          <p className="mt-1">
            {t(
              "Add a fisher participant to start recording landings for this site.",
            )}
          </p>
          <Button className="mt-3" onClick={openParticipantForm} size="compact">
            {t("Add participant")}
          </Button>
        </div>
      ) : (
        <section
          className="space-y-3"
          id="landing-capture"
          aria-labelledby="new-landing-heading"
        >
          <LandingCaptureWizard
            key={`${siteId}:${preferredParticipantId}:${editingLanding?.id ?? "new"}:${editingLanding?.revision ?? 0}`}
            siteId={siteId}
            participants={participants}
            allowLocalSimulator={allowLocalSimulator}
            preferredParticipantId={preferredParticipantId}
            editingLanding={editingLanding}
            onSaved={onSaved}
            onCancelEdit={onCancelEdit}
          />
        </section>
      )}
    </>
  );
}
