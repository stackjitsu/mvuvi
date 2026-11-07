"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CoastalBrief } from "@/features/dashboard/coastal-brief";
import { AssistanceQueue } from "./assistance-queue";
import { SpeciesAssist } from "./species-assist";
import { LandingSummaryExport } from "./landing-summary-export";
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
  canAnalyseSpecies: boolean;
  reviewEvents: ReviewEvent[];
};
type ReviewDecision =
  "verify" | "return" | "approve_correction" | "reject_correction";

export function BmuWorkspace({
  allowLocalSimulator,
}: {
  allowLocalSimulator: boolean;
}) {
  const { locale, t } = useReporterLocale();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [landings, setLandings] = useState<Landing[]>([]);
  const [preferredParticipantId, setPreferredParticipantId] = useState("");
  const [editingLanding, setEditingLanding] = useState<Landing | null>(null);
  const [activeView, setActiveView] = useState<
    "capture" | "approvals" | "records"
  >("capture");
  const [selectedApprovalId, setSelectedApprovalId] = useState("");
  const [loadingSites, setLoadingSites] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [landingsTruncated, setLandingsTruncated] = useState(false);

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
          landingResponse.json() as Promise<{ items: Landing[]; hasMore?: boolean }>,
        ]);
        setParticipants(participantResult.items);
        setLandings(landingResult.items);
        setLandingsTruncated(landingResult.hasMore === true);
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
  const canCheck = site?.capabilities.includes("landing_checker") ?? false;
  const shownView =
    activeView === "capture" && !canRecord
      ? canCheck
        ? "approvals"
        : "records"
      : activeView;
  const needsChecking = useMemo(
    () =>
      landings.filter((landing) =>
        ["pending", "correction_requested"].includes(landing.status),
      ),
    [landings],
  );
  const selectedApproval =
    needsChecking.find((landing) => landing.id === selectedApprovalId) ??
    needsChecking[0] ??
    null;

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
      const notice = t(
        "Participant saved. Account link status is shown explicitly; membership and licence remain unverified.",
      );
      setNotice(notice);
      toast.success(notice);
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
      const notice = t("{reference} updated: {status}.", {
        reference: result.reference ?? landing.reference,
        status:
          result.status === "verified"
            ? t("Checked — weight verified")
            : result.status === "returned"
              ? t("Returned for correction")
              : t("Correction decision recorded"),
      });
      setNotice(notice);
      toast.success(notice);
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
    setActiveView("approvals");
    const notice = wasCorrection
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
        });
    setNotice(notice);
    toast.success(notice);
    if (siteId) void loadSiteData(siteId);
  }

  function startCorrection(landing: Landing) {
    setEditingLanding(landing);
    setActiveView("capture");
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

  function openParticipantForm() {
    const details = document.getElementById("participant-form-details");
    if (details instanceof HTMLDetailsElement) {
      details.open = true;
      details.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-5 pb-10 pt-5 lg:pt-7">
      <header className="border-b border-border bg-surface px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-strong">
            {t("BMU operations")}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ocean-deep">
            {t("BMU landing station")}
          </h1>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-muted">
            {t(
              "Record trip context and species weights once at the station. A different authorised checker handles verification; this station does not issue financial receipts.",
            )}
          </p>
        </div>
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
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)] lg:items-end">
            <label className="block text-sm font-semibold text-ink">
              {t("Assigned BMU site")}
              <select
                className="mt-2 min-h-12 w-full rounded-lg border border-border bg-surface px-3"
                value={siteId}
                onChange={(event) => {
                  setSiteId(event.target.value);
                  setEditingLanding(null);
                  setSelectedApprovalId("");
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
            <div className="grid grid-cols-3 gap-2">
              <MotionReveal delay={0}>
                <Stat
                  label={t("Participants")}
                  value={participants.length.toLocaleString(locale)}
                />
              </MotionReveal>
              <MotionReveal delay={0.05}>
                <Stat
                  label={t("Needs checking")}
                  value={needsChecking.length.toLocaleString(locale)}
                />
              </MotionReveal>
              <MotionReveal delay={0.1}>
                <Stat
                  label={"Recent records (first 100)"}
                  value={landings.length.toLocaleString(locale)}
                />
              </MotionReveal>
            </div>
          </div>
          <Tabs
            defaultValue="capture"
            onValueChange={(value) =>
              setActiveView(value as "capture" | "approvals" | "records")
            }
            value={shownView}
          >
            <TabsList
              aria-label={t("BMU station sections")}
              className="grid grid-cols-1 border-b border-border pb-3 sm:grid-cols-3"
            >
              {canRecord && (
                <TabsTrigger value="capture">
                  {t("Capture landing")}
                </TabsTrigger>
              )}
              <TabsTrigger className="gap-2" value="approvals">
                {t("Pending approvals")}
                <Badge variant="secondary">
                  {needsChecking.length.toLocaleString(locale)}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="records">
                {t("Records and history")}
              </TabsTrigger>
            </TabsList>
            {(error || notice) && (
              <p
                aria-live="polite"
                className={`rounded-lg p-3 text-sm ${error ? "border border-danger/40 bg-surface text-danger" : "border border-brand-soft bg-brand-soft/60 text-ink"}`}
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
                <div className="space-y-5">
                  <TabsContent className="space-y-5" forceMount value="capture">
                    {canRecord && (
                      <ParticipantForm busy={busy} onSubmit={addParticipant} />
                    )}
                    {canRecord &&
                      (participants.length === 0 ? (
                        <div className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                          <p className="font-semibold text-ink">
                            No participants yet
                          </p>
                          <p className="mt-1">
                            Add a fisher participant to start recording
                            landings for this site.
                          </p>
                          <Button
                            className="mt-3"
                            onClick={openParticipantForm}
                            size="compact"
                          >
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
                            onSaved={captureSaved}
                            onCancelEdit={() => setEditingLanding(null)}
                          />
                        </section>
                      ))}
                  </TabsContent>
                  <TabsContent
                    className="space-y-3"
                    forceMount
                    value="approvals"
                  >
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-brand-strong">
                          {t("Next action")}
                        </p>
                        <h2
                          id="needs-checking-heading"
                          className="mt-1 text-xl font-semibold text-ocean-deep"
                        >
                          {t("Needs checking")}
                        </h2>
                      </div>
                      <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-strong">
                        {needsChecking.length.toLocaleString(locale)}
                      </span>
                    </div>
                    <p className="text-sm text-ink-muted">
                      {t(
                        "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.",
                      )}
                    </p>
                    {needsChecking.length > 0 ? (
                      <div className="grid items-start gap-4 md:grid-cols-[minmax(13rem,0.8fr)_minmax(0,1.5fr)]">
                        <ol
                          className="space-y-2"
                          aria-label={t("Pending approvals")}
                        >
                          {needsChecking.map((landing) => {
                            const firstBatch = landing.batches[0];
                            const isSelected =
                              selectedApproval?.id === landing.id;
                            return (
                              <li key={landing.id}>
                                <button
                                  aria-pressed={isSelected}
                                  className={`block min-h-16 w-full rounded-xl border p-3 text-left ${isSelected ? "border-brand bg-brand-soft" : "border-border bg-surface hover:border-brand"}`}
                                  onClick={() =>
                                    setSelectedApprovalId(landing.id)
                                  }
                                  type="button"
                                >
                                  <span className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-ink">
                                      {landing.reference}
                                    </span>
                                    <span className="shrink-0">
                                      <Badge
                                        variant={statusBadgeVariant(
                                          landing.status,
                                        )}
                                      >
                                        {landing.status ===
                                        "correction_requested"
                                          ? t("Correction awaiting check")
                                          : t("Needs checking")}
                                      </Badge>
                                    </span>
                                  </span>
                                  <span className="mt-1 block text-sm text-ink-muted">
                                    {landing.participant.displayName}
                                  </span>
                                  {firstBatch && (
                                    <span className="mt-1 block text-xs text-ink-muted">
                                      {firstBatch.speciesName} ·{" "}
                                      {firstBatch.netKg} {t("kg")}
                                    </span>
                                  )}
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
                              void reviewLanding(
                                selectedApproval,
                                decision,
                                reason,
                              )
                            }
                            onCorrect={() => startCorrection(selectedApproval)}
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
                  </TabsContent>
                </div>
                <TabsContent className="space-y-3" forceMount value="records">
                  <h2
                    className="text-xl font-semibold text-ocean-deep"
                    id="landing-list-heading"
                  >
                    {t("Records and history")}
                  </h2>
                  <LandingSummaryExport siteId={siteId} />
                  {landingsTruncated && (
                    <p className="text-sm text-ink-muted">
                      Showing the most recent 100 records.
                    </p>
                  )}
                  {landings.length === 0 ? (
                    <div className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                      <p className="font-semibold text-ink">
                        {canCheck && !canRecord
                          ? t(
                              "Checked entries will appear here after a checker acts.",
                            )
                          : t(
                              "No landings have been recorded for this site yet.",
                            )}
                      </p>
                      {canRecord && (
                        <p className="mt-1">
                          {t("Record a landing to start the next check.")}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="grid gap-3 lg:grid-cols-2">
                      {landings.map((landing) => (
                        <LandingCard
                          key={landing.id}
                          landing={landing}
                          siteId={siteId}
                          busy={busy}
                          dateLocale={dateLocale}
                          onReview={(decision, reason) =>
                            void reviewLanding(landing, decision, reason)
                          }
                          onCorrect={() => startCorrection(landing)}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>
              </>
            )}
          </Tabs>
          {site?.capabilities.includes("assistance_coordinator") && (
            <AssistanceQueue siteId={siteId} />
          )}
          <CoastalBrief compact />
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
    <details
      className="rounded-xl border border-border bg-surface px-4 sm:px-5"
      id="participant-form-details"
    >
      <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold text-ocean-deep">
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
        <Button
          className="sm:col-span-2 lg:col-span-3 lg:justify-self-start"
          disabled={busy}
          size="compact"
          type="submit"
        >
          {busy ? t("Saving…") : t("Add participant")}
        </Button>
      </form>
    </details>
  );
}

function LandingCard({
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
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle as="h3">{landing.participant.displayName}</CardTitle>
        <CardDescription className="text-xs">
          {landing.reference} · {t("Participant link")}:{" "}
          {landing.participant.linkedToAccount
            ? t("Linked")
            : t("Unlinked — assisted service")}
        </CardDescription>
        <CardDescription>
          <span className="block">
            {new Intl.DateTimeFormat(dateLocale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(landing.occurredAt))}
            {landing.reportedLate ? ` · ${t("Reported later")}` : ""}
          </span>
          <span className="block text-xs text-ink-muted">
            {t("Recorded at")}:{" "}
            {new Intl.DateTimeFormat(dateLocale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(landing.recordedAt))}
          </span>
        </CardDescription>
        <CardAction>
          <Badge
            className="h-auto px-3 py-1 text-xs"
            variant={statusBadgeVariant(landing.status)}
          >
            {statusText}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-3">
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
          <li
            className="overflow-hidden rounded-lg border border-border bg-surface"
            key={batch.id}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-muted px-3 py-2">
              <p className="font-semibold text-ink">{batch.speciesName}</p>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-ink-muted">
                  {t("Measurement source")}:{" "}
                  {batch.measurementSource === "simulated"
                    ? t("Local synthetic sample — not a device reading")
                    : batch.measurementSource === "manual"
                      ? t("Entered by operator — scale not connected to Mvuvi")
                      : batch.measurementSource}
                </p>
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[0.7rem] font-semibold text-brand-strong">
                  {t("Saved")}
                </span>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-px bg-border text-center">
              <div className="bg-surface px-2 py-2">
                <dt className="text-xs text-ink-muted">{t("Gross")}</dt>
                <dd className="mt-1 font-semibold tabular-nums">
                  {batch.grossKg === null
                    ? t("Not measured")
                    : `${batch.grossKg} ${t("kg")}`}
                </dd>
              </div>
              <div className="bg-surface px-2 py-2">
                <dt className="text-xs text-ink-muted">{t("Tare")}</dt>
                <dd className="mt-1 font-semibold tabular-nums">
                  {batch.tareKg === null
                    ? t("Not measured")
                    : `${batch.tareKg} ${t("kg")}`}
                </dd>
              </div>
              <div className="bg-brand-soft px-2 py-2 text-brand-strong">
                <dt className="text-xs">{t("Net")}</dt>
                <dd className="mt-1 font-bold tabular-nums">
                  {batch.netKg} {t("kg")}
                </dd>
              </div>
            </dl>
            <SpeciesAssist
              siteId={siteId}
              batchId={batch.id}
              recordedSpecies={batch.speciesName}
              canAnalyse={landing.canAnalyseSpecies}
            />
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
      {landing.reviewEvents.length > 0 && (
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
        <div className="space-y-2">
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
          {t("Download nonfinancial weighing record (JSON)")}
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

function snapshotBatches(value: unknown): Array<{
  speciesName: string;
  netKg: number;
  measurementSource?: string;
}> {
  if (
    typeof value !== "object" ||
    value === null ||
    !("batches" in value) ||
    !Array.isArray(value.batches)
  )
    return [];
  return value.batches
    .filter(
      (batch): batch is { speciesName: string; netKg: number } =>
        typeof batch === "object" &&
        batch !== null &&
        "speciesName" in batch &&
        typeof batch.speciesName === "string" &&
        "netKg" in batch &&
        typeof batch.netKg === "number",
    )
    .map((batch) => ({
      ...batch,
      ...("measurementSource" in batch &&
      typeof batch.measurementSource === "string"
        ? { measurementSource: batch.measurementSource }
        : {}),
    }));
}
function statusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "verified":
      return "success";
    case "pending":
    case "correction_requested":
      return "warning";
    case "returned":
      return "outline";
    case "rejected":
    case "rejected_copy":
      return "danger";
    default:
      return "secondary";
  }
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
        inputMode={type === "number" ? "decimal" : undefined}
        min={min}
        step={step}
      />
    </label>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="min-w-0 rounded-xl border-l-2 border-l-brand bg-surface px-3 py-2 shadow-none">
      <p className="truncate text-xs font-medium text-ink-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-ocean-deep">
        {value}
      </p>
    </Card>
  );
}
async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}
