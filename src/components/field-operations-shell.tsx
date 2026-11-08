"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";
import { MvuviIcon, MvuviMark } from "@/components/mvuvi-mark";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { SecondaryNavigationLinks } from "@/components/secondary-navigation-links";
import { useReporterLocale } from "@/features/locale/locale-provider";

type Workspace = {
  href: "/bmu" | "/environment";
  icon: "catch" | "observation";
  label: "BMU station" | "Coastal waste";
};

function WorkspaceLinks({
  links,
  pathname,
  onNavigate,
}: {
  links: Workspace[];
  pathname: string | null;
  onNavigate?: () => void;
}) {
  const { t } = useReporterLocale();
  return (
    <nav aria-label={t("Assigned workspaces")} className="grid gap-1">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-lg border-l-[3px] px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${active ? "border-brand bg-brand-soft text-brand-strong" : "border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink"}`}
            href={link.href}
            key={link.href}
            onClick={onNavigate}
          >
            <MvuviIcon
              aria-hidden="true"
              className="shrink-0"
              name={link.icon}
              size={20}
            />
            {t(link.label)}
          </Link>
        );
      })}
    </nav>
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
  const dialog = useRef<HTMLDialogElement>(null);
  const links: Workspace[] = [
    ...(access.bmu
      ? [
          {
            href: "/bmu" as const,
            icon: "catch" as const,
            label: "BMU station" as const,
          },
        ]
      : []),
    ...(access.environment
      ? [
          {
            href: "/environment" as const,
            icon: "observation" as const,
            label: "Coastal waste" as const,
          },
        ]
      : []),
  ];

  const current = links.find((link) => link.href === pathname);
  const today = new Intl.DateTimeFormat("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Nairobi",
  }).format(new Date());

  function openMenu() {
    dialog.current?.showModal();
  }

  function closeMenu() {
    dialog.current?.close();
  }

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      <a className="skip-link" href="#main-content">
        {t("Skip to main content")}
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <Link
          aria-label={t("Mvuvi workspace")}
          className="flex min-h-16 items-center gap-3 border-b border-border px-5 text-lg font-semibold tracking-tight text-ocean-deep"
          href="/dashboard"
        >
          <MvuviMark className="text-brand" size={30} />
          Mvuvi
        </Link>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-sm font-medium text-ink-muted">
            {t("Assigned workspaces")}
          </p>
          <WorkspaceLinks links={links} pathname={pathname} />
          {access.bmu && access.environment && (
            <Link
              className="mt-3 flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
              href="/dashboard"
            >
              <MvuviIcon aria-hidden="true" name="reports" size={19} />
              {t("Choose workspace")}
            </Link>
          )}
          <SecondaryNavigationLinks />
        </div>
        <div className="space-y-4 border-t border-border p-4">
          <p className="break-all text-xs text-ink-muted">{email}</p>
          <div className="flex items-center justify-between gap-3">
            <LocaleSwitcher compact />
            <SignOutButton userId={userId} />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2 lg:hidden">
          <Link
            aria-label={t("Mvuvi workspace")}
            className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ocean-deep"
            href="/dashboard"
          >
            <MvuviMark className="text-brand" size={27} />
            Mvuvi
          </Link>
          <div className="flex items-center gap-2">
            <LocaleSwitcher compact />
            <button
              aria-controls="field-operations-menu"
              aria-label={t("Open navigation")}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-border text-ink-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus"
              onClick={openMenu}
              type="button"
            >
              <MvuviIcon name="menu" />
            </button>
          </div>
        </header>
        <header className="hidden min-h-16 items-center justify-between border-b border-border bg-surface px-8 lg:flex">
          <p className="flex items-center gap-2 text-sm font-semibold text-ocean-deep">
            {current && (
              <MvuviIcon
                aria-hidden="true"
                className="text-brand"
                name={current.icon}
                size={18}
              />
            )}
            {current ? t(current.label) : t("Coastal operations")}
          </p>
          <p className="text-sm tabular-nums text-ink-muted">
            <span className="sr-only">{email}, </span>
            {today} (EAT)
          </p>
        </header>
        <div
          className="motion-enter min-w-0 px-4 pb-24 pt-5 outline-none sm:px-8 sm:pt-8 lg:px-10 lg:pb-10"
          id="main-content"
          tabIndex={-1}
        >
          {children}
        </div>
      </div>

      <dialog
        aria-label={t("Field operations")}
        className="reporter-drawer"
        id="field-operations-menu"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            closeMenu();
        }}
        ref={dialog}
      >
        <div className="flex h-full flex-col overflow-y-auto p-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <span className="flex items-center gap-2 text-lg font-semibold text-ocean-deep">
              <MvuviMark className="text-brand" size={28} /> Mvuvi
            </span>
            <button
              aria-label={t("Close navigation")}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus"
              onClick={closeMenu}
              type="button"
            >
              <MvuviIcon name="close" />
            </button>
          </div>
          <p className="mb-3 mt-6 text-sm font-medium text-ink-muted">
            {t("Assigned workspaces")}
          </p>
          <WorkspaceLinks
            links={links}
            pathname={pathname}
            onNavigate={closeMenu}
          />
          {access.bmu && access.environment && (
            <Link
              className="mt-3 flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted"
              href="/dashboard"
              onClick={closeMenu}
            >
              <MvuviIcon aria-hidden="true" name="reports" size={19} />
              {t("Choose workspace")}
            </Link>
          )}
          <SecondaryNavigationLinks onNavigate={closeMenu} />
          <div className="mt-auto space-y-4 border-t border-border pt-5">
            <p className="break-all text-sm text-ink-muted">
              {t("Signed in as {email}", { email })}
            </p>
            <SignOutButton userId={userId} />
          </div>
        </div>
      </dialog>

      <nav
        aria-label={t("Assigned workspaces")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-2 pt-1 pb-[max(env(safe-area-inset-bottom),0.35rem)] lg:hidden"
      >
        <div
          className="mx-auto grid max-w-xl gap-1"
          style={{
            gridTemplateColumns: `repeat(${links.length + 1}, minmax(0, 1fr))`,
          }}
        >
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-xs font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-focus ${active ? "bg-brand-soft text-brand-strong" : "text-ink-muted hover:bg-surface-muted"}`}
                href={link.href}
                key={link.href}
              >
                <MvuviIcon aria-hidden="true" name={link.icon} size={19} />
                <span className="truncate">{t(link.label)}</span>
              </Link>
            );
          })}
          <button
            aria-controls="field-operations-menu"
            aria-label={t("Open navigation")}
            className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-xs font-semibold leading-tight text-ink-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus"
            onClick={openMenu}
            type="button"
          >
            <MvuviIcon aria-hidden="true" name="menu" size={19} />
            <span>{t("More")}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
