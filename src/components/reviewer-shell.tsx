import type { ReactNode } from "react";
import Link from "next/link";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";
import { MvuviMark } from "./mvuvi-mark";
import { LocaleSwitcher } from "@/features/locale/locale-switcher";

export function ReviewerShell({
  children,
  email,
  userId,
}: {
  children: ReactNode;
  email: string;
  userId: string;
}) {
  return (
    <main className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <MvuviMark size={28} />
            <div>
              <p className="font-semibold">Mvuvi</p>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-ink-muted)]">
                Reviewer console
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <nav aria-label="Reviewer sections" className="flex gap-2 text-sm">
              <Link
                className="rounded px-3 py-2 font-semibold text-ink hover:bg-surface-muted"
                href="/reviewer"
              >
                Queue
              </Link>
              <Link
                className="rounded px-3 py-2 font-semibold text-ink hover:bg-surface-muted"
                href="/reviewer/hotspots"
              >
                Issue map
              </Link>
            </nav>
            <p className="text-sm text-[var(--color-ink-muted)]">{email}</p>
            <LocaleSwitcher />
            <SignOutButton userId={userId} />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        {children}
      </div>
    </main>
  );
}
