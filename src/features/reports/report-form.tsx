"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ReportApiError, reportIdOf, submitReport } from "./report-api";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_DESCRIPTION_CODE_POINTS = 1_000;
const SUPPORTED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

type FormField =
  | "photo"
  | "observedAt"
  | "latitude"
  | "longitude"
  | "locationConfirmation"
  | "description";

type InitialValues = {
  observedAt?: string;
  latitude?: number;
  longitude?: number;
  description?: string | null;
};

export function ReportForm({
  correctionOf,
  initialValues,
}: {
  correctionOf?: string;
  initialValues?: InitialValues;
}) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [observedAt, setObservedAt] = useState(() =>
    initialValues?.observedAt
      ? toLocalDateTimeInput(initialValues.observedAt)
      : "",
  );
  const [latitude, setLatitude] = useState(
    initialValues?.latitude === undefined ? "" : String(initialValues.latitude),
  );
  const [longitude, setLongitude] = useState(
    initialValues?.longitude === undefined
      ? ""
      : String(initialValues.longitude),
  );
  const [confirmedLocation, setConfirmedLocation] = useState(false);
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FormField, string>>
  >({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [submittedSuccessfully, setSubmittedSuccessfully] = useState(false);
  const [successReportId, setSuccessReportId] = useState<string | null>(null);
  const [successStatuses, setSuccessStatuses] = useState<{
    submission?: string;
    classification?: string;
  }>({});
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(
    null,
  );
  const idempotencyKey = useRef<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!initialValues?.observedAt) {
      const timer = window.setTimeout(() => {
        setObservedAt(toLocalDateTimeInput(new Date().toISOString()));
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [initialValues?.observedAt]);

  useEffect(() => {
    if (!photo || !isSupportedPhoto(photo)) return;

    const url = URL.createObjectURL(photo);
    let active = true;
    const frame = window.requestAnimationFrame(() => {
      if (active) setPreview({ file: photo, url });
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [photo]);

  const previewUrl = preview?.file === photo ? preview.url : null;

  function handleChange() {
    idempotencyKey.current = null;
    setFieldErrors({});
    setRequestError(null);
    setNeedsSignIn(false);
    setSubmittedSuccessfully(false);
    setSuccessReportId(null);
    setSuccessStatuses({});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setRequestError(null);
    setNeedsSignIn(false);
    setSubmittedSuccessfully(false);
    setSuccessReportId(null);
    setSuccessStatuses({});

    const errors = validateForm({
      photo,
      observedAt,
      latitude,
      longitude,
      confirmedLocation,
      description,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setRequestError("Check the fields marked below before submitting.");
      return;
    }

    if (!photo) return;

    const normalizedDescription = description.trim() ? description : undefined;
    const payload = {
      observedAt: new Date(observedAt).toISOString(),
      location: {
        latitude: Number(latitude),
        longitude: Number(longitude),
        confirmed: true as const,
      },
      ...(normalizedDescription === undefined
        ? {}
        : { description: normalizedDescription }),
    };

    setBusy(true);
    try {
      const requestKey = idempotencyKey.current ?? newUuidV4();
      idempotencyKey.current = requestKey;
      const result = await submitReport({
        report: payload,
        photo,
        correctionOf,
        idempotencyKey: requestKey,
      });

      setPhoto(null);
      if (photoInput.current) photoInput.current.value = "";
      setObservedAt(toLocalDateTimeInput(new Date().toISOString()));
      setLatitude("");
      setLongitude("");
      setConfirmedLocation(false);
      setDescription("");
      setFieldErrors({});
      idempotencyKey.current = null;
      setSuccessReportId(reportIdOf(result));
      setSuccessStatuses({
        submission: result.submission?.status,
        classification: result.classification?.status,
      });
      setSubmittedSuccessfully(true);
    } catch (error) {
      if (error instanceof ReportApiError) {
        if (error.status === 401) {
          setNeedsSignIn(true);
          setRequestError("Your session has ended. Sign in to continue.");
        } else if (error.status === 413) {
          setFieldErrors({ photo: "Choose a photo no larger than 10 MiB." });
          setRequestError("The photo is too large. Your form is still here.");
        } else if (error.status === 415) {
          setFieldErrors({ photo: "Choose a JPEG, PNG, or WebP photo." });
          setRequestError(
            "This photo type is not supported. Your form is still here.",
          );
        } else {
          const mappedErrors = mapFieldErrors(error.fieldErrors);
          setFieldErrors(mappedErrors);
          setRequestError(
            error.status === 409
              ? "This submission key was already used for different report details. Change the form and submit again."
              : Object.keys(mappedErrors).length > 0
                ? "Check the fields marked below. Your form data has been kept."
                : `${error.message} Your form data has been kept.`,
          );
        }
      } else {
        setRequestError(
          "We could not confirm the submission. Check your connection and retry; this form is unchanged.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const codePointCount = [...description].length;

  return (
    <section className="mx-auto max-w-2xl">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">
          {correctionOf ? "Correct a report" : "Community report"}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {correctionOf ? "Submit a correction" : "Report a waste observation"}
        </h1>
        <p className="mt-2 leading-6 text-slate-600">
          Add one photo, confirm the location coordinates, and tell us when you
          observed it.
        </p>
        {correctionOf ? (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
            This creates a new report linked to the original. The original
            report and its photo remain unchanged. A new photo is required.
          </p>
        ) : null}
      </div>

      {requestError ? (
        <div
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900"
          role="alert"
        >
          {requestError}{" "}
          {needsSignIn ? (
            <Link className="font-semibold underline" href="/sign-in">
              Sign in
            </Link>
          ) : null}
        </div>
      ) : null}

      <form
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        noValidate
        onChange={handleChange}
        onSubmit={submit}
      >
        <div>
          <label
            className="block space-y-2 text-sm font-semibold text-slate-900"
            htmlFor="report-photo"
          >
            Photo
            <input
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              aria-describedby={
                fieldErrors.photo ? "photo-error" : "photo-help"
              }
              aria-invalid={Boolean(fieldErrors.photo)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base font-normal text-slate-800 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:font-semibold file:text-teal-900 focus:border-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-800/20"
              id="report-photo"
              name="photo"
              ref={photoInput}
              required
              type="file"
              onChange={(event) =>
                setPhoto(event.currentTarget.files?.[0] ?? null)
              }
            />
          </label>
          <p
            className="mt-2 text-sm font-normal leading-5 text-slate-600"
            id="photo-help"
          >
            One JPEG, PNG, or WebP image. Maximum size 10 MiB. Your selected
            photo is sent privately with your report.
          </p>
          <FieldError error={fieldErrors.photo} id="photo-error" />
          {photo ? (
            <div className="mt-3 rounded-xl bg-slate-50 p-3">
              {previewUrl ? (
                // The preview is a local object URL, never a public upload.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt="Preview of the photo selected for this report"
                  className="max-h-72 w-full rounded-lg object-contain"
                  src={previewUrl}
                />
              ) : null}
              <p className="mt-2 break-all text-sm text-slate-700">
                {photo.name} · {formatBytes(photo.size)}
              </p>
              <button
                className="mt-2 rounded-lg px-2 py-1 text-sm font-semibold text-teal-900 underline"
                onClick={() => {
                  photoInput.current?.click();
                }}
                type="button"
              >
                Replace photo
              </button>
            </div>
          ) : null}
        </div>

        <div>
          <label
            className="block space-y-2 text-sm font-semibold text-slate-900"
            htmlFor="observed-at"
          >
            Date and time observed
            <input
              aria-describedby={
                fieldErrors.observedAt ? "observed-at-error" : undefined
              }
              aria-invalid={Boolean(fieldErrors.observedAt)}
              className={inputClassName}
              id="observed-at"
              name="observedAt"
              onChange={(event) => setObservedAt(event.currentTarget.value)}
              required
              type="datetime-local"
              value={observedAt}
            />
          </label>
          <FieldError error={fieldErrors.observedAt} id="observed-at-error" />
        </div>

        <fieldset className="space-y-4">
          <legend className="font-semibold text-slate-900">
            Observation location
          </legend>
          <p className="text-sm leading-5 text-slate-600">
            Enter the location coordinates manually in WGS84 decimal degrees.
            GPS and maps are not used here.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                className="block space-y-2 text-sm font-medium text-slate-800"
                htmlFor="latitude"
              >
                Latitude
                <input
                  aria-describedby={
                    fieldErrors.latitude ? "latitude-error" : "latitude-help"
                  }
                  aria-invalid={Boolean(fieldErrors.latitude)}
                  className={inputClassName}
                  id="latitude"
                  max="90"
                  min="-90"
                  name="latitude"
                  onChange={(event) => {
                    setLatitude(event.currentTarget.value);
                    setConfirmedLocation(false);
                  }}
                  placeholder="-3.3869"
                  required
                  step="any"
                  type="number"
                  value={latitude}
                />
              </label>
              <p className="mt-1 text-xs text-slate-500" id="latitude-help">
                WGS84, from −90 to 90
              </p>
              <FieldError error={fieldErrors.latitude} id="latitude-error" />
            </div>
            <div>
              <label
                className="block space-y-2 text-sm font-medium text-slate-800"
                htmlFor="longitude"
              >
                Longitude
                <input
                  aria-describedby={
                    fieldErrors.longitude ? "longitude-error" : "longitude-help"
                  }
                  aria-invalid={Boolean(fieldErrors.longitude)}
                  className={inputClassName}
                  id="longitude"
                  max="180"
                  min="-180"
                  name="longitude"
                  onChange={(event) => {
                    setLongitude(event.currentTarget.value);
                    setConfirmedLocation(false);
                  }}
                  placeholder="35.7516"
                  required
                  step="any"
                  type="number"
                  value={longitude}
                />
              </label>
              <p className="mt-1 text-xs text-slate-500" id="longitude-help">
                WGS84, from −180 to 180
              </p>
              <FieldError error={fieldErrors.longitude} id="longitude-error" />
            </div>
          </div>
          <div>
            <label className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-800">
              <input
                aria-describedby={
                  fieldErrors.locationConfirmation
                    ? "location-confirmation-error"
                    : undefined
                }
                aria-invalid={Boolean(fieldErrors.locationConfirmation)}
                checked={confirmedLocation}
                className="mt-1 size-5 accent-teal-800"
                name="confirmedLocation"
                onChange={(event) =>
                  setConfirmedLocation(event.currentTarget.checked)
                }
                required
                type="checkbox"
              />
              <span>
                I confirm that I entered the correct WGS84 coordinates for this
                observation.
              </span>
            </label>
            <FieldError
              error={fieldErrors.locationConfirmation}
              id="location-confirmation-error"
            />
          </div>
        </fieldset>

        <div>
          <label
            className="block space-y-2 text-sm font-semibold text-slate-900"
            htmlFor="description"
          >
            Description{" "}
            <span className="font-normal text-slate-500">(optional)</span>
            <textarea
              aria-describedby={`description-count description-help${fieldErrors.description ? " description-error" : ""}`}
              aria-invalid={Boolean(fieldErrors.description)}
              className={`${inputClassName} min-h-28 resize-y`}
              id="description"
              name="description"
              onChange={(event) => setDescription(event.currentTarget.value)}
              placeholder="What did you notice about the waste?"
              rows={4}
              value={description}
            />
          </label>
          <div className="mt-1 flex flex-wrap justify-between gap-x-4 text-xs text-slate-500">
            <span id="description-help">
              Maximum 1,000 Unicode code points.
            </span>
            <span id="description-count" aria-live="polite">
              {codePointCount} / {MAX_DESCRIPTION_CODE_POINTS}
            </span>
          </div>
          <FieldError error={fieldErrors.description} id="description-error" />
        </div>

        <button
          className="w-full rounded-xl bg-teal-800 px-5 py-4 text-base font-bold text-white shadow-sm hover:bg-teal-900 focus:outline-2 focus:outline-offset-2 focus:outline-teal-800 disabled:cursor-wait disabled:opacity-60"
          disabled={busy}
          type="submit"
        >
          {busy
            ? "Submitting…"
            : correctionOf
              ? "Submit correction"
              : "Submit report"}
        </button>
        <p className="text-center text-xs leading-5 text-slate-500">
          Your report and photo are private to your account. Submission is
          explicit; this form does not submit in the background.
        </p>
      </form>

      {submittedSuccessfully ? (
        <div
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-950"
          role="status"
        >
          <p className="font-semibold">Your report was submitted.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold">
              Submission: {displayStatus(successStatuses.submission)}
            </span>
            <span className="rounded-full bg-sky-100 px-3 py-1 font-semibold">
              Classification: {displayStatus(successStatuses.classification)}
            </span>
          </div>
          <p className="mt-2">These are separate report states.</p>
          <Link
            className="font-semibold underline"
            href={
              successReportId
                ? `/reports/${encodeURIComponent(successReportId)}`
                : "/dashboard"
            }
          >
            {successReportId ? "View this report" : "View report history"}
          </Link>
        </div>
      ) : null}
    </section>
  );
}

function FieldError({ error, id }: { error: string | undefined; id: string }) {
  return error ? (
    <p className="mt-1 text-sm font-medium text-red-800" id={id} role="alert">
      {error}
    </p>
  ) : null;
}

function validateForm({
  photo,
  observedAt,
  latitude,
  longitude,
  confirmedLocation,
  description,
}: {
  photo: File | null;
  observedAt: string;
  latitude: string;
  longitude: string;
  confirmedLocation: boolean;
  description: string;
}): Partial<Record<FormField, string>> {
  const errors: Partial<Record<FormField, string>> = {};

  if (!photo) {
    errors.photo = "Choose one JPEG, PNG, or WebP photo.";
  } else if (photo.size > MAX_PHOTO_BYTES) {
    errors.photo = "Choose a photo no larger than 10 MiB.";
  } else if (!isSupportedPhoto(photo)) {
    errors.photo = "Choose a JPEG, PNG, or WebP photo.";
  }

  const observedDate = new Date(observedAt);
  if (!observedAt || Number.isNaN(observedDate.getTime())) {
    errors.observedAt = "Enter the date and time you observed this.";
  }

  const lat = Number(latitude);
  if (!latitude || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    errors.latitude = "Enter a latitude between −90 and 90.";
  }

  const lon = Number(longitude);
  if (!longitude || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    errors.longitude = "Enter a longitude between −180 and 180.";
  }

  if (!confirmedLocation) {
    errors.locationConfirmation =
      "Confirm that these manually entered coordinates are correct.";
  }

  if ([...description].length > MAX_DESCRIPTION_CODE_POINTS) {
    errors.description =
      "Description must be 1,000 Unicode code points or fewer.";
  }

  return errors;
}

function isSupportedPhoto(file: File): boolean {
  if (SUPPORTED_MEDIA_TYPES.has(file.type.toLowerCase())) return true;
  if (file.type) return false;

  return /\.(?:jpe?g|png|webp)$/iu.test(file.name);
}

function mapFieldErrors(
  errors: Record<string, string[]>,
): Partial<Record<FormField, string>> {
  const mapped: Partial<Record<FormField, string>> = {};

  for (const [field, messages] of Object.entries(errors)) {
    const normalized = field
      .toLowerCase()
      .replaceAll("_", "")
      .replaceAll("-", "");
    const target: FormField | undefined = normalized.includes("photo")
      ? "photo"
      : normalized.includes("observedat")
        ? "observedAt"
        : normalized.includes("latitude")
          ? "latitude"
          : normalized.includes("longitude")
            ? "longitude"
            : normalized.includes("location")
              ? "locationConfirmation"
              : normalized.includes("description")
                ? "description"
                : undefined;

    if (target && messages[0]) mapped[target] = messages[0];
  }

  return mapped;
}

function newUuidV4(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function toLocalDateTimeInput(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MiB`
    : `${Math.max(1, Math.round(bytes / 1024))} KiB`;
}

function displayStatus(status: string | undefined): string {
  if (!status) return "Unknown";

  return status
    .split(/[_-]/u)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const inputClassName =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-teal-800 focus:ring-2 focus:ring-teal-800/20";
