"use client";

import { AppTopBar } from "@/components/app-top-bar";
import { SkipLink } from "@/components/skip-link";
import { UserMenu } from "@/features/auth/user-menu";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";

// HQ header: the same top bar as the landing-site app, with "HQ" as context.
export function HqTopBar({ email }: { email: string }) {
  const { t } = useReporterLocale();
  return (
    <>
      <SkipLink />
      <AppTopBar
        actions={
          <>
            <LocaleSwitcher compact />
            <UserMenu email={email} role={t("Reviewer")} />
          </>
        }
        context={
          <p className="truncate text-[15px] font-medium text-ink">{t("HQ")}</p>
        }
        homeHref="/review/hotspots"
        homeLabel={t("HQ")}
      />
    </>
  );
}
