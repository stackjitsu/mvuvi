"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";
import { ReporterRuntime } from "@/components/reporter-runtime";
import { MvuviMark } from "@/components/mvuvi-mark";
import { useReporterLocale } from "@/features/locale/locale-provider";

function WorkspaceLink({
  active,
  children,
  href,
}: {
  active: boolean;
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`min-h-10 rounded-lg px-3 py-2 font-medium transition-colors ${active ? "bg-brand-soft text-brand-strong" : "text-ink-muted hover:bg-canvas hover:text-ink"}`}
      href={href}
    >
      {children}
    </Link>
  );
}

export function FieldOperationsShell({
  children,
  email,
  userId,
  access,
}: {
  children: ReactNode;
  email: string;
  userId: string;
  access: { bmu: boolean; environment: boolean };
}) {
  const { t } = useReporterLocale();
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <ReporterRuntime userId={userId} />
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3 sm:px-8">
        <Link
          aria-label={t("Mvuvi workspace")}
          className="flex shrink-0 items-center gap-2 font-semibold text-ocean-deep"
          href="/dashboard"
        >
          <MvuviMark className="text-brand" size={26} />
          Mvuvi
          <span className="sr-only">{email}</span>
        </Link>
        <nav
          aria-label={t("Field operations")}
          className="flex flex-wrap items-center gap-2 text-sm"
        >
          {access.bmu && (
            <WorkspaceLink active={pathname === "/bmu"} href="/bmu">
              {t("BMU station")}
            </WorkspaceLink>
          )}
          {access.environment && (
            <WorkspaceLink
              active={pathname === "/environment"}
              href="/environment"
            >
              {t("Coastal waste")}
            </WorkspaceLink>
          )}
          <WorkspaceLink active={pathname === "/fisher"} href="/fisher">
            {t("My fishing records")}
          </WorkspaceLink>
        </nav>
        <div className="flex items-center gap-3">
          <LocaleSwitcher compact />
          <SignOutButton userId={userId} />
        </div>
      </header>
      {children}
    </div>
  );
}
