"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LandingCaptureForm } from "./landing-capture-form";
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
  const [participantFormOpen, setParticipantFormOpen] = useState(false);
  const isCorrection = editingLanding !== null;

  function openParticipantForm() {
    setParticipantFormOpen(true);
    window.setTimeout(
      () =>
        document
          .getElementById("participant-form")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      0,
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div className="max-w-2xl space-y-2">
          <h2
            className="text-3xl font-semibold tracking-[-0.02em] text-ink lg:text-[2.5rem] lg:leading-[3rem]"
            id="new-landing-heading"
          >
            {isCorrection
              ? editingLanding.status === "returned"
                ? t("Correct and resubmit landing")
                : t("Request a correction to checked landing")
              : t("Record a landing")}
          </h2>
          <p className="text-base text-ink-muted">
            {isCorrection
              ? t(
                  "The existing entry stays unchanged until a separate checker reviews your correction.",
                )
              : t(
                  "Enter the catch once at the station. A different authorised checker verifies it before it becomes an official record.",
                )}
          </p>
        </div>
        {!isCorrection && (
          <Button
            aria-controls="participant-form"
            aria-expanded={participantFormOpen}
            onClick={() =>
              participantFormOpen
                ? setParticipantFormOpen(false)
                : openParticipantForm()
            }
            type="button"
            variant="secondary"
          >
            {t("Add fisher participant")}
          </Button>
        )}
      </div>
      {participantFormOpen && !isCorrection && (
        <ParticipantForm
          busy={busy}
          onClose={() => setParticipantFormOpen(false)}
          onSubmit={onAddParticipant}
        />
      )}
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
        <section id="landing-capture" aria-labelledby="new-landing-heading">
          <LandingCaptureForm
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
