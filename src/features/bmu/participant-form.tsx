"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ParticipantForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const { t } = useReporterLocale();
  return (
    <details
      className="rounded-xl border border-border bg-surface px-4 sm:px-5"
      id="participant-form-details"
    >
      <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold text-ocean-deep">
        {t("Add fisher participant")}
      </summary>
      <p className="mt-2 text-sm text-ink-muted">
        {t(
          "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.",
        )}
      </p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={onSubmit}
      >
        <Field label={t("Fisher name")} name="displayName" required />
        <Field
          label={t("Mvuvi account email (optional link)")}
          name="accountEmail"
          type="email"
        />
        <Field
          label={t("Local participant reference")}
          name="externalReference"
        />
        <Field label={t("BMU member reference")} name="bmuMemberReference" />
        <Field label={t("KeFS fisher reference")} name="kefsFisherReference" />
        <Field
          label={t("Fishing licence reference")}
          name="fishingLicenceReference"
        />
        <Field
          label={t("Licence valid until")}
          name="fishingLicenceValidUntil"
          type="date"
        />
        <Field label={t("Default vessel type")} name="defaultVesselType" />
        <Field
          label={t("Default vessel length (m)")}
          name="defaultVesselLengthM"
          type="number"
          min="0"
          step="any"
        />
        <Field
          label={t("Vessel registration reference")}
          name="defaultVesselRegistrationRef"
        />
        <Field
          label={t("Vessel ownership reference")}
          name="defaultVesselOwnershipReference"
        />
        <Field label={t("Default gear type")} name="defaultGearType" />
        <Field
          label={t("Default gear count")}
          name="defaultGearCount"
          type="number"
          min="0"
          step="1"
        />
        <Button
          className="sm:col-span-2 lg:col-span-3 lg:justify-self-start"
          disabled={busy}
          size="compact"
          type="submit"
        >
          {busy ? t("Saving…") : t("Add participant")}
        </Button>
      </form>
    </details>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  defaultValue,
  min,
  step,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | number;
  min?: string;
  step?: string;
}) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input
        className="mt-1 min-h-11 w-full rounded-lg border border-border bg-surface px-3"
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        inputMode={type === "number" ? "decimal" : undefined}
        min={min}
        step={step}
      />
    </label>
  );
}
