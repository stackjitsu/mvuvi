"use client";

import { useRef, useState, type FormEvent } from "react";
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
  netKg: string;
  grossKg: string;
  tareKg: string;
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
    netKg: number;
    grossKg?: number;
    tareKg?: number;
  }>;
};
type Props = {
  siteId: string;
  participants: Participant[];
  preferredParticipantId: string;
  editingLanding: LandingToCorrect | null;
  onSaved: (result: { reference: string; status: string }) => void;
  onCancelEdit: () => void;
};

export function LandingCaptureWizard({
  siteId,
  participants,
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
          netKg: `${batch.netKg}`,
          grossKg: batch.grossKg === null ? "" : `${batch.grossKg}`,
          tareKg: batch.tareKg === null ? "" : `${batch.tareKg}`,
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
      const grossKg = parseOptionalNumber(batch.grossKg);
      const tareKg = parseOptionalNumber(batch.tareKg);
      const typedNet = batch.netKg.trim() ? Number(batch.netKg) : null;
      const netKg =
        grossKg !== null && tareKg !== null ? grossKg - tareKg : typedNet;
      if (
        !speciesName ||
        speciesName.length > 120 ||
        netKg === null ||
        !Number.isFinite(netKg) ||
        netKg < 0 ||
        (batch.grossKg.trim() !== "" && grossKg === null) ||
        (batch.tareKg.trim() !== "" && tareKg === null) ||
        (grossKg !== null && tareKg !== null && tareKg > grossKg)
      ) {
        return null;
      }
      parsedBatches.push({
        speciesName,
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
          t(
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
        t(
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
      const reference =
        result.reference ??
        (result.id
          ? `LAND-${result.id.slice(0, 8).toUpperCase()}`
          : t("Saved landing"));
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
                "Use manual station entry unless a separately authorised measurement device is connected.",
              )}
        </p>
      </div>
      <form
        ref={formRef}
        key={`${editingLanding?.id ?? "new"}:${editingLanding?.revision ?? 0}:${participantId}`}
        className="space-y-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
        onSubmit={(event) => void save(event)}
      >
        <ol
          className="grid grid-cols-4 gap-2 text-xs sm:text-sm"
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
              className={`rounded-lg px-2 py-2 text-center ${index === step ? "bg-brand font-semibold text-white" : "bg-canvas text-ink-muted"}`}
            >
              {index + 1}. {label}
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
                className="grid gap-3 rounded-xl bg-canvas p-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]"
              >
                <legend className="px-1 text-sm font-semibold">
                  {t("Species batch {number}", { number: index + 1 })}
                </legend>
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
                <Field
                  label={t("Net weight (kg)")}
                  name={`net-${batch.key}`}
                  type="number"
                  min="0"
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
                  required={!batch.grossKg.trim() || !batch.tareKg.trim()}
                />
                <Field
                  label={t("Gross weight (kg; optional)")}
                  name={`gross-${batch.key}`}
                  type="number"
                  min="0"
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
                {!isCorrection && (
                  <button
                    className="min-h-11 self-end rounded-lg border border-border px-3 text-sm"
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
                "Manual entry is not a connected scale. Device readings are optional and not field-ready here.",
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
                    <ul className="mt-1 list-disc pl-5">
                      {displayedPayload.batches.map((batch, index) => (
                        <li key={`${batch.speciesName}-${index}`}>
                          {batch.speciesName}: {batch.netKg} {t("kg")}{" "}
                          {t("Net")}
                          {batch.grossKg === undefined
                            ? ` · ${t("manual entry")}`
                            : ` · ${t("gross")}: ${batch.grossKg} ${t("kg")}, ${t("tare")}: ${batch.tareKg ?? t("unknown")} ${t("kg")}`}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {t(
                      "Unknown details remain blank. Weights are manually entered and require a separate check.",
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
                      "The checked values remain active until the checker approves. The old version and this proposal are kept in history.",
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
              className="min-h-11 rounded-lg border border-border px-4 font-semibold text-ink"
              disabled={busy || connectionUncertain}
              onClick={continueStep}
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

function Field({
  label,
  name,
  type = "text",
  required,
  value,
  defaultValue,
  min,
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
        min={min}
        step={step}
      />
    </label>
  );
}

function newBatchDraft(): BatchDraft {
  return {
    key: crypto.randomUUID(),
    speciesName: "",
    netKg: "",
    grossKg: "",
    tareKg: "",
  };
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
