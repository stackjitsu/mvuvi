"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Site = { id: string; name: string; capabilities: string[] };
type Participant = {
  id: string;
  displayName: string;
  externalReference: string | null;
  membershipState: string;
  bmuMemberReference: string | null;
  kefsFisherReference: string | null;
  fishingLicenceReference: string | null;
  fishingLicenceState: string;
  fishingLicenceValidUntil: string | null;
  profileSource: string;
  defaultVesselType: string | null;
  defaultVesselLengthM: number | null;
  defaultVesselRegistrationRef: string | null;
  defaultVesselOwnershipReference: string | null;
  defaultGearType: string | null;
  defaultGearCount: number | null;
  linkedToAccount: boolean;
};
type Batch = {
  id: string;
  speciesName: string;
  grossKg: number | null;
  tareKg: number | null;
  netKg: number;
  measurementSource: string;
};
type Landing = {
  id: string;
  participant: Pick<
    Participant,
    | "id"
    | "displayName"
    | "externalReference"
    | "bmuMemberReference"
    | "kefsFisherReference"
    | "fishingLicenceReference"
    | "membershipState"
  >;
  occurredAt: string;
  recordedAt: string;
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
  canVerify: boolean;
  batches: Batch[];
};
type BatchDraft = {
  key: string;
  speciesName: string;
  netKg: string;
  grossKg: string;
  tareKg: string;
};

export function BmuWorkspace() {
  const { locale, t } = useReporterLocale();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [landings, setLandings] = useState<Landing[]>([]);
  const [participantId, setParticipantId] = useState("");
  const [batches, setBatches] = useState<BatchDraft[]>([newBatchDraft()]);
  const [loadingSites, setLoadingSites] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSiteData = useCallback(
    async (selectedSiteId: string) => {
      setLoadingData(true);
      setError("");
      try {
        const [participantResponse, landingResponse] = await Promise.all([
          fetch(
            `/api/v1/ops/sites/${encodeURIComponent(selectedSiteId)}/participants`,
            { credentials: "same-origin", cache: "no-store" },
          ),
          fetch(
            `/api/v1/ops/sites/${encodeURIComponent(selectedSiteId)}/landings`,
            { credentials: "same-origin", cache: "no-store" },
          ),
        ]);
        if (!participantResponse.ok || !landingResponse.ok)
          throw new Error(t("BMU station data could not be loaded."));
        const [participantResult, landingResult] = await Promise.all([
          participantResponse.json() as Promise<{ items: Participant[] }>,
          landingResponse.json() as Promise<{ items: Landing[] }>,
        ]);
        setParticipants(participantResult.items);
        setLandings(landingResult.items);
        setParticipantId((current) =>
          current &&
          participantResult.items.some((person) => person.id === current)
            ? current
            : (participantResult.items[0]?.id ?? ""),
        );
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : t("BMU station data could not be loaded."),
        );
      } finally {
        setLoadingData(false);
      }
    },
    [t],
  );

  useEffect(() => {
    let active = true;
    void fetch("/api/v1/bmu/sites", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(t("Assigned BMU sites could not be loaded."));
        return (await response.json()) as { items: Site[] };
      })
      .then((result) => {
        if (!active) return;
        setSites(result.items);
        setSiteId(result.items[0]?.id ?? "");
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : t("Assigned BMU sites could not be loaded."),
          );
      })
      .finally(() => {
        if (active) setLoadingSites(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  useEffect(() => {
    if (!siteId) return;
    const timer = window.setTimeout(() => void loadSiteData(siteId), 0);
    return () => window.clearTimeout(timer);
  }, [siteId, loadSiteData]);

  const site = sites.find((item) => item.id === siteId);
  const canRecord = site?.capabilities.includes("landing_attendant") ?? false;
  const selectedParticipant = participants.find(
    (person) => person.id === participantId,
  );
  const pendingCount = useMemo(
    () => landings.filter((landing) => landing.status === "pending").length,
    [landings],
  );

  async function addParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) return;
    setBusy(true);
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const body = Object.fromEntries(form.entries());
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/participants`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("Participant could not be added.")),
        );
      const result = (await response.json()) as { participant: Participant };
      formElement.reset();
      setNotice(
        t("Participant added. Membership and licence remain unverified."),
      );
      await loadSiteData(siteId);
      setParticipantId(result.participant.id);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Participant could not be added."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function recordLanding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId || !participantId) return;
    setBusy(true);
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const occurredAt = String(form.get("occurredAt") ?? "");
    const landingBatches = batches.map((batch) => {
      const grossKg = optionalNumber(batch.grossKg);
      const tareKg = optionalNumber(batch.tareKg);
      const netKg =
        grossKg !== null && tareKg !== null
          ? grossKg - tareKg
          : batch.netKg.trim()
            ? Number(batch.netKg)
            : Number.NaN;
      return {
        speciesName: batch.speciesName.trim(),
        netKg,
        ...(grossKg === null ? {} : { grossKg }),
        ...(tareKg === null ? {} : { tareKg }),
      };
    });
    const body = {
      participantId,
      occurredAt: Number.isFinite(new Date(occurredAt).getTime())
        ? new Date(occurredAt).toISOString()
        : "",
      reportedLate: form.get("reportedLate") === "on",
      vesselType: textValue(form, "vesselType"),
      vesselLengthM: optionalNumber(form.get("vesselLengthM")),
      registrationRef: textValue(form, "registrationRef"),
      crewSize: optionalNumber(form.get("crewSize")),
      gearType: textValue(form, "gearType"),
      gearCount: optionalNumber(form.get("gearCount")),
      fishingGround: textValue(form, "fishingGround"),
      vesselOwnershipReference: textValue(form, "vesselOwnershipReference"),
      durationHours: optionalNumber(form.get("durationHours")),
      batches: landingBatches,
    };
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/landings`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("Landing could not be saved.")),
        );
      formElement.reset();
      setBatches([newBatchDraft()]);
      setNotice(t("Landing saved as pending verification."));
      await loadSiteData(siteId);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Landing could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyLanding(landing: Landing) {
    if (!siteId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/landings/${encodeURIComponent(landing.id)}/verify`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: landing.revision }),
        },
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("Landing could not be verified.")),
        );
      setNotice(t("Landing verified by a separate checker."));
      await loadSiteData(siteId);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Landing could not be verified."),
      );
    } finally {
      setBusy(false);
    }
  }

  const dateLocale = locale === "sw" ? "sw-KE" : "en-KE";
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pb-10 pt-6 sm:px-8">
      <header className="rounded-2xl bg-ocean-deep p-6 text-white sm:p-8">
        <p className="text-sm font-semibold text-seafoam">
          {t("BMU operations")}
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          {t("BMU landing station")}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/80">
          {t(
            "Record trip context and species weights once at the station. A different authorised checker handles verification; this station does not issue financial receipts.",
          )}
        </p>
      </header>
      {loadingSites ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t("Loading BMU sites…")}
        </p>
      ) : error && sites.length === 0 ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-surface p-4 text-sm text-danger"
        >
          {error}
        </p>
      ) : sites.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
          {t(
            "No BMU sites are assigned to your account. Ask a site administrator to grant attendant or checker access.",
          )}
        </p>
      ) : (
        <>
          <label className="block max-w-xl text-sm font-semibold">
            {t("Assigned BMU site")}
            <select
              className="mt-2 min-h-12 w-full rounded-xl border border-border bg-surface px-3"
              value={siteId}
              onChange={(event) => setSiteId(event.target.value)}
            >
              {sites.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label={t("Fisher participants")}
              value={participants.length.toLocaleString(locale)}
            />
            <Stat
              label={t("Pending verification")}
              value={pendingCount.toLocaleString(locale)}
            />
            <Stat
              label={t("Recent landing records")}
              value={landings.length.toLocaleString(locale)}
            />
          </div>
          {(error || notice) && (
            <p
              aria-live="polite"
              className={`rounded-lg p-3 text-sm ${error ? "border border-danger/40 bg-surface text-danger" : "bg-brand-soft"}`}
            >
              {error || notice}
            </p>
          )}
          {loadingData ? (
            <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
              {t("Loading BMU station records…")}
            </p>
          ) : (
            <>
              {canRecord && (
                <ParticipantForm busy={busy} onSubmit={addParticipant} />
              )}
              {canRecord && participants.length > 0 && (
                <section
                  className="space-y-3"
                  aria-labelledby="new-landing-heading"
                >
                  <div>
                    <h2
                      className="text-2xl font-semibold text-ocean-deep"
                      id="new-landing-heading"
                    >
                      {t("Record a landing")}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {t(
                        "Use manual station entry unless a separately authorised measurement device is connected.",
                      )}
                    </p>
                  </div>
                  <form
                    key={participantId}
                    className="space-y-5 rounded-2xl border border-border bg-surface p-4 sm:p-6"
                    onSubmit={(event) => void recordLanding(event)}
                  >
                    <label className="block text-sm font-medium">
                      {t("Fisher participant")}
                      <select
                        className="mt-1 min-h-11 w-full rounded-lg border border-border bg-canvas px-3"
                        value={participantId}
                        onChange={(event) =>
                          setParticipantId(event.target.value)
                        }
                      >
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
                      <div className="space-y-2 rounded-lg bg-canvas p-3 text-xs text-ink-muted">
                        <p>
                          {t(
                            "Participant references are recorded as supplied; BMU membership and licence are not verified by this screen.",
                          )}{" "}
                          ·{" "}
                          {selectedParticipant.membershipState === "unverified"
                            ? t("Unverified")
                            : selectedParticipant.membershipState}
                        </p>
                        <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          <Metadata
                            label={t("BMU member reference")}
                            value={selectedParticipant.bmuMemberReference}
                          />
                          <Metadata
                            label={t("KeFS fisher reference")}
                            value={selectedParticipant.kefsFisherReference}
                          />
                          <Metadata
                            label={t("Fishing licence reference")}
                            value={selectedParticipant.fishingLicenceReference}
                          />
                          <Metadata
                            label={t("Vessel type")}
                            value={selectedParticipant.defaultVesselType}
                          />
                          <Metadata
                            label={t("Vessel length (m)")}
                            value={
                              selectedParticipant.defaultVesselLengthM === null
                                ? null
                                : `${selectedParticipant.defaultVesselLengthM}`
                            }
                          />
                          <Metadata
                            label={t("Default gear type")}
                            value={selectedParticipant.defaultGearType}
                          />
                          <Metadata
                            label={t("Default gear count")}
                            value={
                              selectedParticipant.defaultGearCount === null
                                ? null
                                : `${selectedParticipant.defaultGearCount}`
                            }
                          />
                          <Metadata
                            label={t("Mvuvi account link")}
                            value={
                              selectedParticipant.linkedToAccount
                                ? t("Linked")
                                : t("No account link")
                            }
                          />
                        </dl>
                      </div>
                    )}
                    <p className="text-xs text-ink-muted">
                      {t(
                        "Leave missing trip details blank; do not turn unknown values into zero.",
                      )}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <Field
                        label={t("Landing date and time")}
                        name="occurredAt"
                        type="datetime-local"
                        required
                        defaultValue={localDateTimeNow()}
                      />
                      <Field
                        label={t("Vessel type")}
                        name="vesselType"
                        defaultValue={
                          selectedParticipant?.defaultVesselType ?? ""
                        }
                      />
                      <Field
                        label={t("Vessel length (m)")}
                        name="vesselLengthM"
                        type="number"
                        min="0"
                        step="any"
                        defaultValue={
                          selectedParticipant?.defaultVesselLengthM ?? ""
                        }
                      />
                      <Field
                        label={t("Registration reference")}
                        name="registrationRef"
                        defaultValue={
                          selectedParticipant?.defaultVesselRegistrationRef ??
                          ""
                        }
                      />
                      <Field
                        label={t("Vessel ownership reference")}
                        name="vesselOwnershipReference"
                        defaultValue={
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
                      />
                      <Field
                        label={t("Gear type")}
                        name="gearType"
                        defaultValue={
                          selectedParticipant?.defaultGearType ?? ""
                        }
                      />
                      <Field
                        label={t("Gear count")}
                        name="gearCount"
                        type="number"
                        min="0"
                        step="1"
                        defaultValue={
                          selectedParticipant?.defaultGearCount ?? ""
                        }
                      />
                      <Field label={t("Fishing ground")} name="fishingGround" />
                      <Field
                        label={t("Duration (hours)")}
                        name="durationHours"
                        type="number"
                        min="0"
                        step="any"
                      />
                    </div>
                    <label className="flex items-start gap-2 text-sm">
                      <input
                        className="mt-1"
                        name="reportedLate"
                        type="checkbox"
                      />
                      {t("This landing is being entered later than the trip")}
                    </label>
                    <div className="space-y-3">
                      <h3 className="text-lg font-semibold">
                        {t("Species and weights")}
                      </h3>
                      {batches.map((batch, index) => (
                        <BatchEditor
                          key={batch.key}
                          batch={batch}
                          index={index}
                          onChange={(next) =>
                            setBatches((current) =>
                              current.map((item) =>
                                item.key === batch.key ? next : item,
                              ),
                            )
                          }
                          onRemove={() =>
                            setBatches((current) =>
                              current.length > 1
                                ? current.filter(
                                    (item) => item.key !== batch.key,
                                  )
                                : current,
                            )
                          }
                        />
                      ))}
                      <button
                        className="min-h-11 rounded-lg border border-border px-3 text-sm font-semibold"
                        onClick={() =>
                          setBatches((current) => [...current, newBatchDraft()])
                        }
                        type="button"
                      >
                        {t("Add species batch")}
                      </button>
                    </div>
                    <p className="text-xs leading-5 text-ink-muted">
                      {t(
                        "Manual entry is not a connected scale. Simulated or physical device readings are not represented as field-ready here.",
                      )}
                    </p>
                    <button
                      className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
                      disabled={busy || !participantId}
                      type="submit"
                    >
                      {busy ? t("Saving…") : t("Save landing for checking")}
                    </button>
                  </form>
                </section>
              )}
              <section
                className="space-y-3"
                aria-labelledby="landing-list-heading"
              >
                <h2
                  className="text-2xl font-semibold text-ocean-deep"
                  id="landing-list-heading"
                >
                  {t("Site landings")}
                </h2>
                {landings.length === 0 ? (
                  <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                    {t("No landings have been recorded for this site yet.")}
                  </p>
                ) : (
                  landings.map((landing) => (
                    <LandingCard
                      key={landing.id}
                      landing={landing}
                      canVerify={landing.canVerify}
                      busy={busy}
                      onVerify={() => void verifyLanding(landing)}
                      dateLocale={dateLocale}
                    />
                  ))
                )}
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}

function ParticipantForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const { t } = useReporterLocale();
  return (
    <details className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <summary className="cursor-pointer text-lg font-semibold text-ocean-deep">
        {t("Add fisher participant")}
      </summary>
      <p className="mt-2 text-sm text-ink-muted">
        {t(
          "References and licence details remain unverified until an authorised process checks them.",
        )}
      </p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={onSubmit}
      >
        <Field label={t("Fisher name")} name="displayName" required />
        <Field
          label={t("Mvuvi account email (optional link)")}
          name="accountEmail"
          type="email"
        />
        <Field
          label={t("Local participant reference")}
          name="externalReference"
        />
        <Field label={t("BMU member reference")} name="bmuMemberReference" />
        <Field label={t("KeFS fisher reference")} name="kefsFisherReference" />
        <Field
          label={t("Fishing licence reference")}
          name="fishingLicenceReference"
        />
        <Field
          label={t("Licence valid until")}
          name="fishingLicenceValidUntil"
          type="date"
        />
        <Field label={t("Default vessel type")} name="defaultVesselType" />
        <Field
          label={t("Default vessel length (m)")}
          name="defaultVesselLengthM"
          type="number"
          min="0"
          step="any"
        />
        <Field
          label={t("Vessel registration reference")}
          name="defaultVesselRegistrationRef"
        />
        <Field
          label={t("Vessel ownership reference")}
          name="defaultVesselOwnershipReference"
        />
        <Field label={t("Default gear type")} name="defaultGearType" />
        <Field
          label={t("Default gear count")}
          name="defaultGearCount"
          type="number"
          min="0"
          step="1"
        />
        <button
          className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-strong disabled:opacity-60 sm:col-span-2 lg:col-span-3 lg:justify-self-start"
          disabled={busy}
          type="submit"
        >
          {busy ? t("Saving…") : t("Add participant")}
        </button>
      </form>
    </details>
  );
}

function BatchEditor({
  batch,
  index,
  onChange,
  onRemove,
}: {
  batch: BatchDraft;
  index: number;
  onChange: (batch: BatchDraft) => void;
  onRemove: () => void;
}) {
  const { t } = useReporterLocale();
  return (
    <fieldset className="grid gap-3 rounded-xl bg-canvas p-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
      <legend className="px-1 text-sm font-semibold">
        {t("Species batch {number}", { number: index + 1 })}
      </legend>
      <Field
        label={t("Species name or local fish type")}
        name={`species-${batch.key}`}
        value={batch.speciesName}
        onChange={(value) => onChange({ ...batch, speciesName: value })}
        required
      />
      <Field
        label={t("Net weight (kg)")}
        name={`net-${batch.key}`}
        type="number"
        min="0"
        step="0.001"
        value={batch.netKg}
        onChange={(value) => onChange({ ...batch, netKg: value })}
      />
      <Field
        label={t("Gross weight (kg; optional)")}
        name={`gross-${batch.key}`}
        type="number"
        min="0"
        step="0.001"
        value={batch.grossKg}
        onChange={(value) => onChange({ ...batch, grossKg: value })}
      />
      <Field
        label={t("Tare weight (kg; optional)")}
        name={`tare-${batch.key}`}
        type="number"
        min="0"
        step="0.001"
        value={batch.tareKg}
        onChange={(value) => onChange({ ...batch, tareKg: value })}
      />
      <button
        className="min-h-11 self-end rounded-lg border border-border px-3 text-sm"
        onClick={onRemove}
        type="button"
      >
        {t("Remove")}
      </button>
    </fieldset>
  );
}

function LandingCard({
  landing,
  canVerify,
  busy,
  onVerify,
  dateLocale,
}: {
  landing: Landing;
  canVerify: boolean;
  busy: boolean;
  onVerify: () => void;
  dateLocale: string;
}) {
  const { t } = useReporterLocale();
  return (
    <article className="space-y-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{landing.participant.displayName}</h3>
          <p className="mt-1 text-sm text-ink-muted">
            {new Intl.DateTimeFormat(dateLocale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(landing.occurredAt))}
            {landing.reportedLate ? ` · ${t("Reported later")}` : ""}
          </p>
        </div>
        <span className="rounded-full border border-border px-3 py-1 text-sm">
          {landing.status === "verified"
            ? t("Verified")
            : t("Pending verification")}
        </span>
      </header>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
        {landing.vesselType && (
          <span>
            {t("Vessel type")}: {landing.vesselType}
            {landing.vesselLengthM ? ` · ${landing.vesselLengthM} m` : ""}
          </span>
        )}
        {landing.crewSize !== null && (
          <span>
            {t("Crew size")}: {landing.crewSize}
          </span>
        )}
        {landing.gearType && (
          <span>
            {t("Gear type")}: {landing.gearType}
            {landing.gearCount !== null ? ` (${landing.gearCount})` : ""}
          </span>
        )}
        {landing.fishingGround && (
          <span>
            {t("Fishing ground")}: {landing.fishingGround}
          </span>
        )}
        {landing.durationHours !== null && (
          <span>
            {t("Duration (hours)")}: {landing.durationHours}
          </span>
        )}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {landing.batches.map((batch) => (
          <li className="rounded-lg bg-canvas p-3 text-sm" key={batch.id}>
            <span className="font-semibold">{batch.speciesName}</span>
            <span className="ml-2">
              {batch.netKg} {t("kg")}
            </span>
            <span className="block text-xs text-ink-muted">
              {batch.grossKg === null
                ? t("Manual entry")
                : `${t("Gross")}: ${batch.grossKg} ${t("kg")} · ${t("Tare")}: ${batch.tareKg} ${t("kg")}`}
            </span>
          </li>
        ))}
      </ul>
      {canVerify ? (
        <button
          className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          disabled={busy}
          onClick={onVerify}
          type="button"
        >
          {t("Verify this landing")}
        </button>
      ) : landing.status === "pending" ? (
        <p className="text-xs text-ink-muted">
          {t("A different authorised checker must verify this landing.")}
        </p>
      ) : null}
    </article>
  );
}

function Metadata({ label, value }: { label: string; value: string | null }) {
  const { t } = useReporterLocale();
  return (
    <div>
      <dt className="font-semibold text-ink">{label}</dt>
      <dd>{value ?? t("Not recorded")}</dd>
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-ocean-deep">{value}</p>
    </div>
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
function optionalNumber(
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
async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}
