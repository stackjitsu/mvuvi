"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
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
import { SiteHeader } from "@/components/site-header";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CoastalBrief } from "@/features/dashboard/coastal-brief";
import { AssistanceQueue } from "./assistance-queue";
import { SpeciesAssist } from "./species-assist";
import { LandingSummaryExport } from "./landing-summary-export";
import {
  emptyLandingFilters,
  hasLandingFilters,
  landingFilterParams,
  LandingFilters,
  type LandingFilterValues,
} from "./landing-filters";
import { RecordLookup, type LookupStatus } from "./record-lookup";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";
import {
  LandingCaptureWizard,
  type LandingToCorrect,
} from "./landing-capture-wizard";
import {
  SosAlerts,
  TripsSection,
  useSiteTrips,
} from "@/features/trips/bmu-trips";
import { TripAnalytics } from "@/features/trips/trip-analytics";

const RECORDS_PAGE_SIZE = 25;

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
  participant: LandingToCorrect["participant"] & {
    linkedToAccount: boolean;
    bmuMemberReference?: string | null;
    kefsFisherReference?: string | null;
    fishingLicenceReference?: string | null;
  };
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
type WorkspaceView = "capture" | "approvals" | "records" | "trips";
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
  const [activeView, setActiveView] = useState<WorkspaceView>("capture");
  const [selectedApprovalId, setSelectedApprovalId] = useState("");
  const [loadingSites, setLoadingSites] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const trips = useSiteTrips(siteId);
  // Records tab: filtered, cursor-paged list, separate from the default
  // list that feeds the approvals queue.
  const [filters, setFilters] =
    useState<LandingFilterValues>(emptyLandingFilters);
  const [records, setRecords] = useState<Landing[]>([]);
  const [recordsCursor, setRecordsCursor] = useState<string | null>(null);
  const [recordsState, setRecordsState] = useState<
    "idle" | "loading" | "more" | "error"
  >("idle");
  const recordsRequest = useRef(0);
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>("idle");
  const [lookupNumber, setLookupNumber] = useState("");
  const [lookupLanding, setLookupLanding] = useState<Landing | null>(null);
  const lookupRequest = useRef(0);

  const loadRecords = useCallback(
    async (
      selectedSiteId: string,
      applied: LandingFilterValues,
      cursor: string | null,
    ) => {
      const request = ++recordsRequest.current;
      setRecordsState(cursor ? "more" : "loading");
      try {
        const params = landingFilterParams(applied);
        params.set("limit", String(RECORDS_PAGE_SIZE));
        if (cursor) params.set("cursor", cursor);
        const response = await fetch(
          `/api/v1/ops/sites/${encodeURIComponent(selectedSiteId)}/landings?${params}`,
          { credentials: "same-origin", cache: "no-store" },
        );
        if (!response.ok) throw new Error("Records unavailable");
        const result = (await response.json()) as {
          items: Landing[];
          nextCursor?: string | null;
        };
        if (request !== recordsRequest.current) return;
        setRecords((current) =>
          cursor
            ? [
                ...current,
                ...result.items.filter(
                  (item) => !current.some((known) => known.id === item.id),
                ),
              ]
            : result.items,
        );
        setRecordsCursor(result.nextCursor ?? null);
        setRecordsState("idle");
      } catch {
        if (request === recordsRequest.current) setRecordsState("error");
      }
    },
    [],
  );

  const runLookup = useCallback(
    async (selectedSiteId: string, value: string) => {
      const request = ++lookupRequest.current;
      setLookupNumber(value);
      setLookupStatus("searching");
      try {
        const response = await fetch(
          `/api/v1/ops/sites/${encodeURIComponent(selectedSiteId)}/landings?${new URLSearchParams({ number: value })}`,
          { credentials: "same-origin", cache: "no-store" },
        );
        if (!response.ok) throw new Error("Lookup unavailable");
        const result = (await response.json()) as { items: Landing[] };
        if (request !== lookupRequest.current) return;
        setLookupLanding(result.items[0] ?? null);
        setLookupStatus(result.items[0] ? "found" : "not_found");
      } catch {
        if (request === lookupRequest.current) {
          setLookupLanding(null);
          setLookupStatus("error");
        }
      }
    },
    [],
  );

  function clearLookup() {
    lookupRequest.current++;
    setLookupNumber("");
    setLookupLanding(null);
    setLookupStatus("idle");
  }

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

  useEffect(() => {
    if (!siteId) return;
    const timer = window.setTimeout(
      () => void loadRecords(siteId, filters, null),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [siteId, filters, loadRecords]);

  // Reload everything a review or capture may have changed.
  async function refreshSite() {
    if (!siteId) return;
    await loadSiteData(siteId);
    void loadRecords(siteId, filters, null);
    if (lookupNumber) void runLookup(siteId, lookupNumber);
  }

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
      await refreshSite();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Checking action could not be saved."),
      );
      await refreshSite();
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
    void refreshSite();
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

  const role =
    canRecord && canCheck
      ? t("Attendant and checker")
      : canRecord
        ? t("Attendant")
        : canCheck
          ? t("Checker")
          : null;

  return (
    <main className="mx-auto max-w-7xl space-y-5 pb-10 pt-5 lg:pt-7">
      <SiteHeader
        workspace={t("BMU operations")}
        role={role}
        siteName={site?.name ?? t("BMU landing station")}
        purpose={
          canCheck && !canRecord
            ? t(
                "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.",
              )
            : t(
                "Record trip context and species weights once at the station. A different authorised checker handles verification; this station does not issue financial receipts.",
              )
        }
        metrics={
          site
            ? [
                {
                  label: t("landings waiting for a checker"),
                  value: needsChecking.length.toLocaleString(locale),
                  emphasis: true,
                },
                {
                  label: t("fishers registered at this site"),
                  value: participants.length.toLocaleString(locale),
                },
                {
                  label: t("recent landings shown"),
                  value: landings.length.toLocaleString(locale),
                },
              ]
            : []
        }
        siteSelect={
          sites.length > 1 ? (
            <label className="block text-sm font-medium text-ink">
              {t("Assigned BMU site")}
              <select
                className="mt-1 min-h-12 w-full rounded-lg border border-input bg-surface px-3 text-base text-ink"
                value={siteId}
                onChange={(event) => {
                  setSiteId(event.target.value);
                  setEditingLanding(null);
                  setSelectedApprovalId("");
                  setNotice("");
                  clearLookup();
                  setRecords([]);
                  setRecordsCursor(null);
                }}
              >
                {sites.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          ) : undefined
        }
      />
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
          {siteId && trips.data && (
            <SosAlerts
              incidents={trips.data.incidents}
              onChanged={() => void trips.reload()}
              siteId={siteId}
            />
          )}
          <Tabs
            defaultValue="capture"
            onValueChange={(value) => setActiveView(value as WorkspaceView)}
            value={shownView}
          >
            <TabsList
              aria-label={t("BMU station sections")}
              className="grid auto-cols-fr grid-flow-col gap-1 border-b border-border pb-3 text-center leading-tight sm:gap-2"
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
              <TabsTrigger className="gap-2" value="trips">
                {t("Trips")}
                <Badge variant="secondary">
                  {(
                    trips.data?.items.filter(
                      (trip) =>
                        trip.status === "dispatched" ||
                        trip.status === "overdue",
                    ).length ?? 0
                  ).toLocaleString(locale)}
                </Badge>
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
                            {t("No participants yet")}
                          </p>
                          <p className="mt-1">
                            {t(
                              "Add a fisher participant to start recording landings for this site.",
                            )}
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
                    <h2
                      id="needs-checking-heading"
                      className="text-xl font-semibold text-ink"
                    >
                      {t("Needs checking")}
                    </h2>
                    {canRecord && (
                      <p className="text-sm text-ink-muted">
                        {t(
                          "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.",
                        )}
                      </p>
                    )}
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
                                  className={`block w-full rounded-lg border p-3 text-left ${isSelected ? "border-ink bg-surface ring-2 ring-ink" : "border-border bg-surface hover:border-ink"}`}
                                  onClick={() =>
                                    setSelectedApprovalId(landing.id)
                                  }
                                  type="button"
                                >
                                  <RecordPlate
                                    label={t("Landing number")}
                                    number={landing.reference}
                                    size="sm"
                                  />
                                  <span className="mt-2 flex items-start justify-between gap-2">
                                    <span className="min-w-0 text-base font-semibold text-ink">
                                      {landing.participant.displayName}
                                    </span>
                                    {firstBatch && (
                                      <span className="shrink-0 font-plate text-2xl font-bold tabular-nums leading-6 text-ink">
                                        {firstBatch.netKg}
                                        <span className="ml-0.5 text-xs font-medium text-ink-muted">
                                          {t("kg")}
                                        </span>
                                      </span>
                                    )}
                                  </span>
                                  {firstBatch && (
                                    <span className="mt-0.5 block text-sm text-ink-muted">
                                      {firstBatch.speciesName}
                                      {landing.batches.length > 1 &&
                                        ` +${landing.batches.length - 1}`}
                                    </span>
                                  )}
                                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                                    <span>
                                      {t("Recorded {time}", {
                                        time: relativeTime(
                                          landing.recordedAt,
                                          dateLocale,
                                        ),
                                      })}
                                    </span>
                                    {landing.status ===
                                      "correction_requested" && (
                                      <Badge
                                        variant={statusBadgeVariant(
                                          landing.status,
                                        )}
                                      >
                                        {t("Correction awaiting check")}
                                      </Badge>
                                    )}
                                  </span>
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
                  <RecordLookup
                    accepts={(parsed) =>
                      parsed.kind === null || parsed.kind === "landing"
                    }
                    id="landing-lookup"
                    invalidMessage={t(
                      "Enter a landing number such as LDG-2026-00007, or just 7.",
                    )}
                    label={t("Landing number, for example LDG-2026-00007 or 7")}
                    onClear={clearLookup}
                    onSearch={(value) => void runLookup(siteId, value)}
                    searchedNumber={lookupNumber}
                    status={lookupStatus}
                  >
                    {lookupLanding && (
                      <LandingCard
                        key={`${lookupLanding.id}:${lookupLanding.revision}`}
                        landing={lookupLanding}
                        siteId={siteId}
                        busy={busy}
                        dateLocale={dateLocale}
                        onReview={(decision, reason) =>
                          void reviewLanding(lookupLanding, decision, reason)
                        }
                        onCorrect={() => startCorrection(lookupLanding)}
                      />
                    )}
                  </RecordLookup>
                  <LandingFilters onApply={setFilters} value={filters} />
                  <LandingSummaryExport
                    siteId={siteId}
                    species={filters.species}
                    status={filters.status}
                  />
                  {recordsState === "error" && (
                    <p
                      className="rounded-lg border border-danger/40 bg-surface p-3 text-sm text-danger"
                      role="alert"
                    >
                      {t(
                        "Records could not be loaded. Check the filters and try again.",
                      )}
                    </p>
                  )}
                  {recordsState === "loading" ? (
                    <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                      {t("Loading BMU station records…")}
                    </p>
                  ) : records.length === 0 && hasLandingFilters(filters) ? (
                    recordsState !== "error" && (
                      <p className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
                        {t("No landings match these filters.")}
                      </p>
                    )
                  ) : records.length === 0 ? (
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
                    <>
                      <div className="grid gap-3 lg:grid-cols-2">
                        {records.map((landing) => (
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
                      <div className="flex flex-wrap items-center gap-3">
                        <p
                          aria-live="polite"
                          className="text-sm text-ink-muted"
                        >
                          {recordsCursor
                            ? t(
                                "Showing {count} records. More are available.",
                                {
                                  count: records.length.toLocaleString(locale),
                                },
                              )
                            : t("Showing {count} records.", {
                                count: records.length.toLocaleString(locale),
                              })}
                        </p>
                        {recordsCursor && (
                          <Button
                            disabled={recordsState === "more"}
                            onClick={() =>
                              void loadRecords(siteId, filters, recordsCursor)
                            }
                            size="compact"
                            type="button"
                            variant="secondary"
                          >
                            {recordsState === "more"
                              ? t("Loading more…")
                              : t("Load more records")}
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </TabsContent>
                <TabsContent className="space-y-3" value="trips">
                  <TripsSection
                    canRecord={canRecord}
                    data={trips.data}
                    error={trips.error}
                    landings={landings}
                    participants={participants}
                    reload={trips.reload}
                    siteId={siteId}
                    vessels={trips.vessels}
                  />
                  <TripAnalytics siteId={siteId} vessels={trips.vessels} />
                </TabsContent>
              </>
            )}
          </Tabs>
          {site?.capabilities.includes("assistance_coordinator") && (
            <AssistanceQueue siteId={siteId} />
          )}
          {canRecord && <CoastalBrief compact />}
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
// "3 hours ago" style age, so the checker can see how long a landing has waited.
function relativeTime(iso: string, locale: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  if (!Number.isFinite(seconds)) return "";
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps)
    if (Math.abs(seconds) >= size)
      return format.format(Math.round(seconds / size), unit);
  return format.format(0, "minute");
}

async function apiMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return body?.error?.message ?? fallback;
}
