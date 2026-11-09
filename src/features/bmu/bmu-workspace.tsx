"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { SiteHeader } from "@/components/site-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CoastalBrief } from "@/features/dashboard/coastal-brief";
import { useReporterLocale } from "@/features/locale/locale-provider";
import {
  SosAlerts,
  TripsSection,
  useSiteTrips,
} from "@/features/trips/bmu-trips";
import { TripAnalytics } from "@/features/trips/trip-analytics";
import { ApprovalsView } from "./approvals-view";
import { AssistanceQueue } from "./assistance-queue";
import { CaptureView } from "./capture-view";
import type {
  Landing,
  Participant,
  ReviewDecision,
  Site,
  WorkspaceView,
} from "./landing-types";
import { apiMessage } from "./landing-utils";
import { RecordsView } from "./records-view";
import { useLandingRecords } from "./use-landing-records";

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
  const records = useLandingRecords(siteId);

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

  // Reload everything a review or capture may have changed.
  async function refreshSite() {
    if (!siteId) return;
    await loadSiteData(siteId);
    records.refresh();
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
                  records.reset();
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
                      <CaptureView
                        siteId={siteId}
                        busy={busy}
                        participants={participants}
                        allowLocalSimulator={allowLocalSimulator}
                        preferredParticipantId={preferredParticipantId}
                        editingLanding={editingLanding}
                        onAddParticipant={addParticipant}
                        onSaved={captureSaved}
                        onCancelEdit={() => setEditingLanding(null)}
                      />
                    )}
                  </TabsContent>
                  <TabsContent
                    className="space-y-3"
                    forceMount
                    value="approvals"
                  >
                    <ApprovalsView
                      siteId={siteId}
                      canRecord={canRecord}
                      busy={busy}
                      dateLocale={dateLocale}
                      needsChecking={needsChecking}
                      selectedApproval={selectedApproval}
                      onSelect={setSelectedApprovalId}
                      onReview={(landing, decision, reason) =>
                        void reviewLanding(landing, decision, reason)
                      }
                      onCorrect={startCorrection}
                    />
                  </TabsContent>
                </div>
                <TabsContent className="space-y-3" forceMount value="records">
                  <RecordsView
                    siteId={siteId}
                    canRecord={canRecord}
                    canCheck={canCheck}
                    busy={busy}
                    dateLocale={dateLocale}
                    records={records}
                    onReview={(landing, decision, reason) =>
                      void reviewLanding(landing, decision, reason)
                    }
                    onCorrect={startCorrection}
                  />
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
