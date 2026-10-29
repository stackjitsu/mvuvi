"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";
import { MvuviIcon, MvuviMark } from "./mvuvi-mark";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";

const toggleClass =
  "flex min-h-11 min-w-11 items-center justify-center rounded text-ink-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function ReporterNavigation({
  email,
  userId,
}: {
  email?: string;
  userId: string;
}) {
  const { t } = useReporterLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);

  function closeMobile() {
    dialog.current?.close();
  }

  function openMobile() {
    dialog.current?.showModal();
    setMobileOpen(true);
  }

  function accountControls() {
    return (
      <div className="mt-auto space-y-4 border-t border-border pt-5">
        <p className="break-words text-sm leading-6 text-ink-muted">
          {email
            ? t("Private reports for {email}", { email })
            : t("Your private reports")}
        </p>
        <SignOutButton userId={userId} />
      </div>
    );
  }

  return (
    <>
      <header className="flex min-h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2 lg:hidden">
        <div className="flex items-center gap-2">
          <button
            aria-controls="reporter-mobile-navigation"
            aria-expanded={mobileOpen}
            aria-label={t("Open navigation")}
            className={toggleClass}
            onClick={openMobile}
            type="button"
          >
            <MvuviIcon name="menu" />
          </button>
          <Link
            className="flex items-center gap-2 text-lg font-semibold"
            href="/dashboard"
          >
            <MvuviMark size={24} />
            Mvuvi
          </Link>
        </div>
        <LocaleSwitcher compact />
      </header>

      <dialog
        aria-label={t("Reporter navigation")}
        className="reporter-drawer"
        id="reporter-mobile-navigation"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            closeMobile();
        }}
        onClose={() => setMobileOpen(false)}
        ref={dialog}
      >
        <div className="flex h-full flex-col p-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <span className="flex items-center gap-2 text-lg font-semibold">
              <MvuviMark size={28} /> Mvuvi
            </span>
            <button
              aria-label={t("Close navigation")}
              className={toggleClass}
              onClick={closeMobile}
              type="button"
            >
              <MvuviIcon name="close" />
            </button>
          </div>
          <ReporterLinks onNavigate={closeMobile} />
          {accountControls()}
        </div>
      </dialog>

      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-border bg-surface transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block ${desktopOpen ? "w-60" : "w-16"}`}
      >
        <div className="flex h-full flex-col p-3">
          <div className="flex items-center justify-between gap-2">
            {desktopOpen ? (
              <Link
                className="flex items-center gap-2 pl-2 text-lg font-semibold"
                href="/dashboard"
              >
                <MvuviMark size={28} /> Mvuvi
              </Link>
            ) : null}
            <button
              aria-controls="reporter-desktop-navigation"
              aria-expanded={desktopOpen}
              aria-label={t(
                desktopOpen ? "Close navigation" : "Open navigation",
              )}
              className={toggleClass}
              onClick={() => setDesktopOpen((current) => !current)}
              type="button"
            >
              <MvuviIcon name={desktopOpen ? "close" : "menu"} />
            </button>
          </div>
          <div
            className="flex min-h-0 flex-1 flex-col overflow-y-auto px-1"
            hidden={!desktopOpen}
            id="reporter-desktop-navigation"
            inert={!desktopOpen}
          >
            <ReporterLinks />
            {accountControls()}
          </div>
        </div>
      </aside>
    </>
  );
}

function ReporterLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t, locale } = useReporterLocale();
  const pathname = usePathname();
  const links = [
    { href: "/dashboard", label: t("Reports"), icon: "reports" as const },
    { href: "/reports/new", label: t("New report"), icon: "plus" as const },
    {
      href: "/observations",
      label: t("Field observations"),
      icon: "observation" as const,
    },
    { href: "/catches", label: t("Catch log"), icon: "catch" as const },
    {
      href: "/rewards",
      label: locale === "sw" ? "Majaribio ya zawadi" : "Rewards demo",
      icon: "shield" as const,
    },
    {
      href: "/offline",
      label: t("Offline workspace"),
      icon: "offline" as const,
    },
  ];

  return (
    <nav
      aria-label={t("Reporter navigation")}
      className="my-6 grid gap-1 text-sm"
    >
      {links.map((link) => (
        <Link
          aria-current={pathname === link.href ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${pathname === link.href ? "bg-surface-muted font-semibold text-ink" : "text-ink-muted hover:bg-surface-muted hover:text-ink"}`}
          href={link.href}
          key={link.href}
          onClick={onNavigate}
        >
          <MvuviIcon name={link.icon} size={18} className="shrink-0" />
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
