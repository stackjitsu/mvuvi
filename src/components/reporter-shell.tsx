import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";
import { ReporterNavigation } from "./reporter-navigation";
import { ReporterRuntime } from "./reporter-runtime";

export function ReporterShell({
  children,
  email,
  userId,
}: {
  children: ReactNode;
  email?: string;
  userId: string;
}) {
  return (
    <main className="min-h-screen bg-[var(--color-canvas)] px-4 py-5 text-[var(--color-ink)] sm:px-6 sm:py-8">
      <ReporterRuntime userId={userId} />
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 border-b border-[var(--color-border)] pb-5 sm:mb-10 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <Link
              className="text-xl font-semibold tracking-tight text-[var(--color-brand-strong)]"
              href="/dashboard"
            >
              Mvuvi
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 sm:mt-0">
            <ReporterNavigation email={email} />
            <SignOutButton userId={userId} />
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
