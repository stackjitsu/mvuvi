"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ParticipantForm({
  busy,
  onSubmit,
  onClose,
}: {
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}) {
  const { t } = useReporterLocale();
  return (
    <section
      aria-labelledby="participant-form-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
      id="participant-form"
    >
      <div className="flex items-center justify-between gap-3">
        <h3
          className="text-lg font-semibold text-ink"
          id="participant-form-heading"
        >
          {t("New fisher participant")}
        </h3>
        <Button onClick={onClose} size="compact" type="button" variant="ghost">
          {t("Close")}
        </Button>
      </div>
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
    </section>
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
    <label className="block text-sm font-semibold text-ink">
      {label}
      <input
        className="mt-1.5 block min-h-11 w-full rounded-[10px] border border-border bg-surface px-3 text-base font-normal"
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
