"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";
import { MvuviIcon, MvuviMark } from "./mvuvi-mark";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";
import { Button, buttonClassName } from "./ui/button";

const toggleClass = buttonClassName("quiet", "icon", "shrink-0 text-ink-muted");

export function ReporterNavigation({
  email,
  userId,
}: {
  email?: string;
  userId: string;
}) {
  const { t } = useReporterLocale();
  const pathname = usePathname();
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
        <Link
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ocean-deep"
          href="/dashboard"
        >
          <MvuviMark className="text-brand" size={26} />
          Mvuvi
        </Link>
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
        className={`sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-border bg-surface transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block ${desktopOpen ? "w-64" : "w-16"}`}
      >
        <div className={`flex h-full flex-col ${desktopOpen ? "p-3" : "p-2"}`}>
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

      <MobileBottomNavigation
        expanded={mobileOpen}
        onOpenMenu={openMobile}
        pathname={pathname}
      />
    </>
  );
}

function MobileBottomNavigation({
  expanded,
  onOpenMenu,
  pathname,
}: {
  expanded: boolean;
  onOpenMenu: () => void;
  pathname: string | null;
}) {
  const { t } = useReporterLocale();
  const items = [
    {
      href: "/dashboard",
      label: "Home" as const,
      visible: "Home" as const,
      icon: "reports" as const,
    },
    {
      href: "/reports/new",
      label: "New report" as const,
      visible: "Report" as const,
      icon: "plus" as const,
    },
    {
      href: "/observations",
      label: "Field observations" as const,
      visible: "Observe" as const,
      icon: "observation" as const,
    },
    {
      href: "/catches",
      label: "Catch log" as const,
      visible: "Catch" as const,
      icon: "catch" as const,
    },
  ];

  return (
    <nav
      aria-label={t("Primary navigation")}
      className="mobile-bottom-navigation fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-2 pt-1 shadow-[0_-8px_24px_rgba(10,60,75,0.08)] backdrop-blur lg:hidden"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href === "/reports/new" &&
              Boolean(pathname?.startsWith("/reports/")));
          return (
            <Link
              aria-current={active ? "page" : undefined}
              aria-label={t(item.label)}
              className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[11px] font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:transition-colors ${active ? "bg-brand-soft text-brand-strong" : "text-ink-muted hover:bg-surface-muted hover:text-ink"}`}
              href={item.href}
              key={item.href}
            >
              <MvuviIcon aria-hidden="true" name={item.icon} size={19} />
              <span>{t(item.visible)}</span>
            </Link>
          );
        })}
        <Button
          aria-controls="reporter-mobile-navigation"
          aria-expanded={expanded}
          aria-label={t("Open navigation")}
          className="h-full min-h-14 w-full flex-col gap-1 rounded-lg px-1 py-1 text-[11px] leading-tight"
          onClick={onOpenMenu}
          size="compact"
          variant="quiet"
        >
          <MvuviIcon aria-hidden="true" name="menu" size={19} />
          <span>{t("More")}</span>
        </Button>
      </div>
    </nav>
  );
}

function ReporterLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t, locale } = useReporterLocale();
  const pathname = usePathname();
  const links = [
    { href: "/dashboard", label: t("Home"), icon: "reports" as const },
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
  const demoLinks = [
    {
      href: "/species-demo",
      label: t("Fish species demo"),
      icon: "observation" as const,
    },
    {
      href: "/image-analysis-demo",
      label: t("Two-model demo"),
      icon: "reports" as const,
    },
    {
      href: "/concept-sandbox",
      label: t("Blue Economy sandbox"),
      icon: "catch" as const,
    },
  ];

  function renderLinks(items: typeof links | typeof demoLinks) {
    return items.map((link) => {
      const active =
        pathname === link.href ||
        (link.href === "/reports/new" &&
          Boolean(pathname?.startsWith("/reports/")));
      return (
        <Link
          aria-current={active ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-r-lg border-l-[3px] px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:transition-[background-color,color,border-color] ${active ? "border-brand bg-brand-soft font-semibold text-brand-strong" : "border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink"}`}
          href={link.href}
          key={link.href}
          onClick={onNavigate}
        >
          <MvuviIcon name={link.icon} size={18} className="shrink-0" />
          {link.label}
        </Link>
      );
    });
  }

  return (
    <nav
      aria-label={t("Reporter navigation")}
      className="my-6 min-h-0 flex-1 overflow-y-auto text-sm"
    >
      <div className="grid gap-1">{renderLinks(links)}</div>
      <div className="mt-5 border-t border-border pt-4">
        <p className="px-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {t("Prototype demos")}
        </p>
        <div className="mt-2 grid gap-1">{renderLinks(demoLinks)}</div>
      </div>
    </nav>
  );
}
