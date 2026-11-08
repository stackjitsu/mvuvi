"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";
import {
  parseRecordNumber,
  type ParsedRecordNumber,
} from "@/lib/record-number";

export type LookupStatus =
  "idle" | "searching" | "found" | "not_found" | "error";

// Search box for an official record number (LDG-, ENV-, REF-). The server
// scopes the lookup to the selected site; anything else reads as not found.
export function RecordLookup({
  id,
  label,
  invalidMessage,
  accepts,
  status,
  searchedNumber,
  onSearch,
  onClear,
  children,
}: {
  id: string;
  label: string;
  invalidMessage: string;
  accepts: (parsed: ParsedRecordNumber) => boolean;
  status: LookupStatus;
  searchedNumber: string;
  onSearch: (value: string) => void;
  onClear: () => void;
  children?: ReactNode;
}) {
  const { t } = useReporterLocale();
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseRecordNumber(value);
    if (!parsed || !accepts(parsed)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onSearch(value.trim());
  }

  function clear() {
    setValue("");
    setInvalid(false);
    onClear();
  }

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-xl border border-border bg-surface p-4"
      role="search"
    >
      <h3
        className="text-base font-semibold text-ocean-deep"
        id={`${id}-heading`}
      >
        {t("Find a record by number")}
      </h3>
      <form className="mt-2 flex flex-wrap items-end gap-3" onSubmit={submit}>
        <label className="min-w-0 flex-1 basis-64 text-sm font-medium text-ink">
          {label}
          <input
            aria-describedby={invalid ? `${id}-invalid` : undefined}
            aria-invalid={invalid || undefined}
            autoComplete="off"
            className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3 font-plate uppercase"
            maxLength={40}
            name="recordNumber"
            onChange={(event) => setValue(event.target.value)}
            spellCheck={false}
            type="search"
            value={value}
          />
        </label>
        <Button disabled={status === "searching"} size="compact" type="submit">
          {status === "searching" ? t("Searching…") : t("Find")}
        </Button>
        {(status !== "idle" || value) && (
          <Button
            onClick={clear}
            size="compact"
            type="button"
            variant="secondary"
          >
            {t("Clear search")}
          </Button>
        )}
      </form>
      <div aria-live="polite">
        {invalid && (
          <p className="mt-2 text-sm text-danger" id={`${id}-invalid`}>
            {invalidMessage}
          </p>
        )}
        {!invalid && status === "not_found" && (
          <p className="mt-2 text-sm text-ink">
            {t("No record {number} was found at this site.", {
              number: searchedNumber,
            })}
          </p>
        )}
        {!invalid && status === "error" && (
          <p className="mt-2 text-sm text-danger" role="alert">
            {t("The search could not be completed. Try again.")}
          </p>
        )}
      </div>
      {status === "found" && children && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-semibold text-ink-muted">
            {t("Search result")}
          </p>
          {children}
        </div>
      )}
    </section>
  );
}
