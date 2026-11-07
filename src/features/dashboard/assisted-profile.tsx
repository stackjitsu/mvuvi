"use client";

import { useEffect, useState } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Profile = {
  bmuName: string | null;
  bmuMemberReference: string | null;
  kefsFisherReference: string | null;
  fishingLicenceReference: string | null;
  vesselType: string | null;
  vesselRegistrationReference: string | null;
  source: string;
} | null;

export function AssistedProfile() {
  const { t } = useReporterLocale();
  const [data, setData] = useState<{ name: string; profile: Profile } | null>(
    null,
  );
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/fisher/profile", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unavailable");
        return response.json() as Promise<{ name: string; profile: Profile }>;
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);
  return (
    <details
      id="fisher-profile-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <summary className="min-h-11 cursor-pointer rounded-lg font-semibold tracking-tight text-ocean-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
        {t("My details")}
      </summary>
      <p className="mt-2 text-sm text-ink-muted">
        {t(
          "Stored references are informational and are not official verification. Ask Mvuvi for help with corrections.",
        )}
      </p>
      {error ? (
        <p className="mt-3 text-sm text-danger" role="alert">
          {t("Your fisher details could not be loaded.")}
        </p>
      ) : !data ? (
        <p className="mt-3 text-sm text-ink-muted" role="status">
          {t("Loading…")}
        </p>
      ) : (
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {(
            [
              [t("Name"), data.name],
              [t("BMU name"), data.profile?.bmuName],
              [t("BMU member reference"), data.profile?.bmuMemberReference],
              [t("KeFS fisher reference"), data.profile?.kefsFisherReference],
              [
                t("Fishing licence reference"),
                data.profile?.fishingLicenceReference,
              ],
              [t("Vessel type"), data.profile?.vesselType],
              [
                t("Vessel registration reference"),
                data.profile?.vesselRegistrationReference,
              ],
              [t("Source"), data.profile?.source],
            ] as [string, string | null | undefined][]
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-ink-muted">{label}</dt>
              <dd className="font-medium">{value || t("Unknown")}</dd>
            </div>
          ))}
        </dl>
      )}
    </details>
  );
}
