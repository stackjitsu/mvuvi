"use client";

import Link from "next/link";
import { useState } from "react";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";
import { MvuviIcon, MvuviMark } from "./mvuvi-mark";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";
import { useReporterLocale } from "@/features/locale/locale-provider";

export function ReporterNavigation({
  email,
  userId,
}: {
  email?: string;
  userId: string;
}) {
  const { t } = useReporterLocale();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 sm:hidden">
        <Link
          className="flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--color-brand-strong)]"
          href="/dashboard"
        >
          <MvuviMark className="text-[var(--color-brand)]" size={28} />
          Mvuvi
        </Link>
        <button
          aria-expanded={open}
          aria-label={t("Reporter navigation")}
          className="flex min-h-11 min-w-11 items-center justify-center rounded border border-[var(--color-border)] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          <MvuviIcon name={open ? "close" : "menu"} size={22} />
        </button>
      </div>
      {open ? (
        <div className="border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4 sm:hidden">
          <ReporterLinks onNavigate={() => setOpen(false)} />
          <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-4">
            <LocaleSwitcher />
            <SignOutButton userId={userId} />
          </div>
        </div>
      ) : null}

      <aside className="hidden min-h-screen border-r border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-6 sm:flex sm:flex-col">
        <Link
          className="flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--color-brand-strong)]"
          href="/dashboard"
        >
          <MvuviMark className="text-[var(--color-brand)]" size={28} />
          Mvuvi
        </Link>
        <p className="mt-8 text-sm leading-6 text-[var(--color-ink-muted)]">
          {email
            ? t("Private reports for {email}", { email })
            : t("Your private reports")}
        </p>
        <ReporterLinks />
        <div className="mt-auto border-t border-[var(--color-border)] pt-4">
          <LocaleSwitcher />
          <div className="mt-3">
            <SignOutButton userId={userId} />
          </div>
        </div>
      </aside>
    </>
  );
}

function ReporterLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useReporterLocale();
  const links = [
    { href: "/dashboard", label: t("Reports") },
    { href: "/offline", label: t("Offline workspace") },
  ];

  return (
    <nav
      aria-label={t("Reporter navigation")}
      className="mt-4 grid gap-1 text-sm font-semibold"
    >
      {links.map((link) => (
        <Link
          className="flex min-h-11 items-center rounded px-3 py-2 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-ink)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
          href={link.href}
          key={link.href}
          onClick={onNavigate}
        >
          <MvuviIcon
            name={link.href === "/offline" ? "offline" : "reports"}
            size={18}
          />
          {link.label}
        </Link>
      ))}
      <Link
        className="mt-2 flex min-h-11 items-center justify-center rounded bg-[var(--color-brand)] px-3 py-2 text-white hover:bg-[var(--color-brand-strong)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
        href="/reports/new"
        onClick={onNavigate}
      >
        <MvuviIcon name="plus" size={18} />
        {t("New report")}
      </Link>
    </nav>
  );
}
