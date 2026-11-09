"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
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
type TripSummary = {
  occurredAt: string;
  vesselType: string;
  gearType: string;
};
type BatchCheck = {
  netKg: number | null;
  complete: boolean;
  touched: boolean;
  grossBelowTare: boolean;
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

// One page, three flat sections and a summary panel (Paper: "Record a
// landing — desktop"). The save path (idempotency key, safe retry, correction
// endpoint) is unchanged from the earlier step-by-step wizard.
export function LandingCaptureForm({
  siteId,
  participants,
  allowLocalSimulator,
  preferredParticipantId,
  editingLanding,
  onSaved,
  onCancelEdit,
}: Props) {
  const { locale, t } = useReporterLocale();
  const [participantId, setParticipantId] = useState(
    editingLanding?.participant.id ??
      preferredParticipantId ??
      participants[0]?.id ??
      "",
  );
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
  const formRef = useRef<HTMLFormElement>(null);
  const pendingCreate = useRef<{ key: string; payload: LandingPayload } | null>(
    null,
  );
  const selectedParticipant = participants.find(
    (person) => person.id === participantId,
  );
  const isCorrection = editingLanding !== null;
  const [trip, setTrip] = useState<TripSummary>(() =>
    tripDefaults(editingLanding, selectedParticipant),
  );
  const moreTripDetailsOpen = Boolean(
    editingLanding &&
    (editingLanding.crewSize !== null ||
      editingLanding.gearCount !== null ||
      editingLanding.durationHours !== null ||
      editingLanding.vesselLengthM !== null ||
      editingLanding.registrationRef ||
      editingLanding.vesselOwnershipReference),
  );

  function updateBatch(key: string, change: Partial<BatchDraft>) {
    setBatches((current) =>
      current.map((item) => (item.key === key ? { ...item, ...change } : item)),
    );
  }

  function usesSimulator(batch: BatchDraft) {
    return (
      !isCorrection &&
      allowLocalSimulator &&
      batch.measurementSource === "simulated"
    );
  }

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

  // Browser validation for every visible or folded field. A field inside the
  // closed "More trip details" fold is opened first so the message shows.
  function reportFirstInvalidField() {
    const invalid = formRef.current?.querySelector<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input:invalid, select:invalid, textarea:invalid");
    if (!invalid) return false;
    const fold = invalid.closest("details");
    if (fold) fold.open = true;
    invalid.reportValidity();
    return true;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) return;
    setError("");
    if (!connectionUncertain && reportFirstInvalidField()) return;
    if (!participantId) {
      setError(t("Choose a participant before continuing."));
      return;
    }
    const payload =
      connectionUncertain && pendingCreate.current
        ? pendingCreate.current.payload
        : collectPayload();
    if (!payload) {
      setError(
        batches.some((batch) => usesSimulator(batch) && !batch.eventId)
          ? t("Generate a simulated sample before continuing.")
          : t(
              "Check each species name and weight. Your entered values are still here.",
            ),
      );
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
      if (!editingLanding) {
        formRef.current?.reset();
        setBatches([newBatchDraft()]);
        setTrip(tripDefaults(null, selectedParticipant));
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

  const checks = batches.map((batch) =>
    checkBatch(batch, usesSimulator(batch)),
  );
  const completeCount = checks.filter((check) => check.complete).length;
  const totalNet = roundKg(
    checks.reduce(
      (sum, check) => sum + (check.complete ? (check.netKg ?? 0) : 0),
      0,
    ),
  );
  const needsFixing = checks.some((check) => check.touched && !check.complete);
  const landedDate = new Date(trip.occurredAt);
  const landedText = Number.isFinite(landedDate.getTime())
    ? new Intl.DateTimeFormat(locale === "sw" ? "sw-KE" : "en-KE", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(landedDate)
    : t("Not entered");
  const vesselText =
    [trip.vesselType.trim(), trip.gearType.trim()]
      .filter(Boolean)
      .join(" · ") || t("Not entered");
  const kg = (value: number) => `${value} ${t("kg")}`;
  let sectionNumber = 0;

  return (
    <form
      ref={formRef}
      key={`${editingLanding?.id ?? "new"}:${editingLanding?.revision ?? 0}:${participantId}`}
      aria-labelledby="new-landing-heading"
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_25rem]"
      onSubmit={(event) => void save(event)}
      noValidate
    >
      <fieldset
        disabled={busy || connectionUncertain}
        className="min-w-0 divide-y divide-border border-0 p-0"
      >
        <FormSection number={++sectionNumber} title={t("Fisher participant")}>
          <div className="grid gap-4 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] md:items-start">
            <label className="block text-sm font-semibold text-ink">
              {t("Fisher participant")}
              <select
                className={inputClass}
                value={participantId}
                onChange={(event) => {
                  const next = participants.find(
                    (person) => person.id === event.target.value,
                  );
                  setParticipantId(event.target.value);
                  setTrip(tripDefaults(editingLanding, next));
                }}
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
              <span className="mt-1.5 block text-xs font-normal text-ink-muted">
                {t("Only fishers registered at this station")}
              </span>
            </label>
            {selectedParticipant && (
              <div className="space-y-1 rounded-[10px] bg-brand-soft px-4 py-3 text-sm text-ink">
                <p className="font-semibold">
                  {selectedParticipant.linkedToAccount
                    ? t("Linked to a fisher account")
                    : t("Assisted service — no fisher account link")}
                </p>
                <p className="leading-5">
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
          </div>
        </FormSection>

        <FormSection
          number={++sectionNumber}
          title={t("Trip")}
          hint={t(
            "Leave unknown trip details blank; do not enter zero unless zero was measured or reported.",
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("Landing date and time")}
              name="occurredAt"
              type="datetime-local"
              required
              defaultValue={trip.occurredAt}
              onChange={(value) =>
                setTrip((current) => ({ ...current, occurredAt: value }))
              }
            />
            <Field
              label={t("Vessel type")}
              name="vesselType"
              defaultValue={trip.vesselType}
              onChange={(value) =>
                setTrip((current) => ({ ...current, vesselType: value }))
              }
            />
            <Field
              label={t("Gear type")}
              name="gearType"
              defaultValue={trip.gearType}
              onChange={(value) =>
                setTrip((current) => ({ ...current, gearType: value }))
              }
            />
            <Field
              label={t("Fishing ground")}
              name="fishingGround"
              defaultValue={editingLanding?.fishingGround ?? ""}
            />
          </div>
          <details
            className="group rounded-[10px] bg-canvas"
            open={moreTripDetailsOpen}
          >
            <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-[10px] px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              <span>
                <span className="block text-[0.9375rem] font-semibold text-brand-strong">
                  {t("More trip details")}{" "}
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform group-open:rotate-90"
                  >
                    ▸
                  </span>
                </span>
                <span className="block text-[0.8125rem] text-ink-muted">
                  {t(
                    "Crew size, gear count, hours at sea, vessel length, registration and ownership references",
                  )}
                </span>
              </span>
              <span className="shrink-0 text-[0.8125rem] text-ink-muted">
                {t("Optional")}
              </span>
            </summary>
            <div className="grid gap-4 px-4 pb-4 pt-1 sm:grid-cols-2 lg:grid-cols-3">
              <Field
                label={t("Crew size")}
                name="crewSize"
                type="number"
                min="0"
                step="1"
                defaultValue={editingLanding?.crewSize ?? ""}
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
                label={t("Duration (hours)")}
                name="durationHours"
                type="number"
                min="0"
                step="any"
                defaultValue={editingLanding?.durationHours ?? ""}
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
            </div>
          </details>
          <label className="flex min-h-11 items-center gap-3 text-[0.9375rem] text-ink">
            <input
              className="size-5 accent-brand"
              name="reportedLate"
              type="checkbox"
              defaultChecked={editingLanding?.reportedLate ?? false}
            />
            {t("This landing is being entered later than the trip")}
          </label>
        </FormSection>

        <FormSection
          number={++sectionNumber}
          title={t("Species and weights")}
          hint={t("Enter net weight, or gross and tare, in kg.")}
        >
          {batches.map((batch, index) => {
            const check = checks[index];
            const simulated = usesSimulator(batch);
            return (
              <fieldset
                key={batch.key}
                className="space-y-4 rounded-xl border border-border bg-canvas p-4 sm:p-5"
              >
                <legend className="sr-only">
                  {t("Species batch {number}", { number: index + 1 })}
                </legend>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    aria-hidden="true"
                    className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted"
                  >
                    {t("Species batch {number}", { number: index + 1 })}
                  </span>
                  <div className="flex flex-wrap items-center gap-4">
                    {!isCorrection && allowLocalSimulator && (
                      <div
                        aria-label={t("Measurement source")}
                        className="flex gap-1 rounded-[9px] bg-surface-muted p-[3px]"
                        role="radiogroup"
                      >
                        {(
                          [
                            ["manual", t("Manual weight")],
                            ["simulated", t("Simulated reading")],
                          ] as const
                        ).map(([value, label]) => (
                          <label
                            className="flex min-h-[1.875rem] cursor-pointer items-center rounded-[7px] px-3 text-[0.8125rem] font-medium text-ink-muted has-[:checked]:bg-surface has-[:checked]:font-semibold has-[:checked]:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus"
                            key={value}
                          >
                            <input
                              checked={batch.measurementSource === value}
                              className="sr-only"
                              name={`source-${batch.key}`}
                              onChange={() =>
                                updateBatch(batch.key, {
                                  measurementSource: value,
                                  eventId: null,
                                })
                              }
                              type="radio"
                              value={value}
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    )}
                    {!isCorrection && batches.length > 1 && (
                      <button
                        className="min-h-11 rounded-lg px-2 text-[0.8125rem] font-semibold text-danger hover:bg-danger-soft"
                        onClick={() =>
                          setBatches((current) =>
                            current.filter((item) => item.key !== batch.key),
                          )
                        }
                        type="button"
                      >
                        {t("Remove")}
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
                  <div className="min-w-0 sm:col-span-3">
                    <Field
                      label={t("Species name or local fish type")}
                      name={`species-${batch.key}`}
                      value={batch.speciesName}
                      onChange={(value) =>
                        updateBatch(batch.key, { speciesName: value })
                      }
                      required
                    />
                    <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                      {t(
                        "This operator-entered name is saved on the landing. Model suggestions never replace it.",
                      )}
                    </p>
                  </div>
                  {simulated ? (
                    <>
                      <Field
                        label={t("Gross weight (kg; optional)")}
                        name={`simulated-gross-${batch.key}`}
                        type="number"
                        min="0"
                        max="10000"
                        step="0.001"
                        value={batch.simulatedGrossKg}
                        invalid={check.grossBelowTare}
                        onChange={(value) =>
                          updateBatch(batch.key, {
                            simulatedGrossKg: value,
                            eventId: null,
                          })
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
                        invalid={check.grossBelowTare}
                        onChange={(value) =>
                          updateBatch(batch.key, {
                            simulatedTareKg: value,
                            eventId: null,
                          })
                        }
                      />
                      <NetOutput label={t("Net weight (kg)")}>
                        {batch.eventId && check.netKg !== null
                          ? check.netKg
                          : "—"}
                      </NetOutput>
                    </>
                  ) : (
                    <>
                      <Field
                        label={t("Gross weight (kg; optional)")}
                        name={`gross-${batch.key}`}
                        type="number"
                        min="0"
                        max="10000"
                        step="0.001"
                        value={batch.grossKg}
                        invalid={check.grossBelowTare}
                        onChange={(value) =>
                          updateBatch(batch.key, { grossKg: value })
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
                        invalid={check.grossBelowTare}
                        onChange={(value) =>
                          updateBatch(batch.key, { tareKg: value })
                        }
                      />
                      {batch.grossKg.trim() && batch.tareKg.trim() ? (
                        <NetOutput label={t("Net weight (kg)")}>
                          {check.netKg ?? "—"}
                        </NetOutput>
                      ) : (
                        <Field
                          label={t("Net weight (kg)")}
                          name={`net-${batch.key}`}
                          type="number"
                          min="0"
                          max="10000"
                          step="0.001"
                          value={batch.netKg}
                          onChange={(value) =>
                            updateBatch(batch.key, { netKg: value })
                          }
                          required
                        />
                      )}
                    </>
                  )}
                </div>
                {check.grossBelowTare && (
                  <p
                    className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-semibold text-danger"
                    role="alert"
                  >
                    {t("Gross weight must exceed tare weight.")}
                  </p>
                )}
                {simulated && (
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-signal/40 bg-sand/40 p-3">
                    <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-ocean-deep">
                      {t("Local simulator only")}
                    </span>
                    <span className="min-w-0 flex-1 text-xs leading-5 text-ink-muted">
                      {batch.eventId
                        ? t("Sample generated — ready to save")
                        : t(
                            "A simulator-only sample is synthetic and must not be treated as a field scale reading.",
                          )}
                    </span>
                    <button
                      className="min-h-11 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-ocean-deep hover:border-brand"
                      onClick={() => {
                        if (check.grossBelowTare || check.netKg === null) {
                          setError(t("Gross weight must exceed tare weight."));
                          return;
                        }
                        updateBatch(batch.key, {
                          eventId: crypto.randomUUID(),
                        });
                        setError("");
                      }}
                      type="button"
                    >
                      {batch.eventId
                        ? t("Regenerate simulated reading")
                        : t("Generate simulated reading")}
                    </button>
                  </div>
                )}
              </fieldset>
            );
          })}
          {!isCorrection && (
            <button
              className="flex min-h-12 w-full items-center justify-center rounded-xl border-[1.5px] border-dashed border-brand text-[0.9375rem] font-semibold text-brand-strong hover:bg-brand-soft"
              onClick={() =>
                setBatches((current) => [...current, newBatchDraft()])
              }
              type="button"
            >
              + {t("Add species batch")}
            </button>
          )}
          <p className="text-xs leading-5 text-ink-muted">
            {t(
              "Manual entry and the local simulator do not connect to a physical scale.",
            )}
          </p>
        </FormSection>

        {isCorrection && (
          <FormSection
            number={++sectionNumber}
            title={t("Why does this record need correction?")}
          >
            <label className="block text-sm font-semibold text-ink">
              <span className="sr-only">
                {t("Why does this record need correction?")}
              </span>
              <textarea
                className={`${inputClass} min-h-24 py-3`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={1000}
                required
              />
              {editingLanding?.status === "verified" && (
                <span className="mt-1.5 block text-xs font-normal text-ink-muted">
                  {t(
                    "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.",
                  )}
                </span>
              )}
            </label>
          </FormSection>
        )}
      </fieldset>

      <aside
        aria-label={t("Landing summary")}
        className="space-y-5 rounded-2xl border border-border bg-surface p-6 lg:sticky lg:top-6"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
          {t("Landing summary")}
        </p>
        <div className="space-y-1">
          <p className="text-[2.5rem] font-semibold leading-[2.75rem] tracking-[-0.02em] text-ink tabular-nums">
            {kg(totalNet)}
          </p>
          <p className="text-sm text-ink-muted">
            {t("Net weight · {complete} of {total} batches complete", {
              complete: completeCount,
              total: batches.length,
            })}
          </p>
        </div>
        <dl className="space-y-2.5 border-y border-border py-4 text-sm">
          <SummaryRow label={t("Fisher")}>
            {selectedParticipant?.displayName ??
              editingLanding?.participant.displayName ??
              t("Not entered")}
          </SummaryRow>
          <SummaryRow label={t("Landing date and time")}>
            {landedText}
          </SummaryRow>
          <SummaryRow label={t("Vessel type")}>{vesselText}</SummaryRow>
          {batches.map((batch, index) => {
            const check = checks[index];
            return (
              <SummaryRow
                key={batch.key}
                label={
                  batch.speciesName.trim() ||
                  t("Species batch {number}", { number: index + 1 })
                }
                tone={
                  check.complete
                    ? "default"
                    : check.touched
                      ? "danger"
                      : "muted"
                }
              >
                {check.complete && check.netKg !== null
                  ? kg(check.netKg)
                  : check.touched
                    ? t("Needs fixing")
                    : t("Not entered")}
              </SummaryRow>
            );
          })}
        </dl>
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-danger/40 bg-surface p-3 text-sm text-danger"
          >
            {error}
          </p>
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
        <div className="space-y-2.5">
          <button
            className="flex min-h-[3.25rem] w-full items-center justify-center rounded-xl bg-brand px-4 text-base font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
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
          {isCorrection && (
            <button
              className="flex min-h-11 w-full items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-ink hover:bg-surface-muted"
              disabled={busy || connectionUncertain}
              onClick={onCancelEdit}
              type="button"
            >
              {t("Cancel correction")}
            </button>
          )}
          <p className="text-[0.8125rem] leading-5 text-ink-muted">
            {needsFixing && (
              <>{t("Fix the batches marked Needs fixing to save.")} </>
            )}
            {isCorrection
              ? t(
                  "The existing entry stays unchanged until a separate checker reviews your correction.",
                )
              : t(
                  "Saving gives the landing its LDG- number. A different checker then verifies it.",
                )}
          </p>
        </div>
      </aside>
    </form>
  );
}

const inputClass =
  "mt-1.5 block min-h-11 w-full rounded-[10px] border border-border bg-surface px-3 text-base font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus disabled:bg-surface-muted";

function FormSection({
  number,
  title,
  hint,
  children,
}: {
  number: number;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5 py-8 first:pt-2 last:pb-2">
      <div className="space-y-1">
        <h3 className="flex items-center gap-3 text-xl font-semibold text-ink">
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white"
          >
            {number}
          </span>
          {title}
        </h3>
        {hint && (
          <p className="pl-10 text-[0.8125rem] text-ink-muted">{hint}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function NetOutput({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      <output className="mt-1.5 flex min-h-11 items-center rounded-[10px] bg-brand-soft px-3 text-base font-bold tabular-nums text-ink">
        {children}
      </output>
    </label>
  );
}

function SummaryRow({
  label,
  tone = "default",
  children,
}: {
  label: string;
  tone?: "default" | "danger" | "muted";
  children: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="min-w-0 truncate text-ink-muted">{label}</dt>
      <dd
        className={`shrink-0 text-right font-semibold ${tone === "danger" ? "text-danger" : tone === "muted" ? "font-normal text-ink-muted" : "text-ink"}`}
      >
        {children}
      </dd>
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
  invalid = false,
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
  invalid?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      <input
        aria-invalid={invalid || undefined}
        className={`${inputClass} ${invalid ? "border-2 border-danger" : ""}`}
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

function checkBatch(batch: BatchDraft, simulated: boolean): BatchCheck {
  const hasSpecies = batch.speciesName.trim() !== "";
  if (simulated) {
    const gross = parseOptionalNumber(batch.simulatedGrossKg);
    const tare = parseOptionalNumber(batch.simulatedTareKg);
    const grossBelowTare = gross !== null && tare !== null && gross <= tare;
    const netKg =
      gross !== null && tare !== null && !grossBelowTare
        ? roundKg(gross - tare)
        : null;
    return {
      netKg,
      grossBelowTare,
      touched: hasSpecies || batch.eventId !== null,
      complete: hasSpecies && batch.eventId !== null && netKg !== null,
    };
  }
  const gross = parseOptionalNumber(batch.grossKg);
  const tare = parseOptionalNumber(batch.tareKg);
  const typedNet = parseOptionalNumber(batch.netKg);
  const grossBelowTare = gross !== null && tare !== null && tare > gross;
  const netKg =
    gross !== null && tare !== null
      ? grossBelowTare
        ? null
        : roundKg(gross - tare)
      : typedNet !== null && typedNet >= 0
        ? typedNet
        : null;
  const touched =
    hasSpecies ||
    batch.grossKg.trim() !== "" ||
    batch.tareKg.trim() !== "" ||
    batch.netKg.trim() !== "";
  return {
    netKg,
    grossBelowTare,
    touched,
    complete: hasSpecies && netKg !== null,
  };
}

function tripDefaults(
  editingLanding: LandingToCorrect | null,
  participant: Participant | undefined,
): TripSummary {
  return {
    occurredAt: editingLanding
      ? toLocalDateTime(editingLanding.occurredAt)
      : localDateTimeNow(),
    vesselType:
      editingLanding?.vesselType ?? participant?.defaultVesselType ?? "",
    gearType: editingLanding?.gearType ?? participant?.defaultGearType ?? "",
  };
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
