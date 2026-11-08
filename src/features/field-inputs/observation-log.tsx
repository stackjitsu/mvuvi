"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { newUuidV4 } from "@/features/reports/report-draft-storage";
import { isSupportedPhoto } from "@/features/reports/report-draft-validation";
import { formatReportDate } from "@/features/reports/report-presentation";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { Button } from "@/components/ui/button";
import {
  FieldInputApiError,
  listObservations,
  submitObservation,
  type FieldObservationRecord,
  type ObservationKind,
  type ObservedSeverity,
} from "./field-input-api";
import {
  EMPTY_LOCATION,
  LocationEditor,
  normalizedLocation,
  type LocationValue,
} from "./location-editor";

const inputClassName =
  "min-h-12 w-full rounded-lg border border-border bg-surface px-4 py-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const labelClassName = "block space-y-2 text-sm font-semibold text-ink";

const KINDS: ObservationKind[] = [
  "pollution",
  "species_sighting",
  "hazard",
  "other",
];

const SEVERITIES: ObservedSeverity[] = ["low", "medium", "high"];

export function ObservationLog({ readOnly = true }: { readOnly?: boolean }) {
  const { t, locale } = useReporterLocale();
  const [items, setItems] = useState<FieldObservationRecord[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [kind, setKind] = useState<ObservationKind>("pollution");
  const [observedAt, setObservedAt] = useState(() => localDateTimeValue());
  const [speciesName, setSpeciesName] = useState("");
  const [severity, setSeverity] = useState<ObservedSeverity | "">("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const idempotencyKey = useRef(newUuidV4());

  useEffect(() => {
    let active = true;
    listObservations()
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
      const page = await listObservations(nextCursor);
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
    if (!observedAt || Number.isNaN(new Date(observedAt).getTime())) {
      errors.observedAt = [t("Enter the date and time you observed this.")];
    }
    if (kind === "species_sighting" && !speciesName.trim()) {
      errors.speciesName = [
        t("Enter the common/local name used in your area."),
      ];
    }
    const normalized = normalizedLocation(location);
    if (!normalized) {
      errors.location = [
        t("Confirm that these coordinates are correct for this observation."),
      ];
      if (!location.latitude.trim() || !location.longitude.trim()) {
        errors.latitude = [t("Enter a latitude between −90 and 90.")];
        errors.longitude = [t("Enter a longitude between −180 and 180.")];
      }
      if (!location.confirmed) {
        errors.locationConfirmation = [
          t("Confirm that these coordinates are correct for this observation."),
        ];
      }
    }
    if ([...description].length > 1_000) {
      errors.description = [
        t("Description must be 1,000 Unicode code points or fewer."),
      ];
    }
    if (photo && (!isSupportedPhoto(photo) || photo.size > 10 * 1024 * 1024)) {
      errors.photo = [t("Choose a JPEG, PNG, or WebP photo up to 10 MiB.")];
    }
    if (Object.keys(errors).length > 0 || !normalized) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    try {
      const record = await submitObservation({
        observation: {
          kind,
          observedAt: new Date(observedAt).toISOString(),
          location: normalized,
          description: description.trim() || undefined,
          speciesName:
            kind === "species_sighting" ? speciesName.trim() : undefined,
          severity:
            kind === "pollution" || kind === "hazard"
              ? severity || undefined
              : undefined,
        },
        photo,
        idempotencyKey: idempotencyKey.current,
      });
      setItems((current) => [record, ...current]);
      setKind("pollution");
      setObservedAt(localDateTimeValue());
      setSpeciesName("");
      setSeverity("");
      setDescription("");
      setPhoto(null);
      setLocation(EMPTY_LOCATION);
      setSaved(true);
      idempotencyKey.current = newUuidV4();
    } catch (error) {
      if (error instanceof FieldInputApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(error.message);
      } else {
        setFormError(
          t(
            "We could not save the observation. Check the fields and try again.",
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
        <section aria-labelledby="observation-form-heading">
          <p className="text-sm font-medium text-[var(--color-ink-muted)]">
            {t("Field observations")}
          </p>
          <h1
            className="mt-2 text-2xl font-semibold tracking-tight text-ink"
            id="observation-form-heading"
          >
            {t("What did you notice?")}
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-[var(--color-ink-muted)]">
            {t(
              "Choose what you observed, add when and where, and save a private record.",
            )}
          </p>

          <form
            className="mt-6 space-y-6 rounded-2xl border border-border bg-surface p-5 sm:p-6"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <div>
              <label className={labelClassName} htmlFor="observation-kind">
                {t("Observation type")}
                <select
                  className={inputClassName}
                  id="observation-kind"
                  onChange={(event) =>
                    setKind(event.currentTarget.value as ObservationKind)
                  }
                  value={kind}
                >
                  {KINDS.map((option) => (
                    <option key={option} value={option}>
                      {kindLabel(option, t)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <label
                className={labelClassName}
                htmlFor="observation-observed-at"
              >
                {t("Date and time observed")}
                <input
                  className={inputClassName}
                  id="observation-observed-at"
                  onChange={(event) => setObservedAt(event.currentTarget.value)}
                  required
                  type="datetime-local"
                  value={observedAt}
                />
              </label>
              <FieldError errors={fieldErrors} name="observedAt" />
            </div>

            {kind === "species_sighting" ? (
              <div>
                <label className={labelClassName} htmlFor="observation-species">
                  {t("Common/local name")}
                  <input
                    className={inputClassName}
                    id="observation-species"
                    maxLength={120}
                    onChange={(event) =>
                      setSpeciesName(event.currentTarget.value)
                    }
                    required
                    type="text"
                    value={speciesName}
                  />
                  <span className="block text-sm font-normal leading-6 text-ink-muted">
                    {t(
                      "Use the name people use in your area. A scientific name is not needed.",
                    )}
                  </span>
                </label>
                <FieldError errors={fieldErrors} name="speciesName" />
              </div>
            ) : null}

            {kind === "pollution" || kind === "hazard" ? (
              <div>
                <label
                  className={labelClassName}
                  htmlFor="observation-severity"
                >
                  {t("Severity")}{" "}
                  <span className="font-normal text-ink-muted">
                    {t("(optional)")}
                  </span>
                  <select
                    className={inputClassName}
                    id="observation-severity"
                    onChange={(event) =>
                      setSeverity(
                        event.currentTarget.value as ObservedSeverity | "",
                      )
                    }
                    value={severity}
                  >
                    <option value="">{t("Not specified")}</option>
                    {SEVERITIES.map((option) => (
                      <option key={option} value={option}>
                        {severityLabel(option, t)}
                      </option>
                    ))}
                  </select>
                </label>
                <FieldError errors={fieldErrors} name="severity" />
              </div>
            ) : null}

            <div>
              <label className={labelClassName} htmlFor="observation-photo">
                {t("Photo")}{" "}
                <span className="font-normal text-ink-muted">
                  {t("(optional)")}
                </span>
                <input
                  accept="image/jpeg,image/png,image/webp"
                  className={inputClassName}
                  id="observation-photo"
                  onChange={(event) =>
                    setPhoto(event.currentTarget.files?.[0] ?? null)
                  }
                  type="file"
                />
              </label>
              <p className="mt-1 text-xs text-ink-muted">
                {t("JPEG, PNG, or WebP, up to 10 MiB.")}
              </p>
              <FieldError errors={fieldErrors} name="photo" />
            </div>

            <LocationEditor
              disabled={submitting}
              errors={fieldErrors}
              idPrefix="observation"
              onChange={setLocation}
              value={location}
            />

            <div>
              <label
                className={labelClassName}
                htmlFor="observation-description"
              >
                {t("Description")}{" "}
                <span className="font-normal text-ink-muted">
                  {t("(optional)")}
                </span>
                <textarea
                  className={`${inputClassName} min-h-28 resize-y`}
                  id="observation-description"
                  maxLength={1_000}
                  onChange={(event) =>
                    setDescription(event.currentTarget.value)
                  }
                  rows={4}
                  value={description}
                />
              </label>
              <FieldError errors={fieldErrors} name="description" />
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
                {t("Observation saved.")}
              </p>
            ) : null}

            <Button disabled={submitting} type="submit">
              {submitting ? t("Saving observation…") : t("Save observation")}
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

      <section aria-labelledby="observation-history-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            className="text-xl font-semibold tracking-tight text-ink"
            id="observation-history-heading"
          >
            {t("Your observations")}
          </h2>
          <p className="text-sm text-[var(--color-ink-muted)]">
            {t("Only you can view these records.")}
          </p>
        </div>
        {listError ? (
          <p className="mt-4 text-sm font-medium text-danger" role="alert">
            {listError}
          </p>
        ) : null}
        {loading ? (
          <p className="mt-4 text-[var(--color-ink-muted)]" role="status">
            {t("Loading observations…")}
          </p>
        ) : items.length === 0 ? (
          <p className="mt-4 border border-dashed border-border bg-surface p-6 text-[var(--color-ink-muted)]">
            {t("No field observations yet.")}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border border-y border-border bg-surface">
            {items.map((item) => (
              <li
                className="grid gap-3 p-5 sm:grid-cols-[8rem_1fr]"
                key={item.id}
              >
                {item.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt={t("Photo attached to this private observation")}
                    className="h-28 w-full rounded bg-surface-muted object-cover sm:w-32"
                    src={item.photo.href}
                  />
                ) : (
                  <div className="flex h-28 w-full items-center justify-center rounded bg-[var(--color-surface-muted)] text-xs text-[var(--color-ink-muted)] sm:w-32">
                    {t("No photo")}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink">
                      {kindLabel(item.kind, t)}
                    </h3>
                    {item.severity ? (
                      <span className="rounded-full bg-[var(--color-surface-muted)] px-2 py-1 text-xs font-semibold text-[var(--color-brand-strong)]">
                        {t("Severity")}: {severityLabel(item.severity, t)}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                    {formatReportDate(item.observedAt, locale)}
                  </p>
                  {item.speciesName ? (
                    <p className="mt-2 text-sm font-medium text-ink">
                      {t("Local/common name:")} {item.speciesName}
                    </p>
                  ) : null}
                  {item.description ? (
                    <p className="mt-2 text-sm leading-6 text-ink-muted">
                      {item.description}
                    </p>
                  ) : null}
                  <p className="mt-2 text-xs text-[var(--color-ink-muted)]">
                    {item.location.latitude.toFixed(4)},{" "}
                    {item.location.longitude.toFixed(4)}
                  </p>
                </div>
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
              {loadingMore ? t("Loading…") : t("Load more observations")}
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

function kindLabel(
  kind: ObservationKind,
  t: ReturnType<typeof useReporterLocale>["t"],
): string {
  switch (kind) {
    case "pollution":
      return t("Pollution");
    case "species_sighting":
      return t("Species sighting");
    case "hazard":
      return t("Hazard");
    case "other":
      return t("Other");
  }
}

function severityLabel(
  severity: ObservedSeverity,
  t: ReturnType<typeof useReporterLocale>["t"],
): string {
  switch (severity) {
    case "low":
      return t("Low");
    case "medium":
      return t("Medium");
    case "high":
      return t("High");
  }
}

function localDateTimeValue(): string {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function errorMessage(error: unknown): string {
  return error instanceof FieldInputApiError
    ? error.message
    : "We could not load field observations. Please try again.";
}
