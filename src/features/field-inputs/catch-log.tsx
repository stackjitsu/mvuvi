"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { newUuidV4 } from "@/features/reports/report-draft-storage";
import { formatReportDate } from "@/features/reports/report-presentation";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { Button } from "@/components/ui/button";
import {
  FieldInputApiError,
  listCatches,
  submitCatch,
  type CatchRecord,
} from "./field-input-api";

const inputClassName =
  "min-h-12 w-full rounded border border-border bg-surface px-4 py-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const labelClassName = "block space-y-2 text-sm font-semibold text-ink";
const UNITS = ["kg", "piece", "crate", "bucket"] as const;

export function CatchLog({ readOnly = true }: { readOnly?: boolean }) {
  const { t, locale } = useReporterLocale();
  const [items, setItems] = useState<CatchRecord[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [occurredAt, setOccurredAt] = useState(() => localDateTimeValue());
  const [speciesName, setSpeciesName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState<(typeof UNITS)[number]>("kg");
  const [value, setValue] = useState("");
  const [fishingArea, setFishingArea] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const idempotencyKey = useRef(newUuidV4());

  useEffect(() => {
    let active = true;
    listCatches()
      .then((page) => {
        if (!active) return;
        setItems(page.items);
        setNextCursor(page.nextCursor);
      })
      .catch((error: unknown) => {
        if (active) setListError(errorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setListError(null);
    try {
      const page = await listCatches(nextCursor);
      setItems((current) => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (error) {
      setListError(errorMessage(error));
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaved(false);
    const errors: Record<string, string[]> = {};
    if (!occurredAt || Number.isNaN(new Date(occurredAt).getTime())) {
      errors.occurredAt = [t("Enter the date and time of this catch.")];
    }
    if (!speciesName.trim()) {
      errors.speciesName = [t("Enter the species or catch name.")];
    }
    const parsedQuantity = Number(quantity);
    if (
      !Number.isFinite(parsedQuantity) ||
      parsedQuantity <= 0 ||
      parsedQuantity > 1_000_000_000
    ) {
      errors.quantity = [t("Enter a positive quantity.")];
    }
    let totalValueCents: number | null = null;
    if (value.trim()) {
      const parsedValue = Number(value);
      if (
        !Number.isFinite(parsedValue) ||
        parsedValue < 0 ||
        parsedValue > 10_000_000_000
      ) {
        errors.totalValueCents = [t("Enter a valid total value in KES.")];
      } else {
        totalValueCents = Math.round(parsedValue * 100);
      }
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    try {
      const record = await submitCatch({
        catchRecord: {
          occurredAt: new Date(occurredAt).toISOString(),
          speciesName: speciesName.trim(),
          quantity: parsedQuantity,
          unit,
          totalValueCents,
          currency: "KES",
          fishingArea: fishingArea.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        idempotencyKey: idempotencyKey.current,
      });
      setItems((current) => [record, ...current]);
      setSpeciesName("");
      setQuantity("");
      setValue("");
      setFishingArea("");
      setNotes("");
      setOccurredAt(localDateTimeValue());
      setSaved(true);
      idempotencyKey.current = newUuidV4();
    } catch (error) {
      if (error instanceof FieldInputApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(error.message);
      } else {
        setFormError(
          t(
            "We could not save the catch record. Check the fields and try again.",
          ),
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-10">
      {!readOnly && (
        <section aria-labelledby="catch-form-heading">
          <p className="text-sm font-medium text-[var(--color-ink-muted)]">
            {t("Catch & sales")}
          </p>
          <h1
            className="mt-2 text-2xl font-semibold tracking-tight text-ink"
            id="catch-form-heading"
          >
            {t("Add a personal catch note")}
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-[var(--color-ink-muted)]">
            {t(
              "Save your own optional catch note here. BMU station landings are entered separately; this page does not create or change a BMU landing.",
            )}
          </p>

          <form
            className="mt-6 space-y-6 border border-border bg-surface p-5 sm:p-6"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <div>
              <label className={labelClassName} htmlFor="catch-occurred-at">
                {t("Date and time of catch")}
                <input
                  className={inputClassName}
                  id="catch-occurred-at"
                  onChange={(event) => setOccurredAt(event.currentTarget.value)}
                  required
                  type="datetime-local"
                  value={occurredAt}
                />
              </label>
              <FieldError errors={fieldErrors} name="occurredAt" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClassName} htmlFor="catch-species">
                  {t("Species or catch name")}
                  <input
                    className={inputClassName}
                    id="catch-species"
                    maxLength={120}
                    onChange={(event) =>
                      setSpeciesName(event.currentTarget.value)
                    }
                    required
                    type="text"
                    value={speciesName}
                  />
                </label>
                <FieldError errors={fieldErrors} name="speciesName" />
              </div>
              <div>
                <label className={labelClassName} htmlFor="catch-area">
                  {t("Fishing area")}{" "}
                  <span className="font-normal text-ink-muted">
                    {t("(optional)")}
                  </span>
                  <input
                    className={inputClassName}
                    id="catch-area"
                    maxLength={120}
                    onChange={(event) =>
                      setFishingArea(event.currentTarget.value)
                    }
                    type="text"
                    value={fishingArea}
                  />
                </label>
                <FieldError errors={fieldErrors} name="fishingArea" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelClassName} htmlFor="catch-quantity">
                  {t("Quantity")}
                  <input
                    className={inputClassName}
                    id="catch-quantity"
                    min="0"
                    onChange={(event) => setQuantity(event.currentTarget.value)}
                    required
                    step="0.001"
                    type="number"
                    value={quantity}
                  />
                </label>
                <FieldError errors={fieldErrors} name="quantity" />
              </div>
              <div>
                <label className={labelClassName} htmlFor="catch-unit">
                  {t("Unit")}
                  <select
                    className={inputClassName}
                    id="catch-unit"
                    onChange={(event) =>
                      setUnit(
                        event.currentTarget.value as (typeof UNITS)[number],
                      )
                    }
                    value={unit}
                  >
                    {UNITS.map((option) => (
                      <option key={option} value={option}>
                        {unitLabel(option, t)}
                      </option>
                    ))}
                  </select>
                </label>
                <FieldError errors={fieldErrors} name="unit" />
              </div>
              <div>
                <label className={labelClassName} htmlFor="catch-value">
                  {t("Value of this catch (KES)")}{" "}
                  <span className="font-normal text-ink-muted">
                    {t("(optional)")}
                  </span>
                  <input
                    className={inputClassName}
                    id="catch-value"
                    min="0"
                    onChange={(event) => setValue(event.currentTarget.value)}
                    step="0.01"
                    type="number"
                    value={value}
                  />
                </label>
                <FieldError errors={fieldErrors} name="totalValueCents" />
              </div>
            </div>

            <div>
              <label className={labelClassName} htmlFor="catch-notes">
                {t("Notes")}{" "}
                <span className="font-normal text-ink-muted">
                  {t("(optional)")}
                </span>
                <textarea
                  className={`${inputClassName} min-h-24 resize-y`}
                  id="catch-notes"
                  maxLength={1_000}
                  onChange={(event) => setNotes(event.currentTarget.value)}
                  rows={3}
                  value={notes}
                />
              </label>
              <FieldError errors={fieldErrors} name="notes" />
            </div>

            {formError ? (
              <p className="text-sm font-medium text-danger" role="alert">
                {formError}
              </p>
            ) : null}
            {saved ? (
              <p
                className="text-sm font-medium text-brand-strong"
                role="status"
              >
                {t("Catch record saved.")}
              </p>
            ) : null}

            <Button disabled={submitting} type="submit">
              {submitting ? t("Saving catch record…") : t("Save catch record")}
            </Button>
          </form>
        </section>
      )}
      {readOnly && (
        <p className="rounded-xl border border-border bg-surface p-4 text-sm text-ink-muted">
          {t(
            "Historical records remain available. Ask Mvuvi for help with new records or corrections.",
          )}
        </p>
      )}

      <section aria-labelledby="catch-history-heading">
        <h2
          className="text-xl font-semibold tracking-tight text-ink"
          id="catch-history-heading"
        >
          {t("Your catch records")}
        </h2>
        {listError ? (
          <p className="mt-4 text-sm font-medium text-danger" role="alert">
            {listError}
          </p>
        ) : null}
        {loading ? (
          <p className="mt-4 text-[var(--color-ink-muted)]" role="status">
            {t("Loading catch records…")}
          </p>
        ) : items.length === 0 ? (
          <p className="mt-4 border border-dashed border-border bg-surface p-6 text-[var(--color-ink-muted)]">
            {t("No catch records yet.")}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border border-y border-border bg-surface">
            {items.map((item) => (
              <li className="p-5" key={item.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-ink">
                      {item.speciesName}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                      {formatReportDate(item.occurredAt, locale)}
                    </p>
                  </div>
                  <p className="font-semibold text-ink">
                    {formatQuantity(item.quantity, item.unit, locale, t)}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
                  {item.totalValueCents !== null ? (
                    <span>
                      {t("Total value")}:{" "}
                      {new Intl.NumberFormat(locale, {
                        style: "currency",
                        currency: item.currency,
                        maximumFractionDigits: 2,
                      }).format(item.totalValueCents / 100)}
                    </span>
                  ) : null}
                  {item.fishingArea ? (
                    <span>
                      {t("Fishing area")}: {item.fishingArea}
                    </span>
                  ) : null}
                </div>
                {item.notes ? (
                  <p className="mt-2 text-sm leading-6 text-ink-muted">
                    {item.notes}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {nextCursor ? (
          <div className="mt-5 text-center">
            <button
              className="rounded border border-border px-5 py-3 font-semibold text-ink hover:bg-surface-muted disabled:opacity-60"
              disabled={loadingMore}
              onClick={() => void loadMore()}
              type="button"
            >
              {loadingMore ? t("Loading…") : t("Load more catch records")}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function FieldError({
  errors,
  name,
}: {
  errors: Record<string, string[]>;
  name: string;
}) {
  const message = errors[name]?.[0];
  return message ? (
    <p className="mt-1 text-sm font-medium text-danger" role="alert">
      {message}
    </p>
  ) : null;
}

function unitLabel(
  unit: (typeof UNITS)[number],
  t: ReturnType<typeof useReporterLocale>["t"],
): string {
  switch (unit) {
    case "kg":
      return t("kg");
    case "piece":
      return t("pieces");
    case "crate":
      return t("crates");
    case "bucket":
      return t("buckets");
  }
}

function formatQuantity(
  quantity: number,
  unit: string,
  locale: string,
  t: ReturnType<typeof useReporterLocale>["t"],
): string {
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 3,
  }).format(quantity);
  const label =
    unit === "kg"
      ? t("kg")
      : unit === "piece"
        ? t("pieces")
        : unit === "crate"
          ? t("crates")
          : unit === "bucket"
            ? t("buckets")
            : unit;
  return `${formatted} ${label}`;
}

function localDateTimeValue(): string {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function errorMessage(error: unknown): string {
  return error instanceof FieldInputApiError
    ? error.message
    : "We could not load catch records. Please try again.";
}
