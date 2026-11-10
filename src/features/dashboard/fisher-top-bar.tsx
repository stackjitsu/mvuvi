"use client";

import { AppTopBar } from "@/components/app-top-bar";
import { SkipLink } from "@/components/skip-link";
import { UserMenu } from "@/features/auth/user-menu";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";

// Fisher view header: the same top bar as the other apps, with no navigation
// because a fisher has a single page.
export function FisherTopBar({ email }: { email: string }) {
  const { t } = useReporterLocale();
  return (
    <>
      <SkipLink />
      <AppTopBar
        actions={
          <>
            <LocaleSwitcher compact />
            <UserMenu email={email} role={t("Fisher")} />
          </>
        }
        homeHref="/fisher"
        homeLabel={t("Mvuvi home")}
      />
    </>
  );
}
