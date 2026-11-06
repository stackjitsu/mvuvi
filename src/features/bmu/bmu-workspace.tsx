"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import {
  LandingCaptureWizard,
  type LandingToCorrect,
} from "./landing-capture-wizard";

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
type ReviewEvent = {
  action: string;
  fromStatus: string;
  toStatus: string;
  revision: number;
  reason: string | null;
  actorName: string;
  createdAt: string;
  beforeSnapshot: unknown;
  afterSnapshot: unknown;
};
type Landing = LandingToCorrect & {
  reference: string;
  participant: LandingToCorrect["participant"] & { linkedToAccount: boolean };
  recordedAt: string;
  vesselLengthM: number | null;
  registrationRef: string | null;
  crewSize: number | null;
  gearType: string | null;
  gearCount: number | null;
  fishingGround: string | null;
  vesselOwnershipReference: string | null;
  durationHours: number | null;
  canVerify: boolean;
  canCorrect: boolean;
  reviewEvents: ReviewEvent[];
};
type ReviewDecision =
  "verify" | "return" | "approve_correction" | "reject_correction";

export function BmuWorkspace() {
  const { locale, t } = useReporterLocale();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [landings, setLandings] = useState<Landing[]>([]);
  const [preferredParticipantId, setPreferredParticipantId] = useState("");
  const [editingLanding, setEditingLanding] = useState<Landing | null>(null);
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
        setPreferredParticipantId((current) =>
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
  const needsChecking = useMemo(
    () =>
      landings.filter((landing) =>
        ["pending", "correction_requested"].includes(landing.status),
      ),
    [landings],
  );
  const needsCorrection = useMemo(
    () => landings.filter((landing) => landing.status === "returned"),
    [landings],
  );

  async function addParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) return;
    setBusy(true);
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    const body = Object.fromEntries(new FormData(formElement).entries());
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
      setPreferredParticipantId(result.participant.id);
      setNotice(
        t(
          "Participant saved. Account link status is shown explicitly; membership and licence remain unverified.",
        ),
      );
      await loadSiteData(siteId);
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

  async function reviewLanding(
    landing: Landing,
    decision: ReviewDecision,
    reason: string,
  ) {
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
          body: JSON.stringify({
            revision: landing.revision,
            decision,
            reason,
          }),
        },
      );
      if (!response.ok)
        throw new Error(
          await apiMessage(response, t("Checking action could not be saved.")),
        );
      const result = (await response.json()) as {
        reference?: string;
        status: string;
      };
      setNotice(
        t("{reference} updated: {status}.", {
          reference: result.reference ?? landing.reference,
          status:
            result.status === "verified"
              ? t("Checked — weight verified")
              : result.status === "returned"
                ? t("Returned for correction")
                : t("Correction decision recorded"),
        }),
      );
      await loadSiteData(siteId);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Checking action could not be saved."),
      );
      if (siteId) await loadSiteData(siteId);
    } finally {
      setBusy(false);
    }
  }

  function captureSaved(result: { reference: string; status: string }) {
    const wasCorrection = editingLanding !== null;
    setEditingLanding(null);
    setNotice(
      wasCorrection
        ? result.status === "pending"
          ? t("{reference} was resubmitted. A separate checker acts next.", {
              reference: result.reference,
            })
          : t(
              "Correction for {reference} was saved. The original checked values remain active until a separate checker decides.",
              { reference: result.reference },
            )
        : t("{reference} saved on the server and added to Needs checking.", {
            reference: result.reference,
          }),
    );
    if (siteId) void loadSiteData(siteId);
  }

  function startCorrection(landing: Landing) {
    setEditingLanding(landing);
    setPreferredParticipantId(landing.participant.id);
    setNotice("");
    setError("");
    window.setTimeout(
      () =>
        document
          .getElementById("new-landing-heading")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      0,
    );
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
              onChange={(event) => {
                setSiteId(event.target.value);
                setEditingLanding(null);
                setNotice("");
              }}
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
              label={t("Needs checking")}
              value={needsChecking.length.toLocaleString(locale)}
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
                <LandingCaptureWizard
                  key={`${siteId}:${preferredParticipantId}:${editingLanding?.id ?? "new"}:${editingLanding?.revision ?? 0}`}
                  siteId={siteId}
                  participants={participants}
                  preferredParticipantId={preferredParticipantId}
                  editingLanding={editingLanding}
                  onSaved={captureSaved}
                  onCancelEdit={() => setEditingLanding(null)}
                />
              )}
              {needsChecking.length > 0 && (
                <section
                  className="space-y-3"
                  aria-labelledby="needs-checking-heading"
                >
                  <div>
                    <h2
                      id="needs-checking-heading"
                      className="text-2xl font-semibold text-ocean-deep"
                    >
                      {t("Needs checking")}
                    </h2>
                    <p className="text-sm text-ink-muted">
                      {t(
                        "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.",
                      )}
                    </p>
                  </div>
                  {needsChecking.map((landing) => (
                    <LandingCard
                      key={landing.id}
                      landing={landing}
                      busy={busy}
                      dateLocale={dateLocale}
                      onReview={(decision, reason) =>
                        void reviewLanding(landing, decision, reason)
                      }
                      onCorrect={() => startCorrection(landing)}
                    />
                  ))}
                </section>
              )}
              {needsChecking.length === 0 && (
                <section className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                  <h2 className="font-semibold text-ink">
                    {t("Needs checking")}
                  </h2>
                  <p className="mt-1">
                    {t("No records are waiting for a checker.")}
                  </p>
                </section>
              )}
              {needsCorrection.length > 0 && (
                <section
                  className="space-y-3"
                  aria-labelledby="needs-correction-heading"
                >
                  <div>
                    <h2
                      id="needs-correction-heading"
                      className="text-2xl font-semibold text-ocean-deep"
                    >
                      {t("Needs correction")}
                    </h2>
                    <p className="text-sm text-ink-muted">
                      {t(
                        "The attendant who entered the record should correct it and resubmit; the checker’s reason remains in history.",
                      )}
                    </p>
                  </div>
                  {needsCorrection.map((landing) => (
                    <LandingCard
                      key={landing.id}
                      landing={landing}
                      busy={busy}
                      dateLocale={dateLocale}
                      onReview={(decision, reason) =>
                        void reviewLanding(landing, decision, reason)
                      }
                      onCorrect={() => startCorrection(landing)}
                    />
                  ))}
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
                  {t("Recent landing records")}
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
                      busy={busy}
                      dateLocale={dateLocale}
                      onReview={(decision, reason) =>
                        void reviewLanding(landing, decision, reason)
                      }
                      onCorrect={() => startCorrection(landing)}
                      compact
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
          "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.",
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

function LandingCard({
  landing,
  busy,
  dateLocale,
  onReview,
  onCorrect,
  compact = false,
}: {
  landing: Landing;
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
  return (
    <article className="space-y-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{landing.participant.displayName}</h3>
          <p className="mt-1 text-xs text-ink-muted">
            {landing.reference} · {t("Participant link")}:{" "}
            {landing.participant.linkedToAccount
              ? t("Linked")
              : t("Unlinked — assisted service")}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {new Intl.DateTimeFormat(dateLocale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(landing.occurredAt))}
            {landing.reportedLate ? ` · ${t("Reported later")}` : ""}
          </p>
        </div>
        <span className="rounded-full border border-border px-3 py-1 text-sm">
          {statusText}
        </span>
      </header>
      {!compact && (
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
      )}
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
      {!compact && landing.reviewEvents.length > 0 && (
        <details className="rounded-lg bg-canvas p-3">
          <summary className="cursor-pointer text-sm font-semibold">
            {t("Change and checking history")}
          </summary>
          <ol className="mt-2 space-y-2">
            {landing.reviewEvents.map((event, index) => {
              const before = snapshotBatches(event.beforeSnapshot);
              const after = snapshotBatches(event.afterSnapshot);
              const changed = JSON.stringify(before) !== JSON.stringify(after);
              const listBatches = (
                items: Array<{ speciesName: string; netKg: number }>,
              ) =>
                items
                  .map((batch) => `${batch.speciesName} ${batch.netKg} kg`)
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
        <div className="space-y-2">
          <label className="block text-sm font-medium">
            {t("Return reason (required only when returning)")}
            <textarea
              className="mt-1 min-h-16 w-full rounded-lg border border-border p-2"
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
              disabled={busy}
              onClick={() => onReview("verify", "")}
              type="button"
            >
              {t("Verify this landing")}
            </button>
            <button
              className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold disabled:opacity-60"
              disabled={busy || reason.trim().length < 4}
              onClick={() => onReview("return", reason)}
              type="button"
            >
              {t("Return for correction")}
            </button>
          </div>
        </div>
      )}
      {!compact &&
        landing.canVerify &&
        landing.status === "correction_requested" && (
          <div className="space-y-2">
            <label className="block text-sm font-medium">
              {t("Checker note (required to reject)")}
              <textarea
                className="mt-1 min-h-16 w-full rounded-lg border border-border p-2"
                maxLength={1000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
                disabled={busy}
                onClick={() => onReview("approve_correction", reason)}
                type="button"
              >
                {t("Approve correction and verify")}
              </button>
              <button
                className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold disabled:opacity-60"
                disabled={busy || reason.trim().length < 4}
                onClick={() => onReview("reject_correction", reason)}
                type="button"
              >
                {t("Reject correction; keep original")}
              </button>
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
      {!compact && landing.status === "returned" && landing.canCorrect && (
        <button
          className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong"
          disabled={busy}
          onClick={onCorrect}
          type="button"
        >
          {t("Correct and resubmit")}
        </button>
      )}
      {landing.status === "verified" && landing.canCorrect && (
        <button
          className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold"
          disabled={busy}
          onClick={onCorrect}
          type="button"
        >
          {t("Request a correction")}
        </button>
      )}
    </article>
  );
}

function snapshotBatches(
  value: unknown,
): Array<{ speciesName: string; netKg: number }> {
  if (
    typeof value !== "object" ||
    value === null ||
    !("batches" in value) ||
    !Array.isArray(value.batches)
  )
    return [];
  return value.batches.filter(
    (batch): batch is { speciesName: string; netKg: number } =>
      typeof batch === "object" &&
      batch !== null &&
      "speciesName" in batch &&
      typeof batch.speciesName === "string" &&
      "netKg" in batch &&
      typeof batch.netKg === "number",
  );
}
function eventLabel(action: string, t: (key: MessageKey) => string) {
  const labels: Record<string, MessageKey> = {
    verified: "Checked and verified",
    returned_for_correction: "Returned for correction",
    resubmitted_for_check: "Corrected and resubmitted",
    correction_requested: "Correction requested",
    correction_approved: "Correction approved and checked",
    correction_rejected: "Correction rejected; original kept",
  };
  return labels[action] ? t(labels[action]) : action;
}
function Field({
  label,
  name,
  type = "text",
  required,
  defaultValue,
  min,
  step,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | number;
  min?: string;
  step?: string;
}) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input
        className="mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-3"
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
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
async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}
