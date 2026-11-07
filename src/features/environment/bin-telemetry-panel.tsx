"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { useReporterLocale } from "@/features/locale/locale-provider";

type BinReading = {
  id: string;
  source: string;
  deviceId: string;
  assetRef: string;
  eventId: string;
  sequence: number;
  sensorType: string;
  distanceCm: number | null;
  fillPercent: number | null;
  quality: string;
  payloadSha256: string;
  capturedAt: string | null;
  receivedAt: string;
};

const exampleEvent = {
  schemaVersion: "bin-telemetry-draft-v1",
  simulated: true,
  provenance: "wokwi_simulated",
  transport: "wokwi_serial",
  deviceId: "wokwi-bin-001",
  siteRef: "demo-site-001",
  assetRef: "demo-bin-001",
  eventId: "bin-1a2b3c4d-1",
  sequence: 1,
  capturedAt: null,
  uptimeMs: 12000,
  measurement: {
    sensorType: "generic_ultrasonic_distance_proxy",
    distanceCm: 42,
    fillPercent: 60,
    validSamples: 5,
    requestedSamples: 5,
    quality: "valid",
  },
  calibration: { emptyDistanceCm: 90, fullDistanceCm: 10 },
};

export function BinTelemetryPanel({
  siteId,
  canImport,
}: {
  siteId: string;
  canImport: boolean;
}) {
  const { locale, t } = useReporterLocale();
  const [items, setItems] = useState<BinReading[]>([]);
  const [input, setInput] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch(
      `/api/v1/ops/sites/${encodeURIComponent(siteId)}/bin-telemetry`,
      { credentials: "same-origin" },
    );
    if (!response.ok) throw new Error(t("Bin readings could not be loaded."));
    const body = (await response.json()) as { items: BinReading[] };
    setItems(body.items);
    setState("ready");
  }, [siteId, t]);

  useEffect(() => {
    let active = true;
    void fetch(
      `/api/v1/ops/sites/${encodeURIComponent(siteId)}/bin-telemetry`,
      {
        credentials: "same-origin",
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("load failed");
        return (await response.json()) as { items: BinReading[] };
      })
      .then((body) => {
        if (active) {
          setItems(body.items);
          setState("ready");
        }
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, [siteId]);

  async function importEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setNoticeError(false);
    let parsed: unknown;
    try {
      parsed = JSON.parse(input);
    } catch {
      setNotice(t("Paste one complete Wokwi JSON event."));
      setNoticeError(true);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/bin-telemetry`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed),
        },
      );
      const body = (await response.json().catch(() => null)) as {
        item?: BinReading;
        replay?: boolean;
        error?: { message?: string };
      } | null;
      if (!response.ok || !body?.item) {
        throw new Error(
          body?.error?.message ?? t("Wokwi reading was not saved."),
        );
      }
      setNotice(
        body.replay
          ? t("This synthetic event was already saved; no duplicate was added.")
          : t("Synthetic Wokwi reading saved on the server."),
      );
      setNoticeError(false);
      try {
        await refresh();
      } catch {
        setState("error");
      }
    } catch (cause) {
      setNoticeError(true);
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("Wokwi reading was not saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  const formatter = new Intl.DateTimeFormat(
    locale === "sw" ? "sw-KE" : "en-KE",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Nairobi",
    },
  );

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-ocean-deep">
            {t("Bin sensor rehearsal")}
          </h3>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-muted">
            {t(
              "Paste one line from the Wokwi serial monitor. This local import stores synthetic readings only; it does not contact a collector.",
            )}
          </p>
        </div>
        <Badge variant="warning">{t("Synthetic only")}</Badge>
      </div>

      {canImport && (
        <form className="space-y-3" onSubmit={importEvent}>
          <label className="block text-sm font-medium text-ink">
            {t("Wokwi telemetry JSON")}
            <textarea
              className="mt-2 min-h-36 w-full rounded-lg border border-border bg-canvas p-3 font-mono text-xs"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label={t("Wokwi telemetry JSON")}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-ink hover:bg-canvas"
              onClick={() => setInput(JSON.stringify(exampleEvent, null, 2))}
              type="button"
            >
              {t("Load synthetic sample")}
            </button>
            <button
              className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
              disabled={busy || !input.trim()}
              type="submit"
            >
              {busy ? t("Saving…") : t("Import simulated reading")}
            </button>
          </div>
        </form>
      )}

      {notice && (
        <p
          role={noticeError ? "alert" : "status"}
          className={`rounded-lg p-3 text-sm ${noticeError ? "border border-danger/40 text-danger" : "bg-brand-soft text-ink"}`}
        >
          {notice}
        </p>
      )}

      <div className="space-y-3 border-t border-border pt-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-semibold text-ink">{t("Recent bin readings")}</h4>
          <button
            className="min-h-10 rounded-lg border border-border px-3 text-sm font-medium text-ink hover:bg-canvas"
            onClick={() => void refresh().catch(() => setState("error"))}
            type="button"
          >
            {t("Refresh")}
          </button>
        </div>
        {state === "loading" ? (
          <p className="text-sm text-ink-muted">{t("Loading bin readings…")}</p>
        ) : state === "error" ? (
          <p className="text-sm text-danger" role="alert">
            {t("Bin readings could not be loaded.")}
          </p>
        ) : items.length === 0 ? (
          <p className="rounded-lg bg-canvas p-3 text-sm text-ink-muted">
            {t("No bin readings have been imported for this site.")}
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-border bg-canvas p-3 sm:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{item.assetRef}</p>
                  <Badge variant="warning">{t("Wokwi simulated")}</Badge>
                </div>
                {item.fillPercent === null ? (
                  <p className="mt-2 text-sm font-medium text-ink-muted">
                    {t("Fill level unknown — insufficient sensor samples")}
                  </p>
                ) : (
                  <div className="mt-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-ink">
                        {item.fillPercent.toLocaleString(
                          locale === "sw" ? "sw-KE" : "en-KE",
                          { maximumFractionDigits: 1 },
                        )}
                        % {t("estimated volume fill")}
                      </span>
                      <span className="text-ink-muted">
                        {item.distanceCm?.toLocaleString(
                          locale === "sw" ? "sw-KE" : "en-KE",
                          { maximumFractionDigits: 1 },
                        )}{" "}
                        cm
                      </span>
                    </div>
                    <progress
                      className="mt-2 h-3 w-full accent-brand"
                      max={100}
                      value={item.fillPercent}
                      aria-label={t("Estimated fill percentage")}
                    />
                  </div>
                )}
                <p className="mt-2 text-xs text-ink-muted">
                  {t("Device")}: {item.deviceId} · {t("Event")}: {item.eventId}{" "}
                  · {t("Received")}:{" "}
                  {formatter.format(new Date(item.receivedAt))}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {t("Capture time")}:{" "}
                  {item.capturedAt
                    ? formatter.format(new Date(item.capturedAt))
                    : t("Unknown")}{" "}
                  · {t("Quality")}: {item.quality}
                </p>
                <p className="mt-2 text-xs leading-5 text-ink-muted">
                  {t(
                    "Fill is an estimate, not waste weight or proof of collection. This site-level reading is not automatically linked to any particular image.",
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
