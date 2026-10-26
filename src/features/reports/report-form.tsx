"use client";

import Link from "next/link";
import {
  useEffect,
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  ReportApiError,
  reportIdOf,
  submitReport,
  type ReportRecord,
} from "./report-api";
import { formatReportStatus } from "./report-presentation";
import { MapLocationPicker, type MapCoordinates } from "./map-location-picker";
import { submitSavedReportDraft } from "./report-draft-submission";
import { mapReportFieldErrors } from "./report-field-errors";
import {
  canSaveLocalDraft,
  isDraftLoadedForRoute,
  nextDraftIdempotencyKey,
  reportDraftRouteKey,
} from "./report-draft-route";
import {
  MAX_DESCRIPTION_CODE_POINTS,
  isSupportedPhoto,
  validateReportDraftFields,
  type ReportFormField,
} from "./report-draft-validation";
import {
  newUuidV4,
  reportDraftStore,
  type ReportDraft,
  type ReportDraftFields,
  type ReportLocationSource,
} from "./report-draft-storage";
import {
  locationCaptureErrorMessage,
  requestBrowserLocation,
} from "./report-location";
import { useReporterAccountScope } from "./use-reporter-account-scope";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { translateKnownOrFallback } from "@/features/locale/messages";

type InitialValues = {
  observedAt?: string;
  latitude?: number;
  longitude?: number;
  locationSource?: ReportLocationSource;
  locationAccuracyMeters?: number | null;
  description?: string | null;
};

export function ReportForm({
  correctionOf,
  initialValues,
  userId,
  draftId,
  backHref,
}: {
  correctionOf?: string;
  initialValues?: InitialValues;
  userId?: string;
  draftId?: string;
  backHref?: string;
}) {
  const { t, locale } = useReporterLocale();
  const isDraft = Boolean(userId && !correctionOf);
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
  const [locationSource, setLocationSource] = useState<ReportLocationSource>(
    initialValues?.locationSource ?? "manual_entry",
  );
  const [locationAccuracyMeters, setLocationAccuracyMeters] = useState<
    number | null
  >(initialValues?.locationAccuracyMeters ?? null);
  const [confirmedLocation, setConfirmedLocation] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ReportFormField, string>>
  >({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [draftStorageError, setDraftStorageError] = useState<string | null>(
    null,
  );
  const [draftReady, setDraftReady] = useState(!isDraft);
  const [draftSaved, setDraftSaved] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const online = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineStatus,
    getServerOnlineStatus,
  );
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
  const locationRequestVersion = useRef(0);
  const photoInput = useRef<HTMLInputElement>(null);
  const draftRef = useRef<ReportDraft | null>(null);
  const [loadedDraftRoute, setLoadedDraftRoute] = useState<{
    key: string;
    draftId: string;
  } | null>(null);
  const draftFieldsRef = useRef<ReportDraftFields>({
    observedAt,
    latitude,
    longitude,
    locationSource,
    locationAccuracyMeters,
    confirmedLocation: false,
    description,
    photo: null,
    photoName: null,
    photoType: null,
    photoLastModified: null,
  });
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const clearDraftContents = useCallback(() => {
    locationRequestVersion.current += 1;
    draftRef.current = null;
    draftFieldsRef.current = emptyDraftFields();
    idempotencyKey.current = null;
    saveQueue.current = Promise.resolve();
    setPhoto(null);
    setPreview(null);
    if (photoInput.current) photoInput.current.value = "";
    setObservedAt("");
    setLatitude("");
    setLongitude("");
    setLocationSource("manual_entry");
    setLocationAccuracyMeters(null);
    setLocationError(null);
    setConfirmedLocation(false);
    setDescription("");
    setFieldErrors({});
    setRequestError(null);
    setNeedsSignIn(false);
    setDraftStorageError(null);
    setDraftReady(false);
    setDraftSaved(false);
    setDraftSaving(false);
    setSubmittedSuccessfully(false);
    setSuccessReportId(null);
    setSuccessStatuses({});
    setLoadedDraftRoute(null);
  }, []);
  const { status: accountStatus, isCurrentAccount } = useReporterAccountScope(
    isDraft ? (userId ?? null) : null,
    {
      onAccountMismatch: clearDraftContents,
    },
  );
  const draftRouteReady =
    !isDraft ||
    isDraftLoadedForRoute(
      draftId,
      loadedDraftRoute?.key ?? null,
      loadedDraftRoute?.draftId ?? null,
      loadedDraftRoute?.draftId ?? null,
    );

  useEffect(() => {
    if (isDraft && userId && accountStatus === "ready") {
      if (!isCurrentAccount()) return;
      const reporterId = userId;
      let active = true;
      draftRef.current = null;
      idempotencyKey.current = null;
      draftFieldsRef.current = emptyDraftFields();

      async function openDraft() {
        try {
          if (!isCurrentAccount()) return;
          let record: ReportDraft;
          if (draftId) {
            const stored = await reportDraftStore.load(reporterId, draftId);
            if (!active || !isCurrentAccount()) return;
            if (!stored) {
              throw new Error(
                "This local draft is unavailable for the signed-in account.",
              );
            }
            record = stored;
          } else {
            const fields = {
              ...draftFieldsRef.current,
              observedAt: toLocalDateTimeInput(new Date().toISOString()),
            };
            draftFieldsRef.current = fields;
            setObservedAt(fields.observedAt);
            record = await reportDraftStore.create(reporterId, fields);
            if (!active || !isCurrentAccount()) return;
          }

          if (!active || !isCurrentAccount()) return;
          draftRef.current = record;
          setLoadedDraftRoute({
            key: reportDraftRouteKey(draftId),
            draftId: record.draftId,
          });
          setDraftStorageError(null);
          setDraftSaving(false);
          setRequestError(null);
          setFieldErrors({});
          setSubmittedSuccessfully(false);
          setSuccessReportId(null);
          setSuccessStatuses({});
          idempotencyKey.current = record.idempotencyKey;
          const restoredPhoto = record.photo
            ? new File([record.photo], record.photoName ?? "report-photo", {
                type: record.photoType ?? record.photo.type,
                lastModified: record.photoLastModified ?? Date.now(),
              })
            : null;
          const fields: ReportDraftFields = {
            observedAt: record.observedAt,
            latitude: record.latitude,
            longitude: record.longitude,
            locationSource: record.locationSource,
            locationAccuracyMeters: record.locationAccuracyMeters,
            confirmedLocation: record.confirmedLocation,
            description: record.description,
            photo: record.photo,
            photoName: record.photoName,
            photoType: record.photoType,
            photoLastModified: record.photoLastModified,
          };
          draftFieldsRef.current = fields;
          setPhoto(restoredPhoto);
          setObservedAt(record.observedAt);
          setLatitude(record.latitude);
          setLongitude(record.longitude);
          setConfirmedLocation(record.confirmedLocation);
          setDescription(record.description);
          setDraftSaved(true);
        } catch (error) {
          if (active) {
            setDraftStorageError(
              error instanceof Error
                ? error.message
                : "Could not open local draft storage.",
            );
          }
        } finally {
          if (active) setDraftReady(true);
        }
      }

      void openDraft();
      return () => {
        active = false;
      };
    }

    if (isDraft) return;

    if (!initialValues?.observedAt) {
      const timer = window.setTimeout(() => {
        setObservedAt(toLocalDateTimeInput(new Date().toISOString()));
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [
    accountStatus,
    isCurrentAccount,
    draftId,
    initialValues?.observedAt,
    isDraft,
    userId,
  ]);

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

  function setFields(fields: ReportDraftFields) {
    const previousPhoto = draftFieldsRef.current.photo;
    draftFieldsRef.current = fields;
    if (fields.photo !== previousPhoto || !fields.photo) {
      setPhoto(
        fields.photo
          ? fields.photo instanceof File
            ? fields.photo
            : new File([fields.photo], fields.photoName ?? "report-photo", {
                type: fields.photoType ?? fields.photo.type,
                lastModified: fields.photoLastModified ?? 0,
              })
          : null,
      );
    }
    setObservedAt(fields.observedAt);
    setLatitude(fields.latitude);
    setLongitude(fields.longitude);
    setLocationSource(fields.locationSource);
    setLocationAccuracyMeters(fields.locationAccuracyMeters);
    setConfirmedLocation(fields.confirmedLocation);
    setDescription(fields.description);
  }

  function scheduleDraftSave(
    fields: ReportDraftFields,
    requestKey: string,
  ): Promise<void> {
    if (!userId || !isDraft || !isCurrentAccount()) {
      return Promise.resolve();
    }

    setDraftSaved(false);
    setDraftSaving(true);
    setDraftStorageError(null);
    const task = saveQueue.current
      .catch(() => undefined)
      .then(async () => {
        if (!isCurrentAccount()) return;
        let record = draftRef.current;
        if (!record) {
          record = await reportDraftStore.create(userId, fields);
          if (!isCurrentAccount()) return;
          record = { ...record, idempotencyKey: requestKey };
          await reportDraftStore.save(record);
          if (!isCurrentAccount()) return;
          draftRef.current = record;
        } else {
          record = { ...record, ...fields, idempotencyKey: requestKey };
          await reportDraftStore.save(record);
          if (!isCurrentAccount()) return;
          draftRef.current = record;
        }
        setDraftSaving(false);
        setDraftSaved(true);
      });
    saveQueue.current = task;
    task.catch((error: unknown) => {
      if (!isCurrentAccount()) return;
      setDraftSaving(false);
      setDraftSaved(false);
      setDraftStorageError(
        error instanceof Error
          ? error.message
          : "The draft could not be saved on this device.",
      );
    });
    return task;
  }

  async function saveCurrentDraft() {
    if (
      !canSaveLocalDraft({
        busy,
        draftReady,
        draftRouteReady,
        submittedSuccessfully,
      }) ||
      !isCurrentAccount() ||
      !isDraftLoadedForRoute(
        draftId,
        loadedDraftRoute?.key ?? null,
        loadedDraftRoute?.draftId ?? null,
        draftRef.current?.draftId ?? null,
      )
    ) {
      return;
    }

    const requestKey = nextDraftIdempotencyKey(
      idempotencyKey.current,
      draftRef.current?.idempotencyKey ?? null,
      newUuidV4,
    );
    idempotencyKey.current = requestKey;
    try {
      await scheduleDraftSave(draftFieldsRef.current, requestKey);
    } catch {
      // The storage error is presented by scheduleDraftSave.
    }
  }

  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    setFieldErrors({});
    setRequestError(null);
    setNeedsSignIn(false);
    setSubmittedSuccessfully(false);
    setSuccessReportId(null);
    setSuccessStatuses({});

    const form = event.currentTarget;
    const formData = new FormData(form);
    const photoControl = form.elements.namedItem("photo");
    const selectedPhoto =
      photoControl instanceof HTMLInputElement
        ? photoControl.files?.[0]
        : undefined;
    const changedControl = event.target;
    const coordinatesChanged =
      changedControl instanceof HTMLInputElement &&
      ["latitude", "longitude"].includes(changedControl.name);
    const previous = draftFieldsRef.current;
    const nextPhoto = selectedPhoto ?? previous.photo;
    const fields: ReportDraftFields = {
      observedAt: String(formData.get("observedAt") ?? ""),
      latitude: String(formData.get("latitude") ?? ""),
      longitude: String(formData.get("longitude") ?? ""),
      locationSource: coordinatesChanged
        ? "manual_entry"
        : previous.locationSource,
      locationAccuracyMeters: coordinatesChanged
        ? null
        : previous.locationAccuracyMeters,
      confirmedLocation: coordinatesChanged
        ? false
        : form.elements.namedItem("confirmedLocation") instanceof
            HTMLInputElement &&
          (form.elements.namedItem("confirmedLocation") as HTMLInputElement)
            .checked,
      description: String(formData.get("description") ?? ""),
      photo: nextPhoto,
      photoName: selectedPhoto
        ? selectedPhoto.name
        : nextPhoto
          ? previous.photoName
          : null,
      photoType: selectedPhoto
        ? selectedPhoto.type
        : nextPhoto
          ? previous.photoType
          : null,
      photoLastModified: selectedPhoto
        ? selectedPhoto.lastModified
        : nextPhoto
          ? previous.photoLastModified
          : null,
    };
    setFields(fields);
    idempotencyKey.current = isDraft ? newUuidV4() : null;
    if (isDraft && idempotencyKey.current) {
      void scheduleDraftSave(fields, idempotencyKey.current);
    }
  }

  function handleMapSelect(coordinates: MapCoordinates) {
    if (
      busy ||
      submittedSuccessfully ||
      !draftReady ||
      !draftRouteReady ||
      (isDraft && !isCurrentAccount())
    )
      return;
    locationRequestVersion.current += 1;
    setLocationBusy(false);
    setLocationError(null);
    const fields: ReportDraftFields = {
      ...draftFieldsRef.current,
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
      locationSource: "manual_entry",
      locationAccuracyMeters: null,
      confirmedLocation: false,
    };
    setFields(fields);
    setFieldErrors({});
    setRequestError(null);
    setNeedsSignIn(false);
    setSubmittedSuccessfully(false);
    setSuccessReportId(null);
    setSuccessStatuses({});
    const requestKey = newUuidV4();
    idempotencyKey.current = requestKey;
    if (isDraft) void scheduleDraftSave(fields, requestKey);
  }

  async function handleUseCurrentLocation() {
    const requestVersion = ++locationRequestVersion.current;
    setLocationBusy(true);
    setLocationError(null);
    try {
      const captured = await requestBrowserLocation(navigator.geolocation);
      if (requestVersion !== locationRequestVersion.current) return;
      const fields: ReportDraftFields = {
        ...draftFieldsRef.current,
        latitude: String(captured.latitude),
        longitude: String(captured.longitude),
        locationSource: "browser_geolocation",
        locationAccuracyMeters: captured.accuracyMeters,
        confirmedLocation: false,
      };
      setFields(fields);
      if (isDraft && userId && isCurrentAccount()) {
        const requestKey = newUuidV4();
        idempotencyKey.current = requestKey;
        await scheduleDraftSave(fields, requestKey);
      }
    } catch (error) {
      if (requestVersion !== locationRequestVersion.current) return;
      setLocationError(
        error instanceof Error
          ? error.message
          : locationCaptureErrorMessage("position_unavailable"),
      );
    } finally {
      if (requestVersion === locationRequestVersion.current) {
        setLocationBusy(false);
      }
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDraft && !isCurrentAccount()) return;
    setFieldErrors({});
    setRequestError(null);
    setNeedsSignIn(false);
    setSubmittedSuccessfully(false);
    setSuccessReportId(null);
    setSuccessStatuses({});

    if (
      isDraft &&
      (!draftRouteReady ||
        !isDraftLoadedForRoute(
          draftId,
          loadedDraftRoute?.key ?? null,
          loadedDraftRoute?.draftId ?? null,
          draftRef.current?.draftId ?? null,
        ))
    ) {
      setRequestError("Wait for the selected local draft to finish opening.");
      return;
    }

    const errors = validateReportDraftFields({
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
        source: locationSource,
        accuracyMeters: locationAccuracyMeters,
      },
      ...(normalizedDescription === undefined
        ? {}
        : { description: normalizedDescription }),
    };

    setBusy(true);
    try {
      let result: ReportRecord;
      if (isDraft && userId) {
        await saveQueue.current;
        if (!isCurrentAccount()) return;
        const draft = draftRef.current;
        if (!draft) {
          throw new Error("The local draft is not ready to submit.");
        }
        result = await submitSavedReportDraft(
          draft,
          reportDraftStore,
          undefined,
          isCurrentAccount,
        );
        draftRef.current = null;
        idempotencyKey.current = null;
      } else {
        const requestKey = idempotencyKey.current ?? newUuidV4();
        idempotencyKey.current = requestKey;
        result = await submitReport({
          report: payload,
          photo,
          correctionOf,
          idempotencyKey: requestKey,
        });
      }

      if (!isDraft) {
        setPhoto(null);
        if (photoInput.current) photoInput.current.value = "";
        setObservedAt(toLocalDateTimeInput(new Date().toISOString()));
        setLatitude("");
        setLongitude("");
        setLocationSource("manual_entry");
        setLocationAccuracyMeters(null);
        setLocationError(null);
        setConfirmedLocation(false);
        setDescription("");
        setFieldErrors({});
        idempotencyKey.current = null;
      }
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
          const mappedErrors = mapReportFieldErrors(error.fieldErrors);
          setFieldErrors(mappedErrors);
          setRequestError(
            error.status === 409
              ? "This submission key was already used for different report details. Change the form and submit again."
              : Object.keys(mappedErrors).length > 0
                ? "Check the fields marked below. Your form data has been kept."
                : "Please check this field and try again.",
          );
        }
      } else {
        setRequestError(
          "We could not submit the report. Check your connection and try again; your form data has been kept.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const codePointCount = [...description].length;

  if (isDraft && accountStatus !== "ready") {
    return (
      <section
        className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600"
        role="status"
      >
        {accountStatus === "checking" ? (
          <p>{t("Checking whether this account is still active…")}</p>
        ) : (
          <>
            <p>
              {t(
                "This account changed in another tab. Reload this page or sign in again to continue.",
              )}
            </p>
            <a
              className="mt-3 inline-block font-semibold underline"
              href="/sign-in"
            >
              {t("Sign in again")}
            </a>
          </>
        )}
      </section>
    );
  }

  if (isDraft && (!draftReady || !draftRouteReady)) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">
        {draftStorageError ? (
          <p role="alert">
            {translateKnownOrFallback(
              locale,
              draftStorageError,
              "Could not save or open this local draft on this device.",
            )}
          </p>
        ) : (
          <p role="status">{t("Opening your local draft…")}</p>
        )}
        {draftStorageError && backHref ? (
          <a
            className="mt-3 inline-block font-semibold text-teal-900 underline"
            href={backHref}
          >
            {t("Back to saved drafts")}
          </a>
        ) : null}
      </section>
    );
  }

  return (
    <section className="w-full max-w-3xl">
      <div className="mb-5">
        <p className="text-sm font-medium text-ink-muted">
          {correctionOf ? t("Correct a report") : t("Community report")}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {correctionOf
            ? t("Submit a correction")
            : t("Report a waste observation")}
        </h1>
        <p className="mt-3 max-w-xl leading-7 text-ink-muted">
          {t(
            "Add one photo, confirm the location coordinates, and tell us when you observed it.",
          )}
        </p>
        {correctionOf ? (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
            {t(
              "This creates a new report linked to the original. The original report and its photo remain unchanged. A new photo is required.",
            )}
          </p>
        ) : null}
        {isDraft && !submittedSuccessfully ? (
          <div className="mt-5 border-l-2 border-brand bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">
            <p className="font-semibold">
              {t("Local draft · not sent to Mvuvi")}
            </p>
            <p>
              {draftSaving
                ? t("Saving this draft on this device…")
                : draftSaved
                  ? t(
                      "Saved on this device. You can close the app and reopen it later.",
                    )
                  : t("This draft has not been submitted.")}
            </p>
            {!online ? (
              <p className="mt-1 font-semibold">
                {t(
                  "You are offline. Reconnect, then choose Submit this draft.",
                )}
              </p>
            ) : null}
          </div>
        ) : null}
        {isDraft && backHref ? (
          backHref === "/offline" ? (
            <a
              className="mt-3 inline-block font-semibold text-teal-900 underline"
              href={backHref}
            >
              {t("Back to saved drafts")}
            </a>
          ) : (
            <Link
              className="mt-3 inline-block font-semibold text-teal-900 underline"
              href={backHref}
            >
              {t("Back to saved drafts")}
            </Link>
          )
        ) : null}
      </div>

      {draftStorageError ? (
        <div
          className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950"
          role="alert"
        >
          {translateKnownOrFallback(
            locale,
            draftStorageError,
            "Could not save or open this local draft on this device.",
          )}{" "}
          {t(
            "The draft remains in this open form; try saving again after freeing device storage.",
          )}
        </div>
      ) : null}

      {requestError ? (
        <div
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900"
          role="alert"
        >
          {translateKnownOrFallback(
            locale,
            requestError,
            "We could not submit the report. Check your connection and try again; your form data has been kept.",
          )}{" "}
          {needsSignIn ? (
            <Link className="font-semibold underline" href="/sign-in">
              {t("Sign in")}
            </Link>
          ) : null}
        </div>
      ) : null}

      <form
        className="space-y-8 border border-border bg-surface p-5 sm:p-8"
        hidden={isDraft && submittedSuccessfully}
        noValidate
        onChange={handleChange}
        onSubmit={submit}
      >
        <div>
          <label
            className="block space-y-2 text-sm font-semibold text-slate-900"
            htmlFor="report-photo"
          >
            {t("Photo")}
            <input
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              aria-describedby={
                fieldErrors.photo ? "photo-error" : "photo-help"
              }
              aria-invalid={Boolean(fieldErrors.photo)}
              className="block min-h-12 w-full rounded border border-border bg-surface px-3 py-3 text-base font-normal text-ink file:mr-3 file:rounded file:border-0 file:bg-surface-muted file:px-3 file:py-2 file:font-semibold file:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              id="report-photo"
              name="photo"
              ref={photoInput}
              required
              type="file"
            />
          </label>
          <p
            className="mt-2 text-sm font-normal leading-5 text-slate-600"
            id="photo-help"
          >
            {t(
              "One JPEG, PNG, or WebP image. Maximum size 10 MiB. Your selected photo is sent privately with your report.",
            )}
          </p>
          <FieldError error={fieldErrors.photo} id="photo-error" />
          {photo ? (
            <div className="mt-3 border border-border bg-surface-muted p-3">
              {previewUrl ? (
                // The preview is a local object URL, never a public upload.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt={t("Preview of the photo selected for this report")}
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
                {t("Replace photo")}
              </button>
            </div>
          ) : null}
        </div>

        <div>
          <label
            className="block space-y-2 text-sm font-semibold text-slate-900"
            htmlFor="observed-at"
          >
            {t("Date and time observed")}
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

        <MapLocationPicker
          latitude={latitude}
          longitude={longitude}
          onSelect={handleMapSelect}
          disabled={
            busy ||
            !draftReady ||
            !draftRouteReady ||
            (isDraft && accountStatus !== "ready")
          }
          description={t(
            "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private report.",
          )}
          title={t("Observation location")}
        >
          <button
            className="min-h-12 rounded border border-border px-4 py-3 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
            disabled={locationBusy || busy}
            onClick={() => void handleUseCurrentLocation()}
            type="button"
          >
            {locationBusy
              ? t("Getting location…")
              : t("Use my current location")}
          </button>
          {locationError ? (
            <p className="text-sm font-medium text-amber-900" role="alert">
              {translateKnownOrFallback(
                locale,
                locationError,
                "The location is temporarily unavailable. Enter coordinates manually.",
              )}
            </p>
          ) : null}
          {locationSource === "browser_geolocation" &&
          locationAccuracyMeters !== null ? (
            <p className="text-sm leading-5 text-slate-600" role="status">
              {t("Approximate GPS accuracy")}: ±
              {formatAccuracy(locationAccuracyMeters, locale)} m.{" "}
              {t(
                "Check the coordinates against the place you observed before confirming.",
              )}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                className="block space-y-2 text-sm font-medium text-slate-800"
                htmlFor="latitude"
              >
                {t("Latitude")}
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
                    locationRequestVersion.current += 1;
                    setLocationBusy(false);
                    setLatitude(event.currentTarget.value);
                    setLocationSource("manual_entry");
                    setLocationAccuracyMeters(null);
                    setLocationError(null);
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
                {t("WGS84, from −90 to 90")}
              </p>
              <FieldError error={fieldErrors.latitude} id="latitude-error" />
            </div>
            <div>
              <label
                className="block space-y-2 text-sm font-medium text-slate-800"
                htmlFor="longitude"
              >
                {t("Longitude")}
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
                    locationRequestVersion.current += 1;
                    setLocationBusy(false);
                    setLongitude(event.currentTarget.value);
                    setLocationSource("manual_entry");
                    setLocationAccuracyMeters(null);
                    setLocationError(null);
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
                {t("WGS84, from −180 to 180")}
              </p>
              <FieldError error={fieldErrors.longitude} id="longitude-error" />
            </div>
          </div>
          <div>
            <label className="flex items-start gap-3 rounded-md bg-[var(--color-surface-muted)] p-4 text-sm leading-6 text-[var(--color-ink)]">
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
                {t(
                  "I confirm that the displayed WGS84 coordinates are correct for this observation.",
                )}
              </span>
            </label>
            <FieldError
              error={fieldErrors.locationConfirmation}
              id="location-confirmation-error"
            />
          </div>
        </MapLocationPicker>

        <div>
          <label
            className="block space-y-2 text-sm font-semibold text-slate-900"
            htmlFor="description"
          >
            {t("Description")}{" "}
            <span className="font-normal text-slate-500">
              {t("(optional)")}
            </span>
            <textarea
              aria-describedby={`description-count description-help${fieldErrors.description ? " description-error" : ""}`}
              aria-invalid={Boolean(fieldErrors.description)}
              className={`${inputClassName} min-h-28 resize-y`}
              id="description"
              name="description"
              onChange={(event) => setDescription(event.currentTarget.value)}
              placeholder={t("What did you notice about the waste?")}
              rows={4}
              value={description}
            />
          </label>
          <div className="mt-1 flex flex-wrap justify-between gap-x-4 text-xs text-slate-500">
            <span id="description-help">
              {t("Maximum 1,000 Unicode code points.")}
            </span>
            <span id="description-count" aria-live="polite">
              {codePointCount} / {MAX_DESCRIPTION_CODE_POINTS}
            </span>
          </div>
          <FieldError error={fieldErrors.description} id="description-error" />
        </div>

        {isDraft ? (
          <button
            className="min-h-12 w-full rounded border border-border px-5 py-3 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
            disabled={
              !canSaveLocalDraft({
                busy,
                draftReady,
                draftRouteReady,
                submittedSuccessfully,
              })
            }
            onClick={saveCurrentDraft}
            type="button"
          >
            {draftSaving ? t("Saving draft…") : t("Save draft on this device")}
          </button>
        ) : null}
        <button
          className="min-h-12 w-full rounded bg-brand px-5 py-4 text-base font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-60"
          disabled={
            busy ||
            (isDraft &&
              (!online ||
                !draftReady ||
                !draftRouteReady ||
                submittedSuccessfully))
          }
          type="submit"
        >
          {busy
            ? t("Submitting…")
            : isDraft
              ? submittedSuccessfully
                ? t("Draft submitted")
                : t("Submit this draft")
              : correctionOf
                ? t("Submit correction")
                : t("Submit report")}
        </button>
        <p className="text-center text-xs leading-5 text-slate-500">
          {t(
            "Your report and photo are private to your account. Submission is always explicit; this form does not submit in the background.",
          )}
        </p>
      </form>

      {submittedSuccessfully ? (
        <div
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-950"
          role="status"
        >
          <p className="font-semibold">{t("Your report was submitted.")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold">
              {t("Submission")}:{" "}
              {formatReportStatus(successStatuses.submission, locale)}
            </span>
            <span className="rounded-full bg-sky-100 px-3 py-1 font-semibold">
              {t("Classification")}:{" "}
              {formatReportStatus(successStatuses.classification, locale)}
            </span>
          </div>
          <p className="mt-2">{t("These are separate report states.")}</p>
          <Link
            className="font-semibold underline"
            href={
              successReportId
                ? `/reports/${encodeURIComponent(successReportId)}`
                : "/dashboard"
            }
          >
            {successReportId ? t("View this report") : t("View report history")}
          </Link>
        </div>
      ) : null}
    </section>
  );
}

function FieldError({ error, id }: { error: string | undefined; id: string }) {
  const { locale } = useReporterLocale();
  return error ? (
    <p className="mt-1 text-sm font-medium text-red-800" id={id} role="alert">
      {translateKnownOrFallback(
        locale,
        error,
        "Please check this field and try again.",
      )}
    </p>
  ) : null;
}

function toLocalDateTimeInput(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatAccuracy(meters: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(
    meters,
  );
}

function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MiB`
    : `${Math.max(1, Math.round(bytes / 1024))} KiB`;
}

function emptyDraftFields(): ReportDraftFields {
  return {
    observedAt: "",
    latitude: "",
    longitude: "",
    locationSource: "manual_entry",
    locationAccuracyMeters: null,
    confirmedLocation: false,
    description: "",
    photo: null,
    photoName: null,
    photoType: null,
    photoLastModified: null,
  };
}

const inputClassName =
  "min-h-12 w-full rounded border border-border bg-surface px-4 py-3 text-base text-ink tabular-nums placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineStatus(): boolean {
  return navigator.onLine;
}

function getServerOnlineStatus(): boolean {
  return true;
}
