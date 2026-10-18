import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "@/app/(reporter)/dashboard/sign-out-button";

export function ReporterShell({
  children,
  email,
}: {
  children: ReactNode;
  email?: string;
}) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-6">
          <div>
            <Link
              className="text-xl font-bold tracking-tight text-teal-900"
              href="/dashboard"
            >
              Mvuvi
            </Link>
            <p className="mt-1 text-sm text-slate-600">
              {email ? `Private reports for ${email}` : "Your private reports"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <nav
              aria-label="Reporter navigation"
              className="flex items-center gap-3 text-sm font-semibold"
            >
              <Link
                className="rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100"
                href="/dashboard"
              >
                Reports
              </Link>
              <Link
                className="rounded-lg bg-teal-800 px-3 py-2 text-white hover:bg-teal-900"
                href="/reports/new"
              >
                New report
              </Link>
            </nav>
            <SignOutButton />
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
