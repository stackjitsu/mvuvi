"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function LandingSummaryExport({
  siteId,
  status = "",
  species = "",
}: {
  siteId: string;
  /** Optional landing-list filters applied to the export as well. */
  status?: string;
  species?: string;
}) {
  const { t } = useReporterLocale();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("loading");
    try {
      const query = new URLSearchParams({ from, to, format: "csv" });
      if (status) query.set("status", status);
      if (species.trim()) query.set("species", species.trim());
      const response = await fetch(
        `/api/v1/ops/sites/${encodeURIComponent(siteId)}/landing-summary?${query}`,
        { credentials: "same-origin" },
      );
      if (!response.ok) throw new Error("Summary unavailable");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `mvuvi-landing-summary-${from}-${to}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setState("idle");
    } catch {
      setState("error");
    }
  }
  return (
    <details className="rounded-xl border border-border bg-surface p-4">
      <summary className="min-h-11 cursor-pointer font-semibold text-ocean-deep">
        {t("Export nonfinancial site summary")}
      </summary>
      <p className="mt-2 text-sm leading-6 text-ink-muted">
        {t(
          "Choose up to 366 days. Export separates record status, species and weight source; it does not include fisher finances or send data externally.",
        )}
      </p>
      {(status || species.trim()) && (
        <p className="mt-2 text-sm font-medium text-ink">
          {t("The status and species filters above also apply to this export.")}
        </p>
      )}
      <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={submit}>
        <label className="text-sm font-semibold">
          {t("From date")}
          <input
            className="mt-1 block min-h-11 rounded-lg border border-border bg-surface px-3"
            type="date"
            required
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>
        <label className="text-sm font-semibold">
          {t("To date")}
          <input
            className="mt-1 block min-h-11 rounded-lg border border-border bg-surface px-3"
            type="date"
            required
            min={from || undefined}
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>
        <Button disabled={state === "loading"} size="compact" type="submit">
          {state === "loading" ? t("Preparing…") : t("Download CSV")}
        </Button>
      </form>
      {state === "error" && (
        <p className="mt-3 text-sm text-danger" role="alert">
          {t(
            "The summary could not be exported. Check the dates, use a shorter range, and try again.",
          )}
        </p>
      )}
    </details>
  );
}
