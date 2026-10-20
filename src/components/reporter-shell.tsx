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
    <main className="min-h-screen bg-slate-50 px-4 py-5 sm:px-6 sm:py-8">
      <ReporterRuntime userId={userId} />
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-6">
          <div>
            <Link
              className="text-xl font-bold tracking-tight text-teal-900"
              href="/dashboard"
            >
              Mvuvi
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <ReporterNavigation email={email} />
            <SignOutButton userId={userId} />
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
