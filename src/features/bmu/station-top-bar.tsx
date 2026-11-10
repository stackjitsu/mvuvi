"use client";

import { AppTopBar } from "@/components/app-top-bar";
import { UserMenu } from "@/features/auth/user-menu";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import type { Site } from "./landing-types";

// Landing-site app header: the station is the context, so staff always see
// which BMU they are recording for. Several assigned sites become a picker.
export function StationTopBar({
  email,
  role,
  sites,
  siteId,
  onSiteChange,
}: {
  email: string;
  role: string | null;
  sites: Site[];
  siteId: string;
  onSiteChange: (siteId: string) => void;
}) {
  const { t } = useReporterLocale();
  const site = sites.find((item) => item.id === siteId);

  const context =
    sites.length > 1 ? (
      <label className="flex min-w-0 items-center gap-2">
        <span className="sr-only">{t("Assigned BMU site")}</span>
        <select
          className="min-h-10 max-w-[11rem] truncate rounded-lg border border-border bg-surface px-2 text-[15px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:max-w-xs"
          onChange={(event) => onSiteChange(event.target.value)}
          value={siteId}
        >
          {sites.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
    ) : (
      <p className="truncate text-[15px] font-medium text-ink">
        {site?.name ?? t("BMU station")}
      </p>
    );

  return (
    <AppTopBar
      actions={
        <>
          <LocaleSwitcher compact />
          <UserMenu email={email} role={role} />
        </>
      }
      context={context}
      homeHref="/bmu"
      homeLabel={t("BMU station")}
    />
  );
}
