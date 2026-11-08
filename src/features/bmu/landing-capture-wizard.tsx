"use client";

import { useRef, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Participant = {
  id: string;
  displayName: string;
  externalReference: string | null;
  membershipState: string;
  linkedToAccount: boolean;
  defaultVesselType: string | null;
  defaultVesselLengthM: number | null;
  defaultVesselRegistrationRef: string | null;
  defaultVesselOwnershipReference: string | null;
  defaultGearType: string | null;
  defaultGearCount: number | null;
};
type LandingBatch = {
  id: string;
  speciesName: string;
  grossKg: number | null;
  tareKg: number | null;
  netKg: number;
  measurementSource: string;
};
export type LandingToCorrect = {
  id: string;
  participant: { id: string; displayName: string };
  occurredAt: string;
  reportedLate: boolean;
  vesselType: string | null;
  vesselLengthM: number | null;
  registrationRef: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
  fishingGround: string | null;
  vesselOwnershipReference: string | null;
  durationHours: number | null;
  status: string;
  revision: number;
  batches: LandingBatch[];
};
type BatchDraft = {
  key: string;
  speciesName: string;
  measurementSource: "manual" | "simulated";
  eventId: string | null;
  netKg: string;
  grossKg: string;
  tareKg: string;
  simulatedGrossKg: string;
  simulatedTareKg: string;
};
type LandingPayload = {
  participantId: string;
  occurredAt: string;
  reportedLate: boolean;
  vesselType: string | null;
  vesselLengthM: number | null;
  registrationRef: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
  fishingGround: string | null;
  vesselOwnershipReference: string | null;
  durationHours: number | null;
  batches: Array<{
    speciesName: string;
    measurementSource: "manual" | "simulated";
    eventId?: string;
    netKg: number;
    grossKg?: number;
    tareKg?: number;
  }>;
};
type Props = {
  siteId: string;
  participants: Participant[];
  allowLocalSimulator: boolean;
  preferredParticipantId: string;
  editingLanding: LandingToCorrect | null;
  onSaved: (result: { reference: string; status: string }) => void;
  onCancelEdit: () => void;
};

export function LandingCaptureWizard({
  siteId,
  participants,
  allowLocalSimulator,
  preferredParticipantId,
  editingLanding,
  onSaved,
  onCancelEdit,
}: Props) {
  const { t } = useReporterLocale();
  const [participantId, setParticipantId] = useState(
    editingLanding?.participant.id ??
      preferredParticipantId ??
      participants[0]?.id ??
      "",
  );
  const [step, setStep] = useState(0);
  const [batches, setBatches] = useState<BatchDraft[]>(() =>
    editingLanding
      ? editingLanding.batches.map((batch) => ({
          key: batch.id,
          speciesName: batch.speciesName,
          measurementSource: "manual" as const,
          eventId: null,
          netKg: `${batch.netKg}`,
          grossKg: batch.grossKg === null ? "" : `${batch.grossKg}`,
          tareKg: batch.tareKg === null ? "" : `${batch.tareKg}`,
          simulatedGrossKg: "26",
          simulatedTareKg: "2",
        }))
      : [newBatchDraft()],
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [connectionUncertain, setConnectionUncertain] = useState(false);
  const [reviewPayload, setReviewPayload] = useState<LandingPayload | null>(
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const pendingCreate = useRef<{ key: string; payload: LandingPayload } | null>(
    null,
  );
  const selectedParticipant = participants.find(
    (person) => person.id === participantId,
  );
  const isCorrection = editingLanding !== null;

  function collectPayload(): LandingPayload | null {
    const form = formRef.current;
    if (!form || !participantId) return null;
    const values = new FormData(form);
    const occurredAt = String(values.get("occurredAt") ?? "");
    const occurredDate = new Date(occurredAt);
    if (!Number.isFinite(occurredDate.getTime())) return null;
    const parsedBatches: LandingPayload["batches"] = [];
    for (const batch of batches) {
      const speciesName = batch.speciesName.trim();
      if (!speciesName || speciesName.length > 120) return null;

      if (!isCorrection && batch.measurementSource === "simulated") {
        const grossKg = parseOptionalNumber(batch.simulatedGrossKg);
        const tareKg = parseOptionalNumber(batch.simulatedTareKg);
        if (
          !batch.eventId ||
          grossKg === null ||
          tareKg === null ||
          grossKg <= tareKg
        ) {
          return null;
        }
        parsedBatches.push({
          speciesName,
          measurementSource: "simulated",
          eventId: batch.eventId,
          grossKg,
          tareKg,
          netKg: roundKg(grossKg - tareKg),
        });
        continue;
      }

      const grossKg = parseOptionalNumber(batch.grossKg);
      const tareKg = parseOptionalNumber(batch.tareKg);
      const typedNet = batch.netKg.trim() ? Number(batch.netKg) : null;
      const netKg =
        grossKg !== null && tareKg !== null ? grossKg - tareKg : typedNet;
      if (
        netKg === null ||
        !Number.isFinite(netKg) ||
        netKg < 0 ||
        (batch.netKg.trim() !== "" && typedNet === null) ||
        (batch.grossKg.trim() !== "" && grossKg === null) ||
        (batch.tareKg.trim() !== "" && tareKg === null) ||
        (grossKg !== null && tareKg !== null && tareKg > grossKg)
      ) {
        return null;
      }
      parsedBatches.push({
        speciesName,
        measurementSource: "manual",
        netKg,
        ...(grossKg === null ? {} : { grossKg }),
        ...(tareKg === null ? {} : { tareKg }),
      });
    }
    return {
      participantId,
      occurredAt: occurredDate.toISOString(),
      reportedLate: values.get("reportedLate") === "on",
      vesselType: textValue(values, "vesselType"),
      vesselLengthM: parseOptionalNumber(values.get("vesselLengthM")),
      registrationRef: textValue(values, "registrationRef"),
      crewSize: parseOptionalNumber(values.get("crewSize")),
      gearType: textValue(values, "gearType"),
      gearCount: parseOptionalNumber(values.get("gearCount")),
      fishingGround: textValue(values, "fishingGround"),
      vesselOwnershipReference: textValue(values, "vesselOwnershipReference"),
      durationHours: parseOptionalNumber(values.get("durationHours")),
      batches: parsedBatches,
    };
  }

  function continueStep() {
    const form = formRef.current;
    const section = form?.querySelector<HTMLElement>(
      `[data-capture-step="${step}"]`,
    );
    const controls = section?.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input, select, textarea");
    if (controls) {
      for (const control of controls) {
        if (!control.checkValidity()) {
          control.reportValidity();
          return;
        }
      }
    }
    if (step === 0 && !participantId) {
      setError(t("Choose a participant before continuing."));
      return;
    }
    if (step === 2) {
      const nextPayload = collectPayload();
      if (!nextPayload) {
        setError(
          batches.some(
            (batch) =>
              !isCorrection &&
              batch.measurementSource === "simulated" &&
              !batch.eventId,
          )
            ? t("Generate a simulated sample before continuing.")
            : t(
                "Check each species name and weight. Keep net weight or enter both gross and tare.",
              ),
        );
        return;
      }
      setReviewPayload(nextPayload);
      setError("");
    }
    setStep((current) => Math.min(3, current + 1));
    setError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) return;
    setError("");
    const payload =
      connectionUncertain && pendingCreate.current
        ? pendingCreate.current.payload
        : collectPayload();
    if (!payload) {
      setError(
        batches.some(
          (batch) =>
            !isCorrection &&
            batch.measurementSource === "simulated" &&
            !batch.eventId,
        )
          ? t("Generate a simulated sample before continuing.")
          : t(
              "Check each species name and weight. Your entered values are still here.",
            ),
      );
      setStep(2);
      return;
    }
    if (isCorrection && reason.trim().length < 4) {
      setError(t("Explain what needs correcting in at least four characters."));
      return;
    }
    setBusy(true);
    try {
      let response: Response;
      if (editingLanding) {
        response = await fetch(
          `/api/v1/ops/sites/${encodeURIComponent(siteId)}/landings/${encodeURIComponent(editingLanding.id)}/correction`,
          {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...payload,
              revision: editingLanding.revision,
              reason: reason.trim(),
            }),
          },
        );
      } else {
        const attempt = pendingCreate.current ?? {
          key: crypto.randomUUID(),
          payload,
        };
        pendingCreate.current = attempt;
        response = await fetch(
          `/api/v1/ops/sites/${encodeURIComponent(siteId)}/landings`,
          {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              "Idempotency-Key": attempt.key,
            },
            body: JSON.stringify(attempt.payload),
          },
        );
      }
      if (!response.ok) {
        const message = await apiMessage(
          response,
          t("The landing was not confirmed as saved."),
        );
        if (response.status >= 500 || response.status === 429) {
          if (!editingLanding) setConnectionUncertain(true);
        } else {
          pendingCreate.current = null;
          setConnectionUncertain(false);
        }
        throw new Error(message);
      }
      const result = (await response.json()) as {
        reference?: string;
        id?: string;
        status: string;
      };
      const reference = result.reference ?? t("Saved landing");
      pendingCreate.current = null;
      setConnectionUncertain(false);
      setReason("");
      setStep(0);
      setReviewPayload(null);
      if (!editingLanding) {
        formRef.current?.reset();
        setBatches([newBatchDraft()]);
      }
      onSaved({ reference, status: result.status });
    } catch (cause) {
      if (
        cause instanceof TypeError ||
        (cause instanceof Error &&
          /fetch|network|load failed/i.test(cause.message))
      ) {
        if (!editingLanding) setConnectionUncertain(true);
        setError(
          t(
            "Connection lost before confirmation. Your entry is held here; retry the same save to safely check whether the server stored it.",
          ),
        );
      } else {
        setError(
          cause instanceof Error
            ? cause.message
            : t("The landing was not confirmed as saved."),
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const displayedPayload = reviewPayload;
  const correctionLabel =
    editingLanding?.status === "returned"
      ? t("Correct and resubmit landing")
      : t("Request a correction to checked landing");

  return (
    <section className="space-y-3" aria-labelledby="new-landing-heading">
      <div>
        <h2
          className="text-2xl font-semibold text-ocean-deep"
          id="new-landing-heading"
        >
          {isCorrection ? correctionLabel : t("Record a landing")}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {isCorrection
            ? t(
                "The existing entry stays unchanged until a separate checker reviews your correction.",
              )
            : t(
                "Manual entry and the local simulator do not connect to a physical scale.",
              )}
        </p>
      </div>
      <form
        ref={formRef}
        key={`${editingLanding?.id ?? "new"}:${editingLanding?.revision ?? 0}:${participantId}`}
        className="space-y-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
        onSubmit={(event) => void save(event)}
        noValidate
      >
        {/* Phones: a caption plus a 4-segment rail. Wider screens: labelled steps. */}
        <p
          aria-hidden="true"
          className="text-sm font-semibold text-ocean-deep sm:hidden"
        >
          {t("Step {current} of {total}", { current: step + 1, total: 4 })}
          {" · "}
          {
            [
              t("Participant"),
              t("Trip"),
              t("Species and weights"),
              t("Review and save"),
            ][step]
          }
        </p>
        <ol
          className="grid grid-cols-4 gap-1 text-sm sm:gap-2"
          aria-label={t("Landing entry steps")}
        >
          {[
            t("Participant"),
            t("Trip"),
            t("Species and weights"),
            t("Review and save"),
          ].map((label, index) => (
            <li
              key={label}
              aria-current={index === step ? "step" : undefined}
              className={`h-1.5 rounded-full sm:h-auto sm:rounded-lg sm:px-2 sm:py-2 sm:text-center sm:leading-4 ${index === step ? "bg-brand font-semibold sm:text-white" : index < step ? "bg-brand/50 sm:bg-brand-soft sm:text-brand-strong" : "bg-border sm:bg-canvas sm:text-ink-muted"}`}
            >
              <span className="sr-only sm:not-sr-only">
                {index + 1}. {label}
              </span>
            </li>
          ))}
        </ol>
        <fieldset
          disabled={busy || connectionUncertain}
          className="space-y-5 border-0 p-0"
        >
          <section
            data-capture-step="0"
            hidden={step !== 0}
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              {t("Fisher participant")}
              <select
                className="mt-1 min-h-11 w-full rounded-lg border border-border bg-canvas px-3"
                value={participantId}
                onChange={(event) => setParticipantId(event.target.value)}
                required
              >
                <option value="">{t("Choose participant")}</option>
                {participants.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.displayName}
                    {person.externalReference
                      ? ` · ${person.externalReference}`
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            {selectedParticipant && (
              <div className="space-y-2 rounded-lg bg-canvas p-3 text-sm">
                <p className="font-semibold">
                  {selectedParticipant.linkedToAccount
                    ? t("Linked to a fisher account")
                    : t("Assisted service — no fisher account link")}
                </p>
                <p className="text-xs leading-5 text-ink-muted">
                  {selectedParticipant.linkedToAccount
                    ? t(
                        "Only this linked fisher account can see this participant’s landing records.",
                      )
                    : t(
                        "This participant can receive assisted service. These records will not appear in another fisher’s account.",
                      )}
                </p>
                <p className="text-xs text-ink-muted">
                  {t(
                    "BMU membership and licence details are recorded as supplied, not officially verified.",
                  )}{" "}
                  ·{" "}
                  {selectedParticipant.membershipState === "unverified"
                    ? t("Unverified")
                    : selectedParticipant.membershipState}
                </p>
              </div>
            )}
          </section>

          <section
            data-capture-step="1"
            hidden={step !== 1}
            className="space-y-4"
          >
            <p className="text-sm text-ink-muted">
              {t(
                "Leave unknown trip details blank; do not enter zero unless zero was measured or reported.",
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field
                label={t("Landing date and time")}
                name="occurredAt"
                type="datetime-local"
                required
                defaultValue={
                  editingLanding
                    ? toLocalDateTime(editingLanding.occurredAt)
                    : localDateTimeNow()
                }
              />
              <Field
                label={t("Vessel type")}
                name="vesselType"
                defaultValue={
                  editingLanding?.vesselType ??
                  selectedParticipant?.defaultVesselType ??
                  ""
                }
              />
              <Field
                label={t("Vessel length (m)")}
                name="vesselLengthM"
                type="number"
                min="0"
                step="any"
                defaultValue={
                  editingLanding?.vesselLengthM ??
                  selectedParticipant?.defaultVesselLengthM ??
                  ""
                }
              />
              <Field
                label={t("Registration reference")}
                name="registrationRef"
                defaultValue={
                  editingLanding?.registrationRef ??
                  selectedParticipant?.defaultVesselRegistrationRef ??
                  ""
                }
              />
              <Field
                label={t("Vessel ownership reference")}
                name="vesselOwnershipReference"
                defaultValue={
                  editingLanding?.vesselOwnershipReference ??
                  selectedParticipant?.defaultVesselOwnershipReference ??
                  ""
                }
              />
              <Field
                label={t("Crew size")}
                name="crewSize"
                type="number"
                min="0"
                step="1"
                defaultValue={editingLanding?.crewSize ?? ""}
              />
              <Field
                label={t("Gear type")}
                name="gearType"
                defaultValue={
                  editingLanding?.gearType ??
                  selectedParticipant?.defaultGearType ??
                  ""
                }
              />
              <Field
                label={t("Gear count")}
                name="gearCount"
                type="number"
                min="0"
                step="1"
                defaultValue={
                  editingLanding?.gearCount ??
                  selectedParticipant?.defaultGearCount ??
                  ""
                }
              />
              <Field
                label={t("Fishing ground")}
                name="fishingGround"
                defaultValue={editingLanding?.fishingGround ?? ""}
              />
              <Field
                label={t("Duration (hours)")}
                name="durationHours"
                type="number"
                min="0"
                step="any"
                defaultValue={editingLanding?.durationHours ?? ""}
              />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                className="mt-1"
                name="reportedLate"
                type="checkbox"
                defaultChecked={editingLanding?.reportedLate ?? false}
              />
              {t("This landing is being entered later than the trip")}
            </label>
          </section>

          <section
            data-capture-step="2"
            hidden={step !== 2}
            className="space-y-3"
          >
            <h3 className="text-lg font-semibold">
              {t("Species and weights")}
            </h3>
            {batches.map((batch, index) => (
              <fieldset
                key={batch.key}
                className="space-y-4 rounded-xl border border-border bg-canvas p-3 sm:p-4"
              >
                <legend className="px-1 text-sm font-semibold">
                  {t("Species batch {number}", { number: index + 1 })}
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Field
                      label={t("Species name or local fish type")}
                      name={`species-${batch.key}`}
                      value={batch.speciesName}
                      onChange={(value) =>
                        setBatches((current) =>
                          current.map((item) =>
                            item.key === batch.key
                              ? { ...item, speciesName: value }
                              : item,
                          ),
                        )
                      }
                      required
                    />
                    <p className="mt-1 text-xs leading-5 text-ink-muted">
                      {t(
                        "This operator-entered name is saved on the landing. Model suggestions never replace it.",
                      )}
                    </p>
                  </div>
                  {!isCorrection && allowLocalSimulator && (
                    <label className="block text-sm font-medium text-ink">
                      {t("Measurement source")}
                      <select
                        className="mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-3"
                        value={batch.measurementSource}
                        onChange={(event) =>
                          setBatches((current) =>
                            current.map((item) =>
                              item.key === batch.key
                                ? {
                                    ...item,
                                    measurementSource: event.target.value as
                                      "manual" | "simulated",
                                    eventId: null,
                                  }
                                : item,
                            ),
                          )
                        }
                      >
                        <option value="manual">
                          {t("Operator-entered manual value")}
                        </option>
                        <option value="simulated">
                          {t("Local synthetic sample")}
                        </option>
                      </select>
                    </label>
                  )}
                </div>
                {!isCorrection &&
                allowLocalSimulator &&
                batch.measurementSource === "simulated" ? (
                  <div className="space-y-3 rounded-lg border border-signal/40 bg-sand/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-ocean-deep">
                        {t("Local simulator only")}
                      </span>
                      {batch.eventId && (
                        <span className="text-xs font-semibold text-brand-strong">
                          {t("Sample generated — ready to save")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-5 text-ink-muted">
                      {t(
                        "A simulator-only sample is synthetic and must not be treated as a field scale reading.",
                      )}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field
                        label={t("Gross weight (kg; optional)")}
                        name={`simulated-gross-${batch.key}`}
                        type="number"
                        min="0"
                        max="10000"
                        step="0.001"
                        value={batch.simulatedGrossKg}
                        onChange={(value) =>
                          setBatches((current) =>
                            current.map((item) =>
                              item.key === batch.key
                                ? {
                                    ...item,
                                    simulatedGrossKg: value,
                                    eventId: null,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                      <Field
                        label={t("Tare weight (kg; optional)")}
                        name={`simulated-tare-${batch.key}`}
                        type="number"
                        min="0"
                        max="10000"
                        step="0.001"
                        value={batch.simulatedTareKg}
                        onChange={(value) =>
                          setBatches((current) =>
                            current.map((item) =>
                              item.key === batch.key
                                ? {
                                    ...item,
                                    simulatedTareKg: value,
                                    eventId: null,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </div>
                    {batch.eventId && (
                      <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                        <div className="min-h-20 rounded-lg border border-border bg-surface px-2 py-3">
                          <dt className="text-sm font-medium text-ink-muted">
                            {t("Gross")}
                          </dt>
                          <dd className="mt-2 text-lg font-semibold tabular-nums">
                            {batch.simulatedGrossKg} {t("kg")}
                          </dd>
                        </div>
                        <div className="min-h-20 rounded-lg border border-border bg-surface px-2 py-3">
                          <dt className="text-sm font-medium text-ink-muted">
                            {t("Tare")}
                          </dt>
                          <dd className="mt-2 text-lg font-semibold tabular-nums">
                            {batch.simulatedTareKg} {t("kg")}
                          </dd>
                        </div>
                        <div className="min-h-20 rounded-lg bg-brand-soft px-2 py-3 text-brand-strong">
                          <dt className="text-sm font-semibold">
                            {t("Net")}
                          </dt>
                          <dd className="mt-2 text-xl font-bold tabular-nums">
                            {roundKg(
                              Number(batch.simulatedGrossKg) -
                                Number(batch.simulatedTareKg),
                            )}{" "}
                            {t("kg")}
                          </dd>
                        </div>
                      </dl>
                    )}
                    <button
                      className="min-h-11 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-ocean-deep hover:border-brand"
                      onClick={() => {
                        const grossKg = parseOptionalNumber(
                          batch.simulatedGrossKg,
                        );
                        const tareKg = parseOptionalNumber(
                          batch.simulatedTareKg,
                        );
                        if (
                          grossKg === null ||
                          tareKg === null ||
                          grossKg <= tareKg
                        ) {
                          setError(t("Gross weight must exceed tare weight."));
                          return;
                        }
                        setBatches((current) =>
                          current.map((item) =>
                            item.key === batch.key
                              ? { ...item, eventId: crypto.randomUUID() }
                              : item,
                          ),
                        );
                        setError("");
                      }}
                      type="button"
                    >
                      {batch.eventId
                        ? t("Regenerate simulated reading")
                        : t("Generate simulated reading")}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 text-sm">
                      <span className="font-semibold">
                        {t("Manual weight")}
                      </span>
                      <span className="text-xs text-ink-muted">
                        {t(
                          "Manual entry and the local simulator do not connect to a physical scale.",
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <Field
                        label={t("Gross weight (kg; optional)")}
                        name={`gross-${batch.key}`}
                        type="number"
                        min="0"
                        max="10000"
                        step="0.001"
                        value={batch.grossKg}
                        onChange={(value) =>
                          setBatches((current) =>
                            current.map((item) =>
                              item.key === batch.key
                                ? { ...item, grossKg: value }
                                : item,
                            ),
                          )
                        }
                      />
                      <Field
                        label={t("Tare weight (kg; optional)")}
                        name={`tare-${batch.key}`}
                        type="number"
                        min="0"
                        max="10000"
                        step="0.001"
                        value={batch.tareKg}
                        onChange={(value) =>
                          setBatches((current) =>
                            current.map((item) =>
                              item.key === batch.key
                                ? { ...item, tareKg: value }
                                : item,
                            ),
                          )
                        }
                      />
                      <div className="col-span-2 sm:col-span-1">
                        <Field
                          label={t("Net weight (kg)")}
                          name={`net-${batch.key}`}
                          type="number"
                          min="0"
                          max="10000"
                          step="0.001"
                          value={batch.netKg}
                          onChange={(value) =>
                            setBatches((current) =>
                              current.map((item) =>
                                item.key === batch.key
                                  ? { ...item, netKg: value }
                                  : item,
                              ),
                            )
                          }
                          required={
                            !batch.grossKg.trim() || !batch.tareKg.trim()
                          }
                        />
                      </div>
                    </div>
                    <WeightPreview
                      grossKg={batch.grossKg}
                      tareKg={batch.tareKg}
                      netKg={batch.netKg}
                    />
                  </div>
                )}
                {!isCorrection && (
                  <button
                    className="min-h-11 rounded-lg border border-border px-3 text-sm"
                    onClick={() =>
                      setBatches((current) =>
                        current.length > 1
                          ? current.filter((item) => item.key !== batch.key)
                          : current,
                      )
                    }
                    type="button"
                  >
                    {t("Remove")}
                  </button>
                )}
              </fieldset>
            ))}
            {!isCorrection && (
              <button
                className="min-h-11 rounded-lg border border-border px-3 text-sm font-semibold"
                onClick={() =>
                  setBatches((current) => [...current, newBatchDraft()])
                }
                type="button"
              >
                {t("Add species batch")}
              </button>
            )}
            <p className="text-xs leading-5 text-ink-muted">
              {t(
                "Manual entry and the local simulator do not connect to a physical scale.",
              )}
            </p>
          </section>

          <section
            data-capture-step="3"
            hidden={step !== 3}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold">
              {t("Review before saving")}
            </h3>
            <div className="space-y-3 rounded-xl bg-canvas p-4 text-sm">
              <p>
                <strong>{t("Participant")}:</strong>{" "}
                {selectedParticipant?.displayName ??
                  editingLanding?.participant.displayName}{" "}
                ·{" "}
                {selectedParticipant?.linkedToAccount
                  ? t("Linked to a fisher account")
                  : t("Assisted service — no fisher account link")}
              </p>
              {displayedPayload && (
                <>
                  <p>
                    <strong>{t("Landing date and time")}:</strong>{" "}
                    {new Date(displayedPayload.occurredAt).toLocaleString()}
                  </p>
                  <div>
                    <p className="font-semibold">{t("Species and weights")}</p>
                    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                      {displayedPayload.batches.map((batch, index) => (
                        <li
                          className="overflow-hidden rounded-lg border border-border bg-surface"
                          key={`${batch.speciesName}-${index}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-muted px-3 py-2">
                            <span className="font-semibold">
                              {batch.speciesName}
                            </span>
                            <span className="text-xs font-medium text-ink-muted">
                              {t("Measurement source")}:{" "}
                              {batch.measurementSource === "simulated"
                                ? t(
                                    "Local synthetic sample — not a device reading",
                                  )
                                : t(
                                    "Entered by operator — scale not connected to Mvuvi",
                                  )}
                            </span>
                            {batch.grossKg !== undefined &&
                              batch.tareKg !== undefined && (
                                <Badge
                                  className="text-[0.7rem]"
                                  variant="outline"
                                >
                                  Derived from gross minus tare
                                </Badge>
                              )}
                          </div>
                          <dl className="grid grid-cols-3 gap-px bg-border text-center">
                            <div className="bg-surface px-2 py-2">
                              <dt className="text-xs text-ink-muted">
                                {t("Gross")}
                              </dt>
                              <dd className="mt-1 text-sm font-semibold tabular-nums">
                                {batch.grossKg === undefined
                                  ? t("Not measured")
                                  : `${batch.grossKg} ${t("kg")}`}
                              </dd>
                            </div>
                            <div className="bg-surface px-2 py-2">
                              <dt className="text-xs text-ink-muted">
                                {t("Tare")}
                              </dt>
                              <dd className="mt-1 text-sm font-semibold tabular-nums">
                                {batch.tareKg === undefined
                                  ? t("Not measured")
                                  : `${batch.tareKg} ${t("kg")}`}
                              </dd>
                            </div>
                            <div className="bg-brand-soft px-2 py-2 text-brand-strong">
                              <dt className="text-xs">{t("Net")}</dt>
                              <dd className="mt-1 text-sm font-bold tabular-nums">
                                {batch.netKg} {t("kg")}
                              </dd>
                            </div>
                          </dl>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {t(
                      "Unknown details remain blank. A separate checker must verify this landing.",
                    )}
                  </p>
                </>
              )}
            </div>
            {isCorrection && (
              <label className="block text-sm font-medium">
                {t("Why does this record need correction?")}
                <textarea
                  className="mt-1 min-h-24 w-full rounded-lg border border-border p-3"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={1000}
                  required
                />
                {editingLanding?.status === "verified" && (
                  <span className="mt-1 block text-xs text-ink-muted">
                    {t(
                      "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.",
                    )}
                  </span>
                )}
              </label>
            )}
            {connectionUncertain && (
              <p
                role="status"
                className="rounded-lg border border-signal/40 bg-sand/50 p-3 text-sm text-ink"
              >
                {t(
                  "Not yet confirmed by server. Do not change this draft; retry the same save safely.",
                )}
              </p>
            )}
          </section>
        </fieldset>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-danger/40 bg-surface p-3 text-sm text-danger"
          >
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex gap-2">
            {step > 0 && (
              <button
                className="min-h-11 rounded-lg border border-border px-4 font-semibold"
                disabled={busy || connectionUncertain}
                onClick={() => setStep((current) => Math.max(0, current - 1))}
                type="button"
              >
                {t("Back")}
              </button>
            )}
            {isCorrection && (
              <button
                className="min-h-11 rounded-lg border border-border px-4 font-semibold"
                disabled={busy || connectionUncertain}
                onClick={onCancelEdit}
                type="button"
              >
                {t("Cancel correction")}
              </button>
            )}
          </div>
          {step < 3 ? (
            <button
              className="min-h-11 rounded-lg bg-brand px-5 font-semibold text-white shadow-sm hover:bg-brand-strong disabled:opacity-60"
              disabled={busy || connectionUncertain}
              onClick={(event) => {
                event.preventDefault();
                continueStep();
              }}
              type="button"
            >
              {t("Continue")}
            </button>
          ) : (
            <button
              className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
              disabled={busy}
              type="submit"
            >
              {busy
                ? t("Saving…")
                : connectionUncertain
                  ? t("Retry same save")
                  : isCorrection
                    ? editingLanding?.status === "returned"
                      ? t("Resubmit for checking")
                      : t("Submit correction for checking")
                    : t("Save landing for checking")}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

function WeightPreview({
  grossKg,
  tareKg,
  netKg,
}: {
  grossKg: string;
  tareKg: string;
  netKg: string;
}) {
  const { t } = useReporterLocale();
  const gross = parseOptionalNumber(grossKg);
  const tare = parseOptionalNumber(tareKg);
  const typedNet = parseOptionalNumber(netKg);
  const net =
    gross !== null && tare !== null
      ? gross >= tare
        ? roundKg(gross - tare)
        : null
      : typedNet;
  const display = (value: number | null) =>
    value === null ? t("Not measured") : `${value} ${t("kg")}`;
  const derived = gross !== null && tare !== null && gross >= tare;
  const grossLessThanTare = gross !== null && tare !== null && gross < tare;
  return (
    <div className="space-y-1">
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="min-h-20 rounded-lg border border-border bg-surface px-2 py-3">
          <dt className="text-sm font-medium text-ink-muted">
            {t("Gross")}
          </dt>
          <dd className="mt-2 text-lg font-semibold tabular-nums">
            {display(gross)}
          </dd>
        </div>
        <div className="min-h-20 rounded-lg border border-border bg-surface px-2 py-3">
          <dt className="text-sm font-medium text-ink-muted">
            {t("Tare")}
          </dt>
          <dd className="mt-2 text-lg font-semibold tabular-nums">
            {display(tare)}
          </dd>
        </div>
        <div className="min-h-20 rounded-lg bg-brand-soft px-2 py-3 text-brand-strong">
          <dt className="text-sm font-semibold">
            {t("Net")}
          </dt>
          <dd className="mt-2 text-xl font-bold tabular-nums">{display(net)}</dd>
        </div>
      </dl>
      {grossLessThanTare && (
        <p className="text-xs leading-5 text-ink-muted text-center">
          Gross weight is smaller than tare weight, so net weight is not
          measured.
        </p>
      )}
      {derived && (
        <p className="text-center">
          <Badge className="text-[0.7rem]" variant="outline">
            Derived from gross minus tare
          </Badge>
        </p>
      )}
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  value,
  defaultValue,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string | number;
  min?: string;
  max?: string;
  step?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input
        className="mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-3"
        name={name}
        type={type}
        required={required}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onChange={
          onChange ? (event) => onChange(event.target.value) : undefined
        }
        inputMode={
          type === "number" ? (step === "1" ? "numeric" : "decimal") : undefined
        }
        min={min}
        max={max}
        step={step}
      />
    </label>
  );
}

function newBatchDraft(): BatchDraft {
  return {
    key: crypto.randomUUID(),
    speciesName: "",
    measurementSource: "manual",
    eventId: null,
    netKg: "",
    grossKg: "",
    tareKg: "",
    simulatedGrossKg: "26",
    simulatedTareKg: "2",
  };
}
function roundKg(value: number) {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}
function parseOptionalNumber(
  value: FormDataEntryValue | string | null,
): number | null {
  if (value === null || typeof value !== "string" || value.trim() === "")
    return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
function textValue(form: FormData, name: string): string | null {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function localDateTimeNow() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}
function toLocalDateTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return localDateTimeNow();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}
async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}
