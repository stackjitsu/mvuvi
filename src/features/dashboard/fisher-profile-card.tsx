"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useReporterLocale } from "@/features/locale/locale-provider";
import type { MessageKey } from "@/features/locale/messages";

type Profile = {
  bmuName: string | null;
  bmuMemberReference: string | null;
  kefsFisherReference: string | null;
  fishingLicenceReference: string | null;
  fishingLicenceValidUntil: string | null;
  vesselRegistrationReference: string | null;
  vesselType: string | null;
  vesselLengthM: string | number | null;
  vesselOwnershipReference: string | null;
  defaultGearType: string | null;
  defaultGearCount: number | null;
  source: string;
} | null;

const emptyProfile = {
  bmuName: "",
  bmuMemberReference: "",
  kefsFisherReference: "",
  fishingLicenceReference: "",
  fishingLicenceValidUntil: "",
  vesselRegistrationReference: "",
  vesselType: "",
  vesselLengthM: "",
  vesselOwnershipReference: "",
  defaultGearType: "",
  defaultGearCount: "",
};

export function FisherProfileCard() {
  const { t } = useReporterLocale();
  const [name, setName] = useState("");
  const [values, setValues] = useState(emptyProfile);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/v1/fisher/profile", { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Profile unavailable");
        return (await response.json()) as { name: string; profile: Profile };
      })
      .then((result) => {
        if (!active) return;
        setName(result.name);
        if (result.profile) {
          setValues({
            bmuName: result.profile.bmuName ?? "",
            bmuMemberReference: result.profile.bmuMemberReference ?? "",
            kefsFisherReference: result.profile.kefsFisherReference ?? "",
            fishingLicenceReference:
              result.profile.fishingLicenceReference ?? "",
            fishingLicenceValidUntil:
              result.profile.fishingLicenceValidUntil?.slice(0, 10) ?? "",
            vesselRegistrationReference:
              result.profile.vesselRegistrationReference ?? "",
            vesselType: result.profile.vesselType ?? "",
            vesselLengthM: result.profile.vesselLengthM?.toString() ?? "",
            vesselOwnershipReference:
              result.profile.vesselOwnershipReference ?? "",
            defaultGearType: result.profile.defaultGearType ?? "",
            defaultGearCount: result.profile.defaultGearCount?.toString() ?? "",
          });
        }
        setState("ready");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, []);

  function change(key: keyof typeof emptyProfile, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setNoticeError(false);
    try {
      const response = await fetch("/api/v1/fisher/profile", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok)
        throw new Error(t("Fisher details could not be saved."));
      setNotice(
        t(
          "Fisher details saved. Their source remains self-reported until checked by an authorised officer.",
        ),
      );
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : t("Fisher details could not be saved."),
      );
      setNoticeError(true);
    } finally {
      setSaving(false);
    }
  }

  const fields: Array<[keyof typeof emptyProfile, MessageKey, string]> = [
    ["bmuName", "BMU name", ""],
    ["bmuMemberReference", "BMU member reference", ""],
    ["kefsFisherReference", "KeFS fisher reference", ""],
    ["fishingLicenceReference", "Fishing licence reference", ""],
    ["fishingLicenceValidUntil", "Licence valid until", "date"],
    ["vesselRegistrationReference", "Vessel registration", ""],
    ["vesselType", "Vessel type", ""],
    ["vesselLengthM", "Vessel length (m)", "number"],
    ["vesselOwnershipReference", "Vessel ownership reference", ""],
    ["defaultGearType", "Usual fishing gear", ""],
    ["defaultGearCount", "Usual gear count", "number"],
  ];

  return (
    <section
      aria-labelledby="fisher-profile-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-7"
    >
      <p className="text-sm font-semibold text-brand-strong">
        {t("Your BMU and KeFS details")}
      </p>
      <h2
        className="mt-2 text-2xl font-semibold tracking-tight text-ocean-deep"
        id="fisher-profile-heading"
      >
        {name || t("My fisher details")}
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink-muted">
        {t(
          "Your BMU, KeFS and licence details are private notes. They are not official registration or verification.",
        )}
      </p>
      <details className="group mt-4 rounded-xl border border-border bg-canvas">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-brand-strong focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
          {t("Edit my fisher details")}
          <span aria-hidden="true" className="text-xl leading-none">
            +
          </span>
        </summary>
        <div className="border-t border-border p-4 sm:p-5">
          {state === "loading" ? (
            <p className="mt-4 rounded-lg border border-border bg-surface p-3 text-sm text-ink-muted">
              {t("Loading fisher details…")}
            </p>
          ) : state === "error" ? (
            <p className="mt-4 rounded-lg border border-danger/40 bg-surface p-3 text-sm text-danger">
              {t("Fisher details could not be loaded.")}
            </p>
          ) : (
            <form
              className="mt-5 grid gap-4 sm:grid-cols-2"
              onSubmit={(event) => void save(event)}
            >
              {fields.map(([key, label, type]) => (
                <label className="block text-sm font-medium text-ink" key={key}>
                  {t(label)}
                  <input
                    className="mt-1 min-h-11 w-full rounded-lg border border-border bg-canvas px-3"
                    maxLength={120}
                    min={type === "number" ? 0 : undefined}
                    step={type === "number" ? "any" : undefined}
                    type={type || "text"}
                    value={values[key]}
                    onChange={(event) => change(key, event.target.value)}
                  />
                </label>
              ))}
              <p className="text-sm text-ink-muted sm:col-span-2">
                {t(
                  "Profile source: self-reported. No KeFS registry connection is active.",
                )}
              </p>
              <button
                className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-strong disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
                disabled={saving}
                type="submit"
              >
                {saving ? t("Saving…") : t("Save fisher details")}
              </button>
              {notice && (
                <p
                  aria-live="polite"
                  className={`rounded-lg p-3 text-sm sm:col-span-2 ${noticeError ? "border border-danger/40 bg-surface text-danger" : "bg-brand-soft"}`}
                >
                  {notice}
                </p>
              )}
            </form>
          )}
        </div>
      </details>
    </section>
  );
}
