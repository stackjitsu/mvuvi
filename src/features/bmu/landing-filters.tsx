"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

export type LandingFilterValues = {
  from: string;
  to: string;
  status: string;
  species: string;
};

export const emptyLandingFilters: LandingFilterValues = {
  from: "",
  to: "",
  status: "",
  species: "",
};

const STATUS_LABELS: Array<[string, MessageKey]> = [
  ["pending", "Needs checking"],
  ["correction_requested", "Correction awaiting check"],
  ["returned", "Returned for correction"],
  ["verified", "Checked — weight verified"],
];

export function hasLandingFilters(filters: LandingFilterValues) {
  return Boolean(
    filters.from || filters.to || filters.status || filters.species.trim(),
  );
}

// Query string for the landing list API; empty values are left out.
export function landingFilterParams(filters: LandingFilterValues) {
  const params = new URLSearchParams();
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.status) params.set("status", filters.status);
  if (filters.species.trim()) params.set("species", filters.species.trim());
  return params;
}

export function LandingFilters({
  value,
  onApply,
}: {
  value: LandingFilterValues;
  onApply: (filters: LandingFilterValues) => void;
}) {
  const { t } = useReporterLocale();
  const [draft, setDraft] = useState(value);
  const [invalidRange, setInvalidRange] = useState(false);
  const set = (key: keyof LandingFilterValues) => (next: string) =>
    setDraft((current) => ({ ...current, [key]: next }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.from && draft.to && draft.to < draft.from) {
      setInvalidRange(true);
      return;
    }
    setInvalidRange(false);
    onApply({ ...draft, species: draft.species.trim() });
  }

  function clear() {
    setDraft(emptyLandingFilters);
    setInvalidRange(false);
    onApply(emptyLandingFilters);
  }

  const inputClass =
    "mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3";
  return (
    <form
      aria-label={t("Filter records")}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
      onSubmit={submit}
    >
      <label className="text-sm font-medium text-ink">
        {t("From date")}
        <input
          className={inputClass}
          name="from"
          onChange={(event) => set("from")(event.target.value)}
          type="date"
          value={draft.from}
        />
      </label>
      <label className="text-sm font-medium text-ink">
        {t("To date")}
        <input
          className={inputClass}
          min={draft.from || undefined}
          name="to"
          onChange={(event) => set("to")(event.target.value)}
          type="date"
          value={draft.to}
        />
      </label>
      <label className="text-sm font-medium text-ink">
        {t("Landing status")}
        <select
          className={inputClass}
          name="status"
          onChange={(event) => set("status")(event.target.value)}
          value={draft.status}
        >
          <option value="">{t("All statuses")}</option>
          {STATUS_LABELS.map(([status, label]) => (
            <option key={status} value={status}>
              {t(label)}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-ink">
        {t("Species contains")}
        <input
          className={inputClass}
          maxLength={120}
          name="species"
          onChange={(event) => set("species")(event.target.value)}
          type="text"
          value={draft.species}
        />
      </label>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-1">
        <Button size="compact" type="submit">
          {t("Apply filters")}
        </Button>
        <Button
          onClick={clear}
          size="compact"
          type="button"
          variant="secondary"
        >
          {t("Clear filters")}
        </Button>
      </div>
      {invalidRange && (
        <p
          className="text-sm text-danger sm:col-span-2 lg:col-span-5"
          role="alert"
        >
          {t("The end date must be on or after the start date.")}
        </p>
      )}
    </form>
  );
}
