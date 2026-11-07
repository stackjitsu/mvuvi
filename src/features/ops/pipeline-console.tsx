"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MotionReveal } from "@/components/ui/motion-reveal";
import {
  fetchOpsPhotoBlob,
  fetchOpsPipeline,
  type OpsJob,
  type OpsPipeline,
} from "./pipeline-api";

const REFRESH_INTERVAL_MS = 2000;

const STATUS_VARIANTS: Record<string, BadgeVariant> = {
  queued: "secondary",
  processing: "default",
  result_ready: "success",
  needs_review: "warning",
  failed: "danger",
};

const SUMMARY_ORDER = [
  "queued",
  "processing",
  "result_ready",
  "needs_review",
  "failed",
] as const;

export function OpsConsole({ enabled }: { enabled: boolean }) {
  const [token, setToken] = useState("");
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [pipeline, setPipeline] = useState<OpsPipeline | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(true);
  const [expandedJob, setExpandedJob] = useState<string | null>(null);

  useEffect(() => {
    if (!activeToken || !live) return;

    let cancelled = false;
    const tick = async () => {
      try {
        const snapshot = await fetchOpsPipeline(activeToken);
        if (cancelled) return;
        setPipeline(snapshot);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setPipeline(null);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "The pipeline could not be read.",
        );
      }
    };

    void tick();
    const timer = window.setInterval(() => {
      void tick();
    }, REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeToken, live]);

  function connect() {
    const value = token.trim();
    if (!value) return;
    setActiveToken(value);
    setError(null);
  }

  function disconnect() {
    setActiveToken(null);
    setPipeline(null);
    setError(null);
  }

  const summary = useMemo(() => {
    if (!pipeline) return [];
    return SUMMARY_ORDER.map((status) => ({
      status,
      count: pipeline.counts[status] ?? 0,
    }));
  }, [pipeline]);

  if (!enabled) {
    return (
      <div className="min-h-screen bg-canvas px-4 py-6 sm:px-6">
        <Card className="mx-auto max-w-3xl p-5">
          <h1 className="text-xl font-bold text-ocean-deep">
            Mvuvi ops console
          </h1>
          <p className="mt-3 text-sm text-ink-muted">
            The ops console is disabled. Set <code>OPS_CONSOLE_TOKEN</code> in
            the environment and restart the server to enable it.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="rounded-2xl border border-border bg-surface p-5 text-ink shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ocean-deep">
                Mvuvi ops console
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Live view of the classification worker: queue state, attempts,
                model output, and real failures.
              </p>
            </div>
            <Badge variant="outline">Development view</Badge>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="flex-1 basis-64 text-sm font-semibold text-ink">
              Console token
              <input
                type="password"
                value={token}
                autoComplete="off"
                placeholder="OPS_CONSOLE_TOKEN"
                onChange={(event) => setToken(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") connect();
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3 py-2 font-normal text-ink focus-visible:outline-2 focus-visible:outline-focus"
              />
            </label>
            <Button onClick={connect} size="compact">
              Connect
            </Button>
            <Button onClick={disconnect} size="compact" variant="secondary">
              Disconnect
            </Button>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={live}
                onChange={(event) => setLive(event.target.checked)}
                className="h-4 w-4"
              />
              Auto refresh
            </label>
          </div>

          {error ? (
            <p className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
              {error}
            </p>
          ) : null}
        </header>

        {pipeline ? (
          <>
            <section className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <MotionReveal delay={0}>
                <SummaryCard label="Total jobs" value={pipeline.total} />
              </MotionReveal>
              {summary.map((entry) => (
                <MotionReveal
                  delay={0.04 * (SUMMARY_ORDER.indexOf(entry.status) + 1)}
                  key={entry.status}
                >
                  <SummaryCard
                    label={formatStatus(entry.status)}
                    value={entry.count}
                  />
                </MotionReveal>
              ))}
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wide text-ocean-deep">
                  Classification jobs
                </h2>
                <p className="text-xs text-ink-muted">
                  Snapshot {formatTime(pipeline.generatedAt)} · last activity{" "}
                  {formatTime(pipeline.lastActivityAt)} · oldest queued{" "}
                  {formatTime(pipeline.oldestQueuedAt)}
                </p>
              </div>

              {pipeline.jobs.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">
                  No classification jobs yet. Submit a report to see the worker
                  pick it up.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {pipeline.jobs.map((job) => (
                    <JobRow
                      key={job.jobId}
                      job={job}
                      token={activeToken ?? ""}
                      expanded={expandedJob === job.jobId}
                      onToggle={() =>
                        setExpandedJob((current) =>
                          current === job.jobId ? null : job.jobId,
                        )
                      }
                    />
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="h-full rounded-xl border-t-2 border-t-brand p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-ocean-deep">
        {value}
      </p>
    </Card>
  );
}

function JobRow({
  job,
  token,
  expanded,
  onToggle,
}: {
  job: OpsJob;
  token: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="rounded-xl border border-border bg-canvas">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex min-h-12 w-full flex-wrap items-center gap-3 rounded-xl px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-focus"
      >
        <Badge variant={STATUS_VARIANTS[job.status] ?? "outline"}>
          {formatStatus(job.status)}
        </Badge>
        <span className="font-mono text-xs text-ink-muted">
          report {shortId(job.reportId)}
        </span>
        {job.outcome ? (
          <span className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-ink-muted ring-1 ring-border">
            {job.outcome}
          </span>
        ) : null}
        {job.label ? (
          <span className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-ink-muted ring-1 ring-border">
            {job.label} {job.score === null ? "" : job.score.toFixed(3)}
            {job.detectionCount === null ? "" : ` · ${job.detectionCount} det`}
          </span>
        ) : null}
        {job.modelId ? (
          <span className="rounded-lg bg-white px-2 py-1 text-xs text-ink-muted ring-1 ring-border">
            {job.modelId}
            {job.modelVersion ? `@${job.modelVersion}` : ""}
          </span>
        ) : null}
        {job.durationMs !== null ? (
          <span className="text-xs text-ink-muted">{job.durationMs} ms</span>
        ) : null}
        <span className="ml-auto text-xs text-ink-muted">
          attempts {job.attemptCount}/{job.attempts} ·{" "}
          {formatTime(job.updatedAt)}
        </span>
      </button>

      {job.lastError ? (
        <p className="mx-4 mb-3 rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
          {job.lastError.code}
          {job.lastError.retryable ? " (retryable)" : " (permanent)"} —{" "}
          {job.lastError.message}
        </p>
      ) : null}

      {expanded ? (
        <div className="border-t border-border px-4 py-3">
          <div className="grid gap-4 lg:grid-cols-2">
            <JobPhoto
              token={token}
              reportId={job.reportId}
              detections={job.detections}
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Attempt history
              </p>
              {job.attemptHistory.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">
                  No attempt has started yet.
                </p>
              ) : (
                <ol className="mt-2 space-y-2">
                  {job.attemptHistory.map((attempt) => (
                    <li
                      key={attempt.attemptNumber}
                      className="rounded-lg bg-white px-3 py-2 text-xs text-ink-muted ring-1 ring-border"
                    >
                      <span className="font-semibold">
                        Attempt {attempt.attemptNumber}
                      </span>
                      <span className="ml-2 text-ink-muted">
                        {formatTime(attempt.startedAt)}
                      </span>
                      {attempt.finishedAt ? (
                        <span className="ml-2 text-ink-muted">
                          → {formatTime(attempt.finishedAt)}
                        </span>
                      ) : (
                        <span className="ml-2 font-semibold text-brand-strong">
                          in progress
                        </span>
                      )}
                      {attempt.outcome ? (
                        <span className="ml-2 font-semibold">
                          {attempt.outcome}
                        </span>
                      ) : null}
                      {attempt.errorCode ? (
                        <span className="ml-2 font-semibold text-danger">
                          {attempt.errorCode}
                        </span>
                      ) : null}
                      {attempt.modelId ? (
                        <span className="ml-2 text-ink-muted">
                          {attempt.modelId}
                          {attempt.modelVersion
                            ? `@${attempt.modelVersion}`
                            : ""}
                        </span>
                      ) : null}
                      {attempt.durationMs !== null ? (
                        <span className="ml-2 text-ink-muted">
                          {attempt.durationMs} ms
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-3 text-xs text-ink-muted">
                job {job.jobId} · contract {job.contractVersion ?? "—"} ·{" "}
                {job.scoreSemantics ?? "no score semantics"}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function JobPhoto({
  token,
  reportId,
  detections,
}: {
  token: string;
  reportId: string;
  detections: OpsJob["detections"];
}) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    fetchOpsPhotoBlob(token, reportId)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPhotoUrl(objectUrl);
      })
      .catch(() => {
        if (cancelled) return;
        setError("The stored report photo could not be read.");
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, reportId]);

  return (
    <figure className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Report photo and model detections
      </p>
      {error ? (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
          {error}
        </p>
      ) : null}
      {photoUrl ? (
        <div className="relative inline-block max-w-full">
          {/* eslint-disable-next-line @next/next/no-img-element -- private blob URL from the token-gated ops photo route; next/image optimization and caching do not apply */}
          <img
            src={photoUrl}
            alt={`Report photo for report ${reportId}`}
            className="block max-h-96 w-auto rounded-lg ring-1 ring-border"
          />
          {detections.map((detection, index) => (
            <div
              key={`${detection.label}-${index}`}
              className="absolute border-2 border-brand"
              style={{
                left: `${detection.box.x1 * 100}%`,
                top: `${detection.box.y1 * 100}%`,
                width: `${(detection.box.x2 - detection.box.x1) * 100}%`,
                height: `${(detection.box.y2 - detection.box.y1) * 100}%`,
              }}
            >
              <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-brand px-1 text-[10px] font-bold text-white">
                {detection.label} {detection.score.toFixed(3)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {photoUrl && detections.length === 0 ? (
        <p className="text-xs text-ink-muted">
          The model returned no detection boxes for this image.
        </p>
      ) : null}
    </figure>
  );
}

function formatStatus(status: string): string {
  return status
    .split(/[_-]/u)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function shortId(value: string): string {
  return value.length > 12 ? `${value.slice(0, 8)}…` : value;
}

function formatTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString();
}
